import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Breadcrumbs,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import {
  AccountTree as AccountTreeIcon,
  Edit as EditIcon,
  History as HistoryIcon,
  Payments as PaymentsIcon,
  Save as SaveIcon,
  Tune as TuneIcon,
  Visibility as VisibilityIcon,
} from "@mui/icons-material";
import { Spinner, openSnackbar } from "@link-loom/react-sdk";


import ComposerTab from "./subcomponents/ComposerTab.component";
import CompositionTab from "./subcomponents/CompositionTab.component";
import PricingTab from "./subcomponents/PricingTab.component";
import VersionsTab from "./subcomponents/VersionsTab.component";
import CardPreview from "./subcomponents/CardPreview.component";
import SectionIntro from "../shared/SectionIntro.component";
import { fetchMultipleEntities, updateEntityRecord } from "../../../../services/utils/entityServiceAdapter";
import AdminLink from "../shared/AdminLink.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../admin/MonetizationAdminContext";
import { fillTemplate } from "../../../format/value-formatter";
import { tint } from "../../../admin/monetization-admin.theme";

const VALID_TABS = ["composer", "composition", "pricing", "preview", "versions"];

const getTabFromHash = () => {
  const hash = window.location.hash.replace("#", "").toLowerCase();
  return VALID_TABS.includes(hash) ? hash : "composer";
};

/**
 * The plan studio: one full-page surface where a plan's draft is composed, priced and released.
 *
 * The tab lives in the URL hash so other surfaces can deep-link straight into a pane, and the hash
 * is read off window.location rather than the router — the router never needs to know.
 *
 * Dirty state has ONE source of truth here, and it guards tab switches and page unloads. Route-level
 * blocking is not available under a plain BrowserRouter, so leaving through the sidebar is guarded
 * only by the browser's own unload prompt — the two layers that do exist never disagree.
 *
 * Saving is explicit. The editor edits a local copy of the draft; Save writes the whole thing and
 * only then re-renders the preview through the server, because a preview computed locally would
 * eventually lie about wording or prices.
 */
