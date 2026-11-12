import React, { useEffect, useRef, useState } from "react";
import { Button, Chip, Tooltip } from "@mui/material";
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  DesignServices as DesignServicesIcon,
  Layers as LayersIcon,
  Star as StarIcon,
} from "@mui/icons-material";
import { Placeholder, DataGrid, SnapData, PopUp, openSnackbar } from "@link-loom/react-sdk";


import PlanQuickCreate from "../quick-actions/create/PlanQuickCreate.component";
import SectionIntro from "../../shared/SectionIntro.component";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchMultipleEntities, deleteEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";

const PlaceholderComponent = () => (
  <Placeholder type="table" count={6}>
    <Placeholder type="title" count={1}>
      <Placeholder type="description" count={1} />
    </Placeholder>
  </Placeholder>
);

const VARIANT_LABELS = {
  standard: "Card",
  highlighted: "Highlighted",
  banner: "Banner",
};

/**
 * The plans of one product. The row's primary action opens the studio — the list is for finding a
 * plan, not for editing one.
 */
function PlanList({ productId = "", refreshKey = 0, onOpenPlan = null }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  // Hooks

  // Models
  const [entities, setEntities] = useState([]);

  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const fetchIdRef = useRef(0);

  const studioTarget = (entity) => ({ type: "plan", id: entity?.id, tab: "composer" });
  const openPlan = (entity) => (onOpenPlan ? onOpenPlan(entity) : admin.navigateTo(studioTarget(entity)));

  const actions = [
    {
      id: "copy",
      label: "Copy Actions",
      type: "group",
      items: [
        { id: "copy-id", label: "Copy Id" },
        { id: "copy-link", label: "Copy link" },
        { id: "new-tab", label: "New tab" },
      ],
    },
    {
      id: "open-studio",
      icon: <DesignServicesIcon className="me-1 text-secondary" fontSize="small" />,
      label: "Open studio",
      type: "action",
    },
    { id: "delete", icon: <DeleteIcon className="me-1 text-secondary" fontSize="small" />, label: "Delete", type: "action" },
  ];

  const columns = [
    {
      field: "name",
      headerName: "Plan",
      flex: 1,
      minWidth: 160,
      renderCell: (params) => (
        <section className="w-100 d-flex align-items-center gap-2 text-truncate">
          {params.row?.is_highlighted && (
            <Tooltip title={admin.labels.help.highlight}>
              <StarIcon sx={{ fontSize: 15, color: "#f59e0b" }} />
            </Tooltip>
          )}
          <span
            className="text-truncate fw-semibold"
            style={{ cursor: "pointer", color: THEME_COLORS.brandPrimary }}
            onClick={() => openPlan(params.row)}
          >
            {params.row?.name}
          </span>
        </section>
      ),
    },
    {
      field: "slug",
      headerName: "Permanent name",
      renderHeader: () => helpHeader("Permanent name", admin.labels.help.planSlug),
      flex: 0.9,
      minWidth: 140,
      renderCell: (params) => (
        <section className="w-100">
          <SnapData id={`plan-slug-${params.row?.id}`} data={params.row?.slug} alignment="between" />
        </section>
      ),
    },
    {
      field: "active_version_id",
      headerName: "On sale",
      renderHeader: () => helpHeader("On sale", admin.labels.help.versionActive),
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => (
        <section className="w-100">
          {params.row?.active_version_id ? (
            <Chip
              label="On sale"
              size="small"
              sx={{ height: 20, fontSize: 10, fontWeight: 600, backgroundColor: tint("#2e7d32", "1A"), color: "#2e7d32" }}
            />
          ) : (
            <Chip label="Nothing on sale yet" size="small" variant="outlined" sx={{ height: 20, fontSize: 10 }} />
          )}
        </section>
      ),
    },
    {
      field: "card_variant",
      headerName: "Card style",
      renderHeader: () => helpHeader("Card style", admin.labels.help.cardVariant),
      flex: 0.6,
      minWidth: 100,
      renderCell: (params) => (
        <section className="w-100" style={{ fontSize: 12 }}>
          {VARIANT_LABELS[params.row?.card_variant] || "Card"}
        </section>
      ),
    },
    {
      field: "tags",
      headerName: "Tags",
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => (
        <section className="w-100 d-flex flex-wrap gap-1">
          {(params.row?.tags || []).map((tag) => (
            <Chip
              key={tag}
              label={tag}
              size="small"
              sx={{
                height: 20,
                fontSize: 10,
                backgroundColor: tint(THEME_COLORS.brandPrimary, "14"),
                color: THEME_COLORS.brandPrimary,
              }}
            />
          ))}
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
    switch (action) {
      case "create":
        setActiveModal("create");
        break;
      case "open-studio":
        openPlan(entity);
        break;
      case "delete": {
        const confirmed = window.confirm(`Delete "${entity?.name}"? Existing subscriptions keep their stamped rules.`);
        if (!confirmed) return;

        const response = await deleteEntityRecord({ service: admin.services.plan, payload: { id: entity.id } });
        if (!response?.success) {
          openSnackbar(response?.message || "The plan could not be deleted.", "error");
          return;
        }
        openSnackbar("Plan deleted.", "success");
        initializeComponent();
        break;
      }
      case "copy-id":
        navigator.clipboard.writeText(entity?.id || "");
        openSnackbar("Id copied!", "success");
        break;
      case "copy-link":
        navigator.clipboard.writeText(admin.absoluteHrefFor(studioTarget(entity)));
        openSnackbar("Link copied!", "success");
        break;
      case "new-tab":
        window.open(admin.hrefFor(studioTarget(entity)), "_blank");
        break;
      default:
        break;
    }
  };

  const onUpdatedEntity = (_action, response) => {
    setActiveModal(null);
    if (response?.success) {
      initializeComponent();
    }
  };

  const initializeComponent = async () => {
    if (!productId) {
      setEntities([]);
      setIsLoading(false);
      return;
    }

    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const [response] = await fetchMultipleEntities([
      { service: admin.services.plan, payload: { queryselector: "product-id", search: productId, pageSize: 100 } },
    ]);

    if (myFetchId !== fetchIdRef.current) return;

    setIsLoading(false);
    setEntities(response?.result?.items || []);
  };

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [productId, refreshKey]);

  // Render
  return (
    <section className="w-100">
      <SectionIntro
        Icon={LayersIcon}
        title={admin.labels.intro.plans.title}
        lead={admin.labels.intro.plans.lead}
        example={admin.labels.intro.plans.example}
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
          Create plan
        </Button>
      </section>

      {isLoading ? (
        <PlaceholderComponent />
      ) : !productId ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          Plans live inside a <strong>product</strong> — open one from the products list to see what it sells.
        </div>
      ) : !entities.length ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          No plans <strong>yet</strong>. Create the first thing a customer of this product can be on.
        </div>
      ) : (
        <DataGrid
          columns={columns}
          rows={entities}
          actions={actions}
          enableActions
          onMenuItemClick={itemOnAction}
          pageSizeOptions={[10, 20, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          loading={isLoading}
          className="border-0"
        />
      )}

      <PopUp
        data-testid="popup-modal"
        id="popup-modal"
        isOpen={Boolean(activeModal)}
        setIsOpen={(isOpen) => setActiveModal(isOpen ? Boolean(activeModal) : null)}
        className="col-lg-5 col-md-8 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {activeModal === "create" && (
          <PlanQuickCreate productId={productId} onUpdatedEntity={onUpdatedEntity} setIsOpen={() => setActiveModal(null)} />
        )}
      </PopUp>
    </section>
  );
}

export default withMonetizationAdmin(PlanList);
