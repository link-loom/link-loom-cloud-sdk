import React, { useEffect, useRef, useState } from "react";
import { Button, Chip, Tooltip, Typography } from "@mui/material";
import {
  Add as AddIcon,
  Apps as AppsIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Launch as LaunchIcon,
  ReportProblem as ReportProblemIcon,
} from "@mui/icons-material";
import { Placeholder, DataGrid, SnapData, PopUp, openSnackbar } from "@link-loom/react-sdk";


import ProductManage from "../manage/ProductManage.component";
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

/**
 * The product registry, plus the punch list that finishes the migration: every product token still
 * used somewhere that no registered product answers to.
 */
function ProductList({ refreshKey = 0, onOpenProduct = null }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  // Hooks

  // Models
  const [entities, setEntities] = useState([]);
  const [entitySelected, setEntitySelected] = useState(null);
  const [unmapped, setUnmapped] = useState([]);

  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const fetchIdRef = useRef(0);

  const workspaceTarget = (entity) => ({ type: "product", id: entity?.id, tab: "overview" });
  const openProduct = (entity) => (onOpenProduct ? onOpenProduct(entity) : admin.navigateTo(workspaceTarget(entity)));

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
    { id: "open", icon: <LaunchIcon className="me-1 text-secondary" fontSize="small" />, label: "Open", type: "action" },
    { id: "edit", icon: <EditIcon className="me-1 text-secondary" fontSize="small" />, label: "Edit", type: "action" },
    { id: "delete", icon: <DeleteIcon className="me-1 text-secondary" fontSize="small" />, label: "Delete", type: "action" },
  ];

  const columns = [
    {
      field: "name",
      headerName: "Product",
      flex: 1.2,
      minWidth: 180,
      renderCell: (params) => (
        <section className="w-100 d-flex align-items-center gap-2 text-truncate">
          <span
            className="flex-shrink-0"
            style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              backgroundColor: params.row?.brand?.accent_color || THEME_COLORS.brandPrimary,
            }}
          />
          <span
            className="text-truncate fw-semibold"
            style={{ cursor: "pointer", color: THEME_COLORS.brandPrimary }}
            onClick={() => openProduct(params.row)}
          >
            {params.row?.name}
          </span>
        </section>
      ),
    },
    {
      field: "slug",
      headerName: "Permanent name",
      renderHeader: () => helpHeader("Permanent name", admin.labels.help.productSlug),
      flex: 1,
      minWidth: 160,
      renderCell: (params) => (
        <section className="w-100">
          <SnapData id={`slug-${params.row?.id}`} data={params.row?.slug} alignment="between" />
        </section>
      ),
    },
    {
      field: "aliases",
      headerName: "Also answers to",
      renderHeader: () => helpHeader("Also answers to", admin.labels.help.aliases),
      flex: 1,
      minWidth: 150,
      renderCell: (params) => (
        <section className="w-100 d-flex flex-wrap gap-1">
          {(params.row?.aliases || []).length ? (
            (params.row?.aliases || []).map((alias) => (
              <Chip
                key={alias}
                label={alias}
                size="small"
                variant="outlined"
                sx={{ height: 20, fontSize: 10, fontFamily: "monospace" }}
              />
            ))
          ) : (
            <span className="text-muted" style={{ fontSize: 12 }}>
              —
            </span>
          )}
        </section>
      ),
    },
    {
      field: "tags",
      headerName: "Tags",
      renderHeader: () => helpHeader("Tags", admin.labels.help.productTags),
      flex: 0.9,
      minWidth: 130,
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
      field: "product_kind",
      headerName: "Kind",
      flex: 0.6,
      minWidth: 100,
      renderCell: (params) => (
        <section className="w-100">
          <Chip
            label={params.row?.product_kind?.title || "Platform"}
            size="small"
            variant="outlined"
            sx={{ height: 20, fontSize: 10 }}
          />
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
      case "open":
        openProduct(entity);
        break;
      case "delete": {
        const confirmed = window.confirm(`Delete "${entity?.name}"? Its plans stop being reachable through this product.`);
        if (!confirmed) return;

        const response = await deleteEntityRecord({ service: admin.services.product, payload: { id: entity.id } });
        if (!response?.success) {
          openSnackbar(response?.message || "The product could not be deleted.", "error");
          return;
        }
        openSnackbar("Product deleted.", "success");
        initializeComponent();
        break;
      }
      case "copy-id":
        navigator.clipboard.writeText(entity?.id || "");
        openSnackbar("Id copied!", "success");
        break;
      case "copy-link":
        navigator.clipboard.writeText(admin.absoluteHrefFor(workspaceTarget(entity)));
        openSnackbar("Link copied!", "success");
        break;
      case "new-tab":
        window.open(admin.hrefFor(workspaceTarget(entity)), "_blank");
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
    openSnackbar("Product saved.", "success");
    initializeComponent();
  };

  const initializeComponent = async () => {
    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const [listResponse, unmappedResponse] = await fetchMultipleEntities([
      { service: admin.services.product, payload: { queryselector: "all", pageSize: 100 } },
      { service: admin.services.product, payload: { queryselector: "unmapped", search: "" } },
    ]);

    if (myFetchId !== fetchIdRef.current) return;

    setIsLoading(false);
    setEntities(listResponse?.result?.items || []);
    setUnmapped(unmappedResponse?.result?.items || []);
  };

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [refreshKey]);

  // Render
  return (
    <section className="w-100">
      <SectionIntro
        Icon={AppsIcon}
        title={admin.labels.intro.products.title}
        lead={admin.labels.intro.products.lead}
        example={admin.labels.intro.products.example}
      />

      {!!unmapped.length && (
        <aside
          className="d-flex align-items-start gap-2 rounded px-3 py-2 mb-3"
          style={{ backgroundColor: tint("#ed6c02", "14"), border: `1px solid ${tint("#ed6c02", "40")}` }}
        >
          <ReportProblemIcon sx={{ fontSize: 18, color: "#ed6c02", mt: "2px" }} />
          <div style={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>
              {unmapped.length} product name{unmapped.length === 1 ? "" : "s"} in use that nothing here answers to
              <HelpHint help={admin.labels.help.unmappedTokens} className="ms-1" />
            </Typography>
            <div className="d-flex flex-wrap gap-1 mt-1">
              {unmapped.map((entry) => (
                <Tooltip key={entry.token} title={`Used by ${entry.usage_count} app definition(s)`}>
                  <Chip
                    label={`${entry.token} · ${entry.usage_count}`}
                    size="small"
                    sx={{ height: 20, fontSize: 10, fontFamily: "monospace", backgroundColor: "#fff" }}
                  />
                </Tooltip>
              ))}
            </div>
            <Typography variant="caption" sx={{ color: THEME_COLORS.textMuted || "#6b7280", display: "block", mt: 0.5 }}>
              Register the product, or add the token as an alias of the product it belongs to.
            </Typography>
          </div>
        </aside>
      )}

      <section className="d-flex justify-content-between align-items-start flex-wrap mb-2">
        <span />
        <Button
          variant="contained"
          disableElevation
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
          Register product
        </Button>
      </section>

      {isLoading ? (
        <PlaceholderComponent />
      ) : !entities.length ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          No products <strong>yet</strong>. Register the first platform you charge for.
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
        className="col-lg-6 col-md-10 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {activeModal === "manage" && (
          <ProductManage
            entitySelected={entitySelected}
            onUpdatedEntity={onUpdatedEntity}
            setIsOpen={() => setActiveModal(null)}
          />
        )}
      </PopUp>
    </section>
  );
}

export default withMonetizationAdmin(ProductList);
