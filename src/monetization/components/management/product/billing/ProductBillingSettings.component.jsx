import React, { useEffect, useRef, useState } from "react";
import { Button, Card, CardContent, CircularProgress, MenuItem, TextField } from "@mui/material";
import { Edit as EditIcon } from "@mui/icons-material";
import { PopUp, openSnackbar } from "@link-loom/react-sdk";


import CollectionPolicyFields from "../../collection-policy/CollectionPolicyFields.component";
import BillingProfileManage from "../../billing-profile/manage/BillingProfileManage.component";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchMultipleEntities, updateEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";

const GLOBAL_ORGANIZATION = "global";
/**
 * How a product bills: what happens to someone who arrives without a plan, the collection terms its
 * plans sell with, and who issues its invoices.
 */
function ProductBillingSettings({ product, onProductUpdated = () => {} }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const CARD_SX = { borderRadius: "12px", boxShadow: "none", border: `1px solid ${THEME_COLORS.borderMuted}` };

  // Models
  const [catalogs, setCatalogs] = useState(null);
  const [plans, setPlans] = useState([]);
  const [issuer, setIssuer] = useState(null);
  const [defaultPolicy, setDefaultPolicy] = useState(product?.default_policy || "");
  const [defaultPlanId, setDefaultPlanId] = useState(product?.default_plan_id || "");
  const [organizationId, setOrganizationId] = useState(
    product?.organization_id && product.organization_id !== GLOBAL_ORGANIZATION
      ? product.organization_id
      : admin.actor?.organization_id || ""
  );
  const [collectionPolicy, setCollectionPolicy] = useState(product?.collection_policy || null);

  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isIssuerOpen, setIsIssuerOpen] = useState(false);
  const fetchIdRef = useRef(0);

  // Configs
  const policies = Object.values(catalogs?.default_policies || {});
  const handsOutDefaultPlan = defaultPolicy === catalogs?.default_policies?.defaultPlan?.name;
  const sellablePlans = plans.filter((plan) => plan.active_version_id);

  // Component Functions
  const initializeComponent = async () => {
    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const [catalogsResponse, plansResponse, issuerResponse] = await fetchMultipleEntities([
      { service: admin.services.product, payload: { queryselector: "catalogs" } },
      { service: admin.services.plan, payload: { queryselector: "product-id", search: product.id, pageSize: 500 } },
      ...(product.issuer_profile_id
        ? [{ service: admin.services.billingProfile, payload: { queryselector: "id", search: product.issuer_profile_id } }]
        : []),
    ]);

    if (myFetchId !== fetchIdRef.current) return;

    setCatalogs(catalogsResponse?.result || null);
    setPlans(plansResponse?.result?.items || []);
    setIssuer(issuerResponse?.result?.items?.[0] || null);
    setIsLoading(false);
  };

  const onSave = async () => {
    if (handsOutDefaultPlan && !defaultPlanId) {
      openSnackbar("Choose the plan people are put on.", "error");
      return;
    }

    setIsSaving(true);

    const response = await updateEntityRecord({
      service: admin.services.product,
      payload: {
        id: product.id,
        default_policy: defaultPolicy,
        ...(defaultPlanId ? { default_plan_id: defaultPlanId } : {}),
        ...(handsOutDefaultPlan && organizationId.trim() ? { organization_id: organizationId.trim() } : {}),
        collection_policy: collectionPolicy,
      },
    });

    setIsSaving(false);

    if (!response?.success) {
      openSnackbar(response?.message || "The billing settings could not be saved.", "error");
      return;
    }

    openSnackbar("Billing settings saved.", "success");
    onProductUpdated();
  };

  const onIssuerSaved = async (profile) => {
    setIssuer(profile);

    if (!profile?.id || profile.id === product.issuer_profile_id) {
      openSnackbar("Issuer saved.", "success");
      return;
    }

    const response = await updateEntityRecord({
      service: admin.services.product,
      payload: { id: product.id, issuer_profile_id: profile.id },
    });

    if (!response?.success) {
      openSnackbar(response?.message || "The issuer was saved but could not be linked to this product.", "error");
      return;
    }

    openSnackbar("Issuer saved and linked to this product.", "success");
    onProductUpdated();
  };

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [product?.id]);

  // Render
  if (isLoading) {
    return (
      <section className="d-flex justify-content-center align-items-center" style={{ minHeight: "30vh" }}>
        <CircularProgress size={24} />
      </section>
    );
  }

  return (
    <main className="container-fluid p-3 bg-light">
      <section className="row g-3">
        <article className="col-xl-7">
          <Card sx={CARD_SX}>
            <CardContent>
              <h5 className="fw-bold mb-1">Customers without a plan</h5>
              <p className="text-muted small mb-3">What happens the first time someone uses this product with no subscription.</p>
              <div className="row g-3 mx-0">
                <div className="col-12 px-1">
                  <SelectField
                    fullWidth
                    size="small"
                    label="Usage without a plan"
                    value={defaultPolicy}
                    onChange={(event) => setDefaultPolicy(event.target.value)}
                    InputProps={{ endAdornment: helpAdornment(admin.labels.help.defaultPolicy) }}
                  >
                    {policies.map((policy) => (
                      <MenuItem key={policy.name} value={policy.name}>
                        {policy.title}
                      </MenuItem>
                    ))}
                  </SelectField>
                </div>
                {handsOutDefaultPlan && (
                  <>
                    <div className="col-12 col-xl-6 px-1">
                      <SelectField
                        fullWidth
                        size="small"
                        label="Default plan"
                        value={defaultPlanId}
                        onChange={(event) => setDefaultPlanId(event.target.value)}
                        helperText={sellablePlans.length ? "" : "No plan of this product has a version on sale yet."}
                        InputProps={{ endAdornment: helpAdornment(admin.labels.help.defaultPlan) }}
                      >
                        {sellablePlans.map((plan) => (
                          <MenuItem key={plan.id} value={plan.id}>
                            {plan.name}
                          </MenuItem>
                        ))}
                      </SelectField>
                    </div>
                    <div className="col-12 col-xl-6 px-1">
                      <TextField
                        fullWidth
                        size="small"
                        label="Operated by organization"
                        value={organizationId}
                        onChange={(event) => setOrganizationId(event.target.value)}
                        inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
                        InputProps={{ endAdornment: helpAdornment(admin.labels.help.operatingOrganization) }}
                      />
                    </div>
                  </>
                )}
              </div>

              <h5 className="fw-bold mt-4 mb-1">Collection policy</h5>
              <p className="text-muted small mb-3">
                The terms every plan of this product sells with. Empty fields use the value shown.
              </p>
              <CollectionPolicyFields
                value={collectionPolicy}
                fallback={catalogs?.collection_policy_defaults || {}}
                catalogs={catalogs}
                plans={sellablePlans}
                onChange={setCollectionPolicy}
              />

              <div className="d-flex justify-content-end mt-3">
                <Button
                  variant="contained"
                  disableElevation
                  disabled={isSaving}
                  onClick={onSave}
                  startIcon={isSaving ? <CircularProgress size={14} /> : null}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    backgroundColor: THEME_COLORS.successDark,
                    "&:hover": { backgroundColor: THEME_COLORS.success },
                  }}
                >
                  Save billing settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </article>

        <article className="col-xl-5">
          <Card sx={CARD_SX}>
            <CardContent>
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <div>
                  <h5 className="fw-bold mb-1">Issuer</h5>
                  <p className="text-muted small m-0">Who sells, as printed on every invoice of this product.</p>
                </div>
                <Button
                  size="small"
                  onClick={() => setIsIssuerOpen(true)}
                  startIcon={<EditIcon sx={{ fontSize: 16 }} />}
                  sx={{ textTransform: "none", fontWeight: 600, color: THEME_COLORS.brandPrimary, flexShrink: 0 }}
                >
                  {issuer ? "Edit issuer" : "Set up issuer"}
                </Button>
              </div>

              {issuer ? (
                <section className="small">
                  <p className="fw-semibold text-dark m-0">{issuer.legal_name}</p>
                  {issuer.address?.line1 && <p className="text-muted m-0">{issuer.address.line1}</p>}
                  <p className="text-muted m-0">
                    {[issuer.address?.city, issuer.address?.region, issuer.address?.postal_code, issuer.address?.country]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  {(issuer.tax_ids || []).map((taxId) => (
                    <p key={`${taxId.type}-${taxId.value}`} className="text-muted m-0">
                      {(taxId.label || taxId.type || "").toUpperCase()} {taxId.value}
                    </p>
                  ))}
                  {issuer.email && <p className="text-muted m-0">{issuer.email}</p>}
                  <p className="text-muted mt-2 mb-0">
                    Invoice numbers: <span className="font-monospace text-dark">{issuer.invoice_prefix || "INV"}-000001</span>
                  </p>
                </section>
              ) : (
                <div className="alert alert-secondary border-0 small m-0">
                  No issuer yet. Invoices print the product name as the seller until one is set up.
                </div>
              )}
            </CardContent>
          </Card>
        </article>
      </section>

      <PopUp
        id="issuer-profile-modal"
        isOpen={isIssuerOpen}
        setIsOpen={setIsIssuerOpen}
        className="col-lg-7 col-md-10 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {isIssuerOpen && <BillingProfileManage entitySelected={issuer} onSaved={onIssuerSaved} setIsOpen={setIsIssuerOpen} />}
      </PopUp>
    </main>
  );
}

export default withMonetizationAdmin(ProductBillingSettings);
