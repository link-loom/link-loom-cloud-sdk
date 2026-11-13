import React, { useEffect, useRef, useState } from "react";
import {
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Tab,
  Tabs,
} from "@mui/material";
import {
  CardMembership as CardMembershipIcon,
  Checklist as ChecklistIcon,
  ContentCopy as ContentCopyIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Layers as LayersIcon,
  MoreHoriz as MoreIcon,
} from "@mui/icons-material";
import { PopUp, openSnackbar } from "@link-loom/react-sdk";


import PlanList from "../../plan/list/PlanList.component";
import FeatureList from "../../feature/list/FeatureList.component";
import SubscriptionList from "../../subscription/list/SubscriptionList.component";
import UsageAdminPanel from "../../usage/UsageAdminPanel.component";
import ProductManage from "../manage/ProductManage.component";
import ProductBillingSettings from "../billing/ProductBillingSettings.component";
import { fetchMultipleEntities, deleteEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import AdminLink from "../../shared/AdminLink.component";
import { formatDateTime } from "../../../../format/value-formatter";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";

const VALID_TABS = ["overview", "plans", "features", "subscriptions", "usage", "billing"];

const getTabFromHash = () => {
  const hashKey = (window.location.hash || "").replace("#", "");
  return VALID_TABS.includes(hashKey) ? hashKey : "overview";
};

const toStamp = (value) => {
  if (!value) return null;
  const stamp = !Number.isNaN(Number(value)) ? Number(value) : new Date(value).getTime();
  return Number.isNaN(stamp) ? null : stamp;
};

function ProductWorkspace({ productId = "", tab = null, onTabChange = null }) {
  const admin = useMonetizationAdmin();
  const copy = admin.labels.catalog.productWorkspace;
  const THEME_COLORS = admin.theme;
  const formatStamp = (value) => {
    const stamp = toStamp(value);
    return stamp ? formatDateTime(stamp, { locale: admin.locale }) || "--" : "--";
  };

  const CARD_SX = { borderRadius: "12px", boxShadow: "none", border: `1px solid ${THEME_COLORS.borderMuted}`, height: "100%" };

  // Models
  const [product, setProduct] = useState(null);
  const [planStats, setPlanStats] = useState({ total: 0, onSale: 0 });
  const [subscriptionStats, setSubscriptionStats] = useState({ live: 0, capped: false });

  // UI states
  const [activeTab, setActiveTab] = useState(VALID_TABS.includes(tab) ? tab : getTabFromHash());
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const fetchIdRef = useRef(0);

  // Component Functions
  const changeTab = (nextTab) => {
    if (onTabChange) {
      onTabChange(nextTab);
      return;
    }

    window.location.hash = nextTab;
  };

  const initializeComponent = async () => {
    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const [productResponse, plansResponse, subscriptionsResponse] = await fetchMultipleEntities([
      { service: admin.services.product, payload: { queryselector: "id", search: productId } },
      { service: admin.services.plan, payload: { queryselector: "product-id", search: productId, pageSize: 500 } },
      { service: admin.services.subscription, payload: { queryselector: "all", pageSize: 500 } },
    ]);

    if (myFetchId !== fetchIdRef.current) return;

    setIsLoading(false);

    const loadedProduct = productResponse?.result?.items?.[0] || null;
    setProduct(loadedProduct);

    const plans = plansResponse?.result?.items || [];
    setPlanStats({ total: plans.length, onSale: plans.filter((plan) => plan.active_version_id).length });

    const allSubscriptions = subscriptionsResponse?.result?.items || [];
    const covered = allSubscriptions.filter(
      (subscription) => (subscription.covered_product_ids || []).includes(productId) && subscription.status?.name !== "deleted"
    );
    const totalItems = Number(subscriptionsResponse?.result?.totalItems) || allSubscriptions.length;
    setSubscriptionStats({ live: covered.length, capped: totalItems > allSubscriptions.length });
  };

  const onUpdatedEntity = (_action, response) => {
    setActiveModal(null);
    if (!response?.success) {
      return;
    }
    openSnackbar(copy.productSaved, "success");
    setRefreshKey((previous) => previous + 1);
    initializeComponent();
  };

  // The billing form starts from the product it receives, so it remounts only once the saved product is loaded.
  const onBillingUpdated = async () => {
    await initializeComponent();
    setRefreshKey((previous) => previous + 1);
  };

  const onDelete = async () => {
    setMenuAnchor(null);

    const confirmed = window.confirm(
      copy.confirmDelete.replace("{name}", product?.name)
    );
    if (!confirmed) return;

    const response = await deleteEntityRecord({ service: admin.services.product, payload: { id: productId } });
    if (!response?.success) {
      openSnackbar(response?.message || copy.theProductCouldNotBe, "error");
      return;
    }
    openSnackbar(copy.productDeleted, "success");
    admin.navigateTo({ type: "products" });
  };

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [productId]);

  useEffect(() => {
    if (tab) {
      setActiveTab(VALID_TABS.includes(tab) ? tab : "overview");
      return undefined;
    }

    const onHashChange = () => setActiveTab(getTabFromHash());
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [tab]);

  // Render
  if (isLoading && !product) {
    return (
      <section className="d-flex justify-content-center align-items-center bg-light" style={{ minHeight: "40vh" }}>
        <CircularProgress size={28} />
      </section>
    );
  }

  if (!product) {
    return (
      <section className="container-fluid py-4 bg-light">
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          {copy.notFound} <AdminLink target={{ type: "products" }}>{copy.backToProducts}</AdminLink>.
        </div>
      </section>
    );
  }

  const statusColor = product.status?.color || THEME_COLORS.success;
  const tagline = product.presentation?.tagline?.en || "";
  const pitch = product.presentation?.pitch?.en || "";

  const commercialRows = [
    {
      key: "plans",
      Icon: LayersIcon,
      label: copy.plans,
      detail: planStats.onSale ? copy.plansOnSale.replace("{count}", planStats.onSale) : copy.plansNoneOnSale,
      count: planStats.total,
      tab: "plans",
    },
    {
      key: "subscriptions",
      Icon: CardMembershipIcon,
      label: copy.subscriptions,
      detail: subscriptionStats.capped
        ? copy.subscriptionsCapped
        : subscriptionStats.live
          ? copy.subscriptionsCovered
          : copy.subscriptionsNone,
      count: subscriptionStats.live,
      tab: "subscriptions",
    },
    {
      key: "features",
      Icon: ChecklistIcon,
      label: copy.featureCatalog,
      detail: copy.featuresDetail,
      count: null,
      tab: "features",
    },
  ];

  const renderOverview = () => (
    <main className="container-fluid p-3 bg-light">
      <section className="row g-3">
        {/* Row 1: Properties (Full Width) */}
        <article className="col-12">
          <Card sx={CARD_SX}>
            <CardContent>
              <h5 className="fw-bold mb-3">{copy.properties}</h5>
              <section className="row g-3 align-items-center">
                <article className="col-md-2 col-sm-6 mt-0">
                  <h6 className="text-muted small mb-1">{copy.status}</h6>
                  <Chip
                    label={admin.labels.studio.catalogTitles?.statuses?.[product.status?.name] || product.status?.title || copy.active}
                    size="small"
                    sx={{ height: 24, fontSize: "12px", fontWeight: 600, bgcolor: tint(statusColor, "1A"), color: statusColor }}
                  />
                </article>

                <article className="col-md-2 col-sm-6 mt-0">
                  <h6 className="text-muted small mb-1">{copy.kind}</h6>
                  <p className="small fw-medium text-dark m-0">{product.product_kind?.title || copy.platform}</p>
                </article>

                <article className="col-md-2 col-sm-6 mt-0">
                  <h6 className="text-muted small mb-1">{copy.permanentName}</h6>
                  <p className="small fw-medium text-dark m-0 font-monospace">{product.slug}</p>
                </article>

                <article className="col-md-2 col-sm-6 mt-0">
                  <h6 className="text-muted small mb-1">{copy.lastUpdated}</h6>
                  <time className="small fw-medium text-dark d-block">{formatStamp(product.modified?.timestamp)}</time>
                </article>

                <article className="col-md-4 col-sm-6 mt-0">
                  <h6 className="text-muted small mb-1">{copy.alsoAnswersTo}</h6>
                  <div className="d-flex align-items-center flex-wrap gap-1">
                    {(product.aliases || []).length ? (
                      (product.aliases || []).map((alias) => (
                        <Chip
                          key={alias}
                          label={alias}
                          size="small"
                          sx={{
                            height: 24,
                            fontSize: "12px",
                            borderRadius: "12px",
                            bgcolor: THEME_COLORS.surfaceCard,
                            color: THEME_COLORS.textBodyMuted,
                            border: `1px solid ${THEME_COLORS.borderMuted}`,
                          }}
                        />
                      ))
                    ) : (
                      <p className="small text-muted m-0">--</p>
                    )}
                  </div>
                </article>
              </section>
            </CardContent>
          </Card>
        </article>

        {/* Row 2: Summary + Commercial */}
        <article className="col-md-6">
          <Card sx={CARD_SX}>
            <CardContent>
              <h5 className="fw-bold mb-2">{copy.summary}</h5>
              <section className="row">
                <article className="col-12 mb-3">
                  <h6 className="text-muted small m-0">{copy.description}</h6>
                  <p className="m-0 text-dark small">
                    {tagline || copy.noTaglineYetAddOne}
                  </p>
                </article>
                {pitch && (
                  <article className="col-12 mb-2">
                    <h6 className="text-muted small m-0">{copy.pitch}</h6>
                    <p className="text-dark small m-0">{pitch}</p>
                  </article>
                )}
                <article className="col-6 mb-2">
                  <h6 className="text-muted small m-0">{copy.brandColor}</h6>
                  <p className="text-dark fw-medium small m-0 d-flex align-items-center gap-1">
                    <span
                      className="d-inline-block rounded"
                      style={{ width: 12, height: 12, backgroundColor: product.brand?.accent_color || THEME_COLORS.brandPrimary }}
                    />
                    <span className="font-monospace">{product.brand?.accent_color || "--"}</span>
                  </p>
                </article>
                <article className="col-6 mb-2">
                  <h6 className="text-muted small m-0">{copy.tags}</h6>
                  <p className="text-dark fw-medium small m-0">{(product.tags || []).join(", ") || "--"}</p>
                </article>
              </section>
            </CardContent>
          </Card>
        </article>

        <article className="col-md-6">
          <Card sx={CARD_SX}>
            <CardContent>
              <h5 className="fw-bold mb-2">{copy.commercial}</h5>
              {commercialRows.map((row, index) => (
                <React.Fragment key={row.key}>
                  {index > 0 && <Divider sx={{ my: 1 }} />}
                  <section
                    className="d-flex align-items-center justify-content-between gap-2 py-1"
                    style={{ cursor: "pointer" }}
                    onClick={() => changeTab(row.tab)}
                  >
                    <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                      <row.Icon style={{ fontSize: 18, color: THEME_COLORS.textSecondary }} />
                      <div style={{ minWidth: 0 }}>
                        <p className="small fw-medium text-dark m-0">{row.label}</p>
                        <p className="small text-muted m-0">{row.detail}</p>
                      </div>
                    </div>
                    {row.count !== null && (
                      <Chip label={row.count} size="small" sx={{ height: 22, fontSize: "12px", fontWeight: 600 }} />
                    )}
                  </section>
                </React.Fragment>
              ))}
            </CardContent>
          </Card>
        </article>
      </section>
    </main>
  );

  const renderListCard = (children) => (
    <main className="container-fluid p-3 bg-light">
      <Card sx={{ ...CARD_SX, height: "auto" }}>
        <CardContent>{children}</CardContent>
      </Card>
    </main>
  );

  const renderTab = () => {
    switch (activeTab) {
      case "plans":
        return renderListCard(<PlanList productId={productId} refreshKey={refreshKey} />);
      case "features":
        return renderListCard(<FeatureList productId={productId} refreshKey={refreshKey} />);
      case "subscriptions":
        return renderListCard(<SubscriptionList productId={productId} refreshKey={refreshKey} />);
      case "usage":
        return renderListCard(<UsageAdminPanel productId={productId} />);
      case "billing":
        return <ProductBillingSettings key={refreshKey} product={product} onProductUpdated={onBillingUpdated} />;
      case "overview":
      default:
        return renderOverview();
    }
  };

  return (
    <section className="d-flex flex-column bg-light" style={{ minHeight: "calc(100vh - 135px)" }}>
      {/* Page header — breadcrumb, title, contextual actions */}
      <div className="d-flex flex-column bg-white border-bottom" style={{ padding: "8px 16px" }}>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex flex-column gap-0" style={{ minWidth: 0 }}>
            <Breadcrumbs aria-label={copy.breadcrumb} separator="/" sx={{ fontSize: "11px", mb: 0.5 }}>
              <AdminLink target={{ type: "overview" }} underline="hover" color="inherit">
                {copy.monetization}
              </AdminLink>
              <AdminLink target={{ type: "products" }} underline="hover" color="inherit">
                {copy.products}
              </AdminLink>
              <p className="text-dark m-0" style={{ fontSize: "11px" }}>
                {product.slug}
              </p>
            </Breadcrumbs>

            <div className="d-flex align-items-center gap-2 my-1">
              <span
                className="flex-shrink-0 rounded"
                style={{ width: 12, height: 12, backgroundColor: product.brand?.accent_color || THEME_COLORS.brandPrimary }}
              />
              <h5 className="fw-bold mx-0 my-1" style={{ fontSize: "18px", color: THEME_COLORS.textStrong, lineHeight: 1.2 }}>
                {product.name}
              </h5>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 align-self-center">
            <Button
              variant="contained"
              onClick={() => setActiveModal("manage")}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                fontSize: "13px",
                height: "28px",
                boxShadow: "none",
                backgroundColor: THEME_COLORS.brandPrimary,
                "&:hover": { backgroundColor: THEME_COLORS.brandPrimaryDark },
              }}
            >
              <EditIcon fontSize="small" sx={{ mr: 1, fontSize: 16 }} />
              {copy.editProduct}
            </Button>

            <div>
              <IconButton
                onClick={(event) => setMenuAnchor(event.currentTarget)}
                size="small"
                sx={{
                  padding: "4px",
                  color: THEME_COLORS.textSecondary,
                  bgcolor: menuAnchor ? "rgba(0,0,0,0.05)" : "transparent",
                }}
              >
                <MoreIcon style={{ fontSize: 18 }} />
              </IconButton>
              <Menu
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor)}
                onClose={() => setMenuAnchor(null)}
                PaperProps={{ sx: { width: 200, borderRadius: "8px" } }}
              >
                <MenuItem
                  onClick={() => {
                    navigator.clipboard.writeText(productId);
                    openSnackbar(copy.idCopied, "success");
                    setMenuAnchor(null);
                  }}
                  sx={{ fontSize: "13px" }}
                >
                  <ContentCopyIcon sx={{ fontSize: 16, mr: 1, color: THEME_COLORS.textSecondary }} />
                  {copy.copyId}
                </MenuItem>
                <Divider />
                <MenuItem onClick={onDelete} sx={{ fontSize: "13px", color: THEME_COLORS.errorDark }}>
                  <DeleteIcon sx={{ fontSize: 16, mr: 1, color: THEME_COLORS.errorDark }} />
                  {copy.delete}
                </MenuItem>
              </Menu>
            </div>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-white border-bottom px-2">
        <Tabs
          value={activeTab}
          onChange={(_event, value) => changeTab(value)}
          textColor="primary"
          indicatorColor="primary"
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            minHeight: 32,
            "& .MuiTab-root": {
              textTransform: "none",
              fontWeight: 500,
              fontSize: "12px",
              minHeight: 32,
              minWidth: 0,
              padding: "0 12px",
              color: THEME_COLORS.textBody,
              "&.Mui-selected": { color: THEME_COLORS.brandPrimary, fontWeight: 600 },
              "&:hover": { backgroundColor: THEME_COLORS.surfaceCard },
            },
          }}
        >
          <Tab label={copy.overview} value="overview" />
          <Tab label={copy.plans} value="plans" />
          <Tab label={copy.featureCatalog} value="features" />
          <Tab label={copy.subscriptions} value="subscriptions" />
          <Tab label={copy.usage} value="usage" />
          <Tab label={copy.billing} value="billing" />
        </Tabs>
      </div>

      {/* Content */}
      <section className="flex-grow-1 bg-light">{renderTab()}</section>

      <PopUp
        data-testid="popup-modal"
        id="popup-modal"
        isOpen={Boolean(activeModal)}
        setIsOpen={(isOpen) => setActiveModal(isOpen ? Boolean(activeModal) : null)}
        className="col-lg-6 col-md-10 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {activeModal === "manage" && (
          <ProductManage entitySelected={product} onUpdatedEntity={onUpdatedEntity} setIsOpen={() => setActiveModal(null)} />
        )}
      </PopUp>
    </section>
  );
}

export default withMonetizationAdmin(ProductWorkspace);
