import React, { useEffect, useRef, useState } from "react";
import { Button, Chip } from "@mui/material";
import { Add as AddIcon, Checklist as ChecklistIcon, Delete as DeleteIcon, Edit as EditIcon } from "@mui/icons-material";
import { Placeholder, DataGrid, SnapData, PopUp, openSnackbar } from "@link-loom/react-sdk";


import FeatureManage from "../manage/FeatureManage.component";
import SectionIntro from "../../shared/SectionIntro.component";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchMultipleEntities, deleteEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";

const PlaceholderComponent = () => (
  <Placeholder type="table" count={8}>
    <Placeholder type="title" count={1}>
      <Placeholder type="description" count={1} />
    </Placeholder>
  </Placeholder>
);

const SCOPE_LABELS = {
  subscription: "Shared",
  subject: "Per subject",
};

const RESET_LABELS = {
  none: "Never resets",
  day: "Daily",
  month: "Monthly",
  year: "Yearly",
  cycle: "Per cycle",
};

/**
 * The feature catalog of one product: everything a plan can allow, limit or count.
 */
function FeatureList({ productId = "", refreshKey = 0 }) {
  const admin = useMonetizationAdmin();
  // Models
  const [entities, setEntities] = useState([]);
  const [entitySelected, setEntitySelected] = useState(null);
  const [catalogs, setCatalogs] = useState(null);

  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const fetchIdRef = useRef(0);

  const catalogTarget = { type: "product", id: productId, tab: "features" };

  const actions = [
    {
      id: "copy",
      label: "Copy Actions",
      type: "group",
      items: [
        { id: "copy-id", label: "Copy Id" },
        { id: "copy-metric", label: "Copy metric" },
        { id: "copy-link", label: "Copy link" },
        { id: "new-tab", label: "New tab" },
      ],
    },
    { id: "edit", icon: <EditIcon className="me-1 text-secondary" fontSize="small" />, label: "Edit", type: "action" },
    { id: "delete", icon: <DeleteIcon className="me-1 text-secondary" fontSize="small" />, label: "Delete", type: "action" },
  ];

  const columns = [
    {
      field: "name",
      headerName: "Feature",
      flex: 1.1,
      minWidth: 170,
      renderCell: (params) => <section className="w-100 text-truncate fw-semibold">{params.row?.name}</section>,
    },
    {
      field: "metric",
      headerName: "Metric",
      renderHeader: () => helpHeader("Metric", admin.labels.help.metric),
      flex: 1.2,
      minWidth: 190,
      renderCell: (params) => (
        <section className="w-100">
          <SnapData id={`metric-${params.row?.id}`} data={params.row?.metric || params.row?.slug} alignment="between" />
        </section>
      ),
    },
    {
      field: "value_type",
      headerName: "Kind",
      renderHeader: () => helpHeader("Kind", admin.labels.help.valueType),
      flex: 0.7,
      minWidth: 110,
      renderCell: (params) => {
        const type = params.row?.value_type || {};
        return (
          <section className="w-100">
            <Chip
              label={type.title || type.name || "—"}
              size="small"
              sx={{
                height: 20,
                fontSize: 10,
                fontWeight: 600,
                backgroundColor: tint(type.color || "#607d8b", "1A"),
                color: type.color || "#607d8b",
              }}
            />
          </section>
        );
      },
    },
    {
      field: "quota_scope",
      headerName: "Allowance",
      renderHeader: () => helpHeader("Allowance", admin.labels.help.quotaScope),
      flex: 0.7,
      minWidth: 110,
      renderCell: (params) => (
        <section className="w-100" style={{ fontSize: 12 }}>
          {SCOPE_LABELS[params.row?.quota_scope] || "Shared"}
        </section>
      ),
    },
    {
      field: "reset_period",
      headerName: "Resets",
      renderHeader: () => helpHeader("Resets", admin.labels.help.resetPeriod),
      flex: 0.6,
      minWidth: 100,
      renderCell: (params) => (
        <section className="w-100" style={{ fontSize: 12 }}>
          {RESET_LABELS[params.row?.reset_period?.mode] || "—"}
        </section>
      ),
    },
    {
      field: "display_order",
      headerName: "Order",
      flex: 0.4,
      minWidth: 70,
      renderCell: (params) => (
        <section className="w-100" style={{ fontFamily: "monospace", fontSize: 12 }}>
          {params.row?.display_order ?? 0}
        </section>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      type: "string",
      sortable: false,
      disableColumnMenu: true,
      editable: false,
      renderCell: "actions",
    },
  ];

  // Component Functions
  const itemOnAction = async (action, entity) => {
    setEntitySelected(entity);

    switch (action) {
      case "create":
      case "edit":
        setActiveModal("manage");
        break;
      case "delete": {
        const confirmed = window.confirm(`Delete "${entity?.name}"? Plans that grant it will show the metric string instead.`);
        if (!confirmed) return;

        const response = await deleteEntityRecord({ service: admin.services.feature, payload: { id: entity.id } });
        if (!response?.success) {
          openSnackbar(response?.message || "The feature could not be deleted.", "error");
          return;
        }
        openSnackbar("Feature deleted.", "success");
        initializeComponent();
        break;
      }
      case "copy-id":
        navigator.clipboard.writeText(entity?.id || "");
        openSnackbar("Id copied!", "success");
        break;
      case "copy-metric":
        navigator.clipboard.writeText(entity?.metric || entity?.slug || "");
        openSnackbar("Metric copied — paste it into the reporting code.", "success");
        break;
      case "copy-link":
        navigator.clipboard.writeText(admin.absoluteHrefFor(catalogTarget));
        openSnackbar("Link copied!", "success");
        break;
      case "new-tab":
        window.open(admin.hrefFor(catalogTarget), "_blank");
        break;
      default:
        break;
    }
  };

  const onUpdatedEntity = (_action, response) => {
    setActiveModal(null);
    if (!response?.success) {
      return;
    }
    openSnackbar("Feature saved.", "success");
    initializeComponent();
  };

  const initializeComponent = async () => {
    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const requests = [{ service: admin.services.feature, payload: { queryselector: "catalogs", search: "" } }];

    if (productId) {
      requests.unshift({
        service: admin.services.feature,
        payload: { queryselector: "product-id", search: productId, pageSize: 200 },
      });
    }

    const responses = await fetchMultipleEntities(requests);

    if (myFetchId !== fetchIdRef.current) return;

    setIsLoading(false);

    if (productId) {
      setEntities(responses[0]?.result?.items || []);
      setCatalogs(responses[1]?.result || null);
    } else {
      setEntities([]);
      setCatalogs(responses[0]?.result || null);
    }
  };

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [productId, refreshKey]);

  // Render
  return (
    <section className="w-100">
      <SectionIntro
        Icon={ChecklistIcon}
        title={admin.labels.intro.features.title}
        lead={admin.labels.intro.features.lead}
        example={admin.labels.intro.features.example}
      />

      <section className="d-flex justify-content-between align-items-start flex-wrap mb-2">
        <span />
        <Button
          variant="contained"
          disableElevation
          disabled={!productId}
          onClick={() => itemOnAction("create", null)}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            fontSize: "13px",
            backgroundColor: "var(--ct-bg-topbar-dark)",
            "&:hover": { backgroundColor: "var(--ct-bg-topbar-dark)", opacity: 0.92 },
          }}
        >
          <AddIcon fontSize="small" sx={{ mr: 0.5, fontSize: 16 }} />
          Define feature
        </Button>
      </section>

      {isLoading ? (
        <PlaceholderComponent />
      ) : !productId ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          Features live inside a <strong>product</strong> — open one from the products list to manage its catalog.
        </div>
      ) : !entities.length ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          No features <strong>yet</strong>. Define the first thing a plan of this product can allow, limit or count.
        </div>
      ) : (
        <DataGrid
          columns={columns}
          rows={entities}
          actions={actions}
          enableActions
          onMenuItemClick={itemOnAction}
          pageSizeOptions={[10, 20, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 20 } } }}
          loading={isLoading}
          className="border-0"
        />
      )}

      <PopUp
        data-testid="popup-modal"
        id="popup-modal"
        isOpen={Boolean(activeModal)}
        setIsOpen={(isOpen) => setActiveModal(isOpen ? Boolean(activeModal) : null)}
        className="col-lg-6 col-md-10 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {activeModal === "manage" && (
          <FeatureManage
            productId={productId}
            catalogs={catalogs}
            entitySelected={entitySelected}
            onUpdatedEntity={onUpdatedEntity}
            setIsOpen={() => setActiveModal(null)}
          />
        )}
      </PopUp>
    </section>
  );
}

export default withMonetizationAdmin(FeatureList);