function PlanStudio({ planId = "" }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const labels = admin.labels.studio;
  const frozenParts = labels.frozen.split("{versions}");
  // Hooks

  // Models
  const [plan, setPlan] = useState(null);
  const [product, setProduct] = useState(null);
  const [draft, setDraft] = useState(null);
  const [versions, setVersions] = useState([]);
  const [features, setFeatures] = useState([]);
  const [resolved, setResolved] = useState(null);
  const [preview, setPreview] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [productPlans, setProductPlans] = useState([]);
  const [versionCatalogs, setVersionCatalogs] = useState(null);
  const [productCatalogs, setProductCatalogs] = useState(null);

  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState(getTabFromHash);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const fetchIdRef = useRef(0);
  // The last server copy of the draft, for restoring when the user confirms discarding edits.
  const pristineDraftRef = useRef(null);

  // Component Functions
  const changeTab = useCallback(
    (tab) => {
      if (isDirty && (activeTab === "composer" || activeTab === "composition" || activeTab === "pricing")) {
        const confirmed = window.confirm(labels.unsavedLeave);
        if (!confirmed) return;
        // "Lose them" must mean it: restore the last loaded/saved copy, not just clear the flag —
        // otherwise the divergent draft silently rides along into the next save.
        if (pristineDraftRef.current) {
          setDraft(JSON.parse(pristineDraftRef.current));
        }
        setIsDirty(false);
      }
      window.location.hash = tab;
    },
    [isDirty, activeTab]
  );

  const refreshPreviewAndResolve = async (draftId) => {
    const requests = [{ service: admin.services.planCatalog, payload: { queryselector: "plan-preview", search: planId } }];

    if (draftId) {
      requests.push({ service: admin.services.planVersion, payload: { queryselector: "resolved", search: draftId } });
    }

    const responses = await fetchMultipleEntities(requests);
    setPreview(responses[0]?.result?.plan || null);
    if (draftId) {
      setResolved(responses[1]?.result || null);
    }
  };

  const initializeComponent = async () => {
    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const [planResponse, versionsResponse, subscriptionsResponse] = await fetchMultipleEntities([
      { service: admin.services.plan, payload: { queryselector: "id", search: planId } },
      { service: admin.services.planVersion, payload: { queryselector: "plan-id", search: planId, pageSize: 100 } },
      { service: admin.services.subscription, payload: { queryselector: "plan-id", search: planId, pageSize: 100 } },
    ]);

    if (myFetchId !== fetchIdRef.current) return;

    const loadedPlan = planResponse?.result?.items?.[0] || null;
    const loadedVersions = versionsResponse?.result?.items || [];
    const workingDraft = loadedVersions.find((version) => version.status?.name === "draft") || null;

    setPlan(loadedPlan);
    setVersions(loadedVersions);
    setSubscriptions(subscriptionsResponse?.result?.items || []);
    setDraft(workingDraft);
    pristineDraftRef.current = workingDraft ? JSON.stringify(workingDraft) : null;
    setIsDirty(false);

    if (loadedPlan) {
      const [featuresResponse, productResponse, plansResponse, versionCatalogsResponse, productCatalogsResponse] =
        await fetchMultipleEntities([
          {
            service: admin.services.feature,
            payload: { queryselector: "product-id", search: loadedPlan.product_id, pageSize: 200 },
          },
          { service: admin.services.product, payload: { queryselector: "id", search: loadedPlan.product_id } },
          {
            service: admin.services.plan,
            payload: { queryselector: "product-id", search: loadedPlan.product_id, pageSize: 500 },
          },
          { service: admin.services.planVersion, payload: { queryselector: "catalogs" } },
          { service: admin.services.product, payload: { queryselector: "catalogs" } },
        ]);

      if (myFetchId !== fetchIdRef.current) return;

      setFeatures(featuresResponse?.result?.items || []);
      setProduct(productResponse?.result?.items?.[0] || null);
      setProductPlans(plansResponse?.result?.items || []);
      setVersionCatalogs(versionCatalogsResponse?.result || null);
      setProductCatalogs(productCatalogsResponse?.result || null);
      await refreshPreviewAndResolve(workingDraft?.id);
    }

    if (myFetchId !== fetchIdRef.current) return;
    setIsLoading(false);
  };

  const patchDraft = (patch) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    setIsDirty(true);
  };

  const onFeatureChange = (slug, nextValue) => {
    const current = draft?.features || [];
    const without = current.filter((value) => value.feature_slug !== slug);
    patchDraft({ features: nextValue ? [...without, nextValue] : without });
  };

  const onSave = async () => {
    if (!draft?.id) return;

    setIsSaving(true);

    const response = await updateEntityRecord({
      service: admin.services.planVersion,
      payload: {
        id: draft.id,
        features: draft.features || [],
        composition: draft.composition || { includes: [] },
        prices: draft.prices || [],
        currency: draft.currency || admin.currency,
        currency_exponent: draft.currency_exponent ?? admin.minorUnits ?? 0,
        collection_policy: draft.collection_policy || null,
      },
    });

    setIsSaving(false);

    if (!response?.success) {
      openSnackbar(response?.message || labels.saveFailed, "error");
      return;
    }

    setIsDirty(false);
    pristineDraftRef.current = JSON.stringify(draft);
    openSnackbar(labels.saved, "success");
    await refreshPreviewAndResolve(draft.id);
  };

  const onRename = async () => {
    const nextName = editedTitle.trim();
    setIsEditingTitle(false);

    if (!nextName || nextName === plan?.name) return;

    const response = await updateEntityRecord({ service: admin.services.plan, payload: { id: plan.id, name: nextName } });

    if (!response?.success) {
      openSnackbar(labels.renameFailed, "error");
      return;
    }

    setPlan((previous) => ({ ...previous, name: nextName }));
  };

  // Client-side mirror of the publish blockers, so problems surface while editing, not at the dialog.
  const validation = (() => {
    if (!draft) return [];
    const items = [];

    for (const value of draft.features || []) {
      const needsNumber = value.mode === "included" && ["limit", "quota", "duration"].includes(value.value_type);
      if (needsNumber && !Number.isFinite(value.number_value)) {
        items.push({ severity: "error", message: `"${value.feature_slug}" is on but has no value.` });
      }
    }

    for (const price of draft.prices || []) {
      if (!Number.isFinite(price?.amount_minor)) {
        items.push({ severity: "error", message: fillTemplate(labels.priceWithoutAmount, { cycle: price?.cycle || labels.unnamedCycle }) });
      }
    }

    for (const value of draft.features || []) {
      const overage = value.overage_price;
      if (overage && !(Number.isInteger(overage.amount_minor) && overage.amount_minor >= 0 && overage.per_quantity >= 1)) {
        items.push({ severity: "error", message: fillTemplate(labels.incompleteOverage, { feature: value.feature_slug }) });
      }
    }

    if (!(draft.prices || []).length) {
      items.push({ severity: "warning", message: labels.noPrices });
    }

    return items;
  })();

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [planId]);

  useEffect(() => {
    const onHashChange = () => setActiveTab(getTabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isDirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Render
  if (isLoading) {
    return (
      <section className="d-flex justify-content-center align-items-center py-5">
        <Spinner />
      </section>
    );
  }

  if (!plan) {
    return (
      <section className="text-center py-5">
        <p className="text-muted">{labels.planNotFound}</p>
        <Button onClick={() => admin.navigateTo({ type: "products" })} sx={{ textTransform: "none" }}>
          {labels.backToProducts}
        </Button>
      </section>
    );
  }

  const editableTabs = ["composer", "composition", "pricing"];
  const needsDraft = editableTabs.includes(activeTab) && !draft;

  const renderContent = () => {
    if (needsDraft) {
      return (
        <div className="alert alert-secondary border-0 text-center w-75 mx-auto mt-4">
          {frozenParts[0]}
          <strong>{labels.tabVersions}</strong>
          {frozenParts[1]}
        </div>
      );
    }

    switch (activeTab) {
      case "composition":
        return <CompositionTab plan={plan} draft={draft} onCompositionChange={(composition) => patchDraft({ composition })} />;
      case "pricing":
        return (
          <PricingTab
            draft={draft}
            currencies={Object.values(versionCatalogs?.currencies || {})}
            productCatalogs={productCatalogs}
            productPolicy={{ ...(productCatalogs?.collection_policy_defaults || {}), ...(product?.collection_policy || {}) }}
            plans={productPlans.filter((productPlan) => productPlan.active_version_id)}
            onPricesChange={(prices) => patchDraft({ prices })}
            onCurrencyChange={(patch) => patchDraft(patch)}
            onCollectionPolicyChange={(collection_policy) => patchDraft({ collection_policy })}
          />
        );
      case "preview":
        return (
          <section className="h-100" style={{ overflowY: "auto" }}>
            <div className="px-3 pt-3 mx-auto" style={{ maxWidth: 560 }}>
              <SectionIntro
                Icon={VisibilityIcon}
                title={admin.labels.studioIntro.preview.title}
                lead={admin.labels.studioIntro.preview.lead}
                example={admin.labels.studioIntro.preview.example}
              />
              <CardPreview plan={preview} isStale={isDirty} emptyLabel={labels.previewEmpty} />
            </div>
          </section>
        );
      case "versions":
        return <VersionsTab plan={plan} versions={versions} subscriptions={subscriptions} onChanged={initializeComponent} />;
      case "composer":
      default:
        return (
          <ComposerTab
            plan={plan}
            draft={draft}
            features={features}
            resolved={resolved}
            preview={preview}
            isDirty={isDirty}
            validation={validation}
            onFeatureChange={onFeatureChange}
          />
        );
    }
  };

  return (
    <section className="d-flex flex-column bg-light" style={{ height: "calc(100vh - 135px)" }}>
      {/* Page header — breadcrumb, inline title, contextual actions */}
      <div className="d-flex flex-column bg-white border-bottom" style={{ padding: "8px 16px" }}>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex flex-column gap-0" style={{ minWidth: 0 }}>
            <Breadcrumbs aria-label="breadcrumb" separator="/" sx={{ fontSize: "11px", mb: 0.5 }}>
              <AdminLink target={{ type: "overview" }} underline="hover" color="inherit">
                {labels.breadcrumbRoot}
              </AdminLink>
              <AdminLink
                target={plan.product_id ? { type: "product", id: plan.product_id, tab: "plans" } : { type: "products" }}
                underline="hover"
                color="inherit"
              >
                {product?.name || labels.breadcrumbPlans}
              </AdminLink>
              <p className="text-dark m-0" style={{ fontSize: "11px" }}>
                {plan.slug}
              </p>
            </Breadcrumbs>

            <div className="d-flex align-items-center gap-2 my-1 flex-wrap">
              {isEditingTitle ? (
                <TextField
                  value={editedTitle}
                  onChange={(event) => setEditedTitle(event.target.value)}
                  onBlur={onRename}
                  onKeyDown={(event) => event.key === "Enter" && onRename()}
                  autoFocus
                  variant="standard"
                  InputProps={{ style: { fontSize: "18px", fontWeight: 600 } }}
                />
              ) : (
                <div className="d-flex align-items-center gap-1">
                  <h5 className="fw-bold mx-0 my-1" style={{ fontSize: "18px", color: "#111827", lineHeight: 1.2 }}>
                    {plan.name}
                  </h5>
                  <IconButton
                    size="small"
                    onClick={() => {
                      setEditedTitle(plan.name);
                      setIsEditingTitle(true);
                    }}
                    sx={{ padding: "2px" }}
                  >
                    <EditIcon fontSize="small" sx={{ fontSize: 16, color: "#9CA3AF" }} />
                  </IconButton>
                </div>
              )}

              {plan.active_version_id ? (
                <Chip
                  label={labels.onSale}
                  size="small"
                  sx={{ height: 20, fontSize: 10, fontWeight: 600, backgroundColor: tint("#2e7d32", "1A"), color: "#2e7d32" }}
                />
              ) : (
                <Chip label={labels.notOnSale} size="small" variant="outlined" sx={{ height: 20, fontSize: 10 }} />
              )}
              {isDirty && (
                <Chip
                  label={labels.unsavedChanges}
                  size="small"
                  sx={{ height: 20, fontSize: 10, fontWeight: 600, backgroundColor: "#FEF3C7", color: "#92400E" }}
                />
              )}
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 align-self-center flex-shrink-0">
            {draft && (
              <Button
                variant="outlined"
                size="small"
                disabled={isSaving || !isDirty}
                onClick={onSave}
                startIcon={isSaving ? <CircularProgress size={14} /> : <SaveIcon sx={{ fontSize: 16 }} />}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "13px",
                  borderColor: THEME_COLORS.brandPrimary,
                  color: THEME_COLORS.brandPrimary,
                }}
              >
                {isSaving ? labels.saving : labels.saveDraft}
              </Button>
            )}
            {draft && (
              <Button
                variant="contained"
                size="small"
                disableElevation
                onClick={() => changeTab("versions")}
                sx={{ textTransform: "none", fontWeight: 600, fontSize: "13px", backgroundColor: THEME_COLORS.brandPrimary }}
              >
                {labels.versionsPublishAction}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tab bar — the house 32px strip */}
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
              fontSize: "11px",
              minHeight: 32,
              minWidth: 0,
              padding: "0 12px",
              color: "#374151",
              "&.Mui-selected": { color: "#2563EB", fontWeight: 600 },
              "&:hover": { backgroundColor: "#F9FAFB" },
            },
          }}
        >
          <Tab icon={<TuneIcon sx={{ fontSize: 13 }} />} iconPosition="start" label={labels.tabComposer} value="composer" />
          <Tab icon={<AccountTreeIcon sx={{ fontSize: 13 }} />} iconPosition="start" label={labels.tabComposition} value="composition" />
          <Tab icon={<PaymentsIcon sx={{ fontSize: 13 }} />} iconPosition="start" label={labels.tabPricing} value="pricing" />
          <Tab icon={<VisibilityIcon sx={{ fontSize: 13 }} />} iconPosition="start" label={labels.tabPreview} value="preview" />
          <Tab icon={<HistoryIcon sx={{ fontSize: 13 }} />} iconPosition="start" label={labels.tabVersions} value="versions" />
        </Tabs>
      </div>

      {/* Content */}
      <section className="flex-grow-1 bg-white" style={{ overflow: "hidden", minHeight: 0 }}>
        {renderContent()}
      </section>
    </section>
  );
}

export default withMonetizationAdmin(PlanStudio);
