import React, { useEffect, useState } from "react";
import { Button, CircularProgress, IconButton, MenuItem, TextField } from "@mui/material";
import { Add as AddIcon, Close as CloseIcon } from "@mui/icons-material";
import { CountrySelector, openSnackbar } from "@link-loom/react-sdk";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchEntityCollection } from "../../../../../services/utils/entityServiceAdapter";
import { formatCountry } from "../../../../format/value-formatter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";


const MAX_TAX_IDS = 5;

/**
 * Create or edit a billing profile — here, the issuer of a product's invoices. The same shape serves
 * customers; the issuer-only parts are the invoice number prefix and the branding.
 *
 * Invoices copy the profile when they are issued, so a change only reaches invoices issued after it.
 */
function BillingProfileManage({ entitySelected = null, suggestedOwnerIdentity = "", onSaved = () => {}, setIsOpen = () => {} }) {
  const admin = useMonetizationAdmin();
  const copy = admin.labels.catalog.billingProfile;
  const OWNER_TYPES = ["organization", "user"].map((name) => ({ name, title: copy.ownerTypes[name] }));
  const LOCALES = ["en", "es"].map((name) => ({ name, title: copy.locales[name] }));
  const THEME_COLORS = admin.theme;
  const countryValue = (code) => (code ? { country: { iso_code: code, name: formatCountry(code, { locale: admin.locale }) } } : null);

  // Models
  const isEdit = Boolean(entitySelected?.id);
  const [ownerIdentity, setOwnerIdentity] = useState(entitySelected?.owner_identity || suggestedOwnerIdentity);
  const [ownerType, setOwnerType] = useState(entitySelected?.owner_type || "organization");
  const [legalName, setLegalName] = useState(entitySelected?.legal_name || "");
  const [displayName, setDisplayName] = useState(entitySelected?.display_name || "");
  const [email, setEmail] = useState(entitySelected?.email || "");
  const [phone, setPhone] = useState(entitySelected?.phone || "");
  const [address, setAddress] = useState(entitySelected?.address || {});
  const [taxIds, setTaxIds] = useState(entitySelected?.tax_ids || []);
  const [preferredLocale, setPreferredLocale] = useState(entitySelected?.preferred_locale || "en");
  const [invoicePrefix, setInvoicePrefix] = useState(entitySelected?.invoice_prefix || "");
  const [branding, setBranding] = useState(entitySelected?.branding || {});
  const [taxIdTypes, setTaxIdTypes] = useState([]);

  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // Component Functions
  const patchAddress = (field, value) => setAddress((previous) => ({ ...previous, [field]: value }));
  const patchBranding = (field, value) => setBranding((previous) => ({ ...previous, [field]: value }));
  const patchTaxId = (index, patch) =>
    setTaxIds((previous) => previous.map((taxId, position) => (position === index ? { ...taxId, ...patch } : taxId)));
  const errorFor = (field) => fieldErrors[field] || "";

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!ownerIdentity.trim()) {
      openSnackbar(copy.enterTheVeripassIdentityThis, "error");
      return;
    }

    setIsLoading(true);
    setFieldErrors({});

    const response = await admin.services.billingProfile.save({
      owner_identity: ownerIdentity.trim(),
      owner_type: ownerType,
      legal_name: legalName,
      display_name: displayName,
      email,
      phone,
      address,
      tax_ids: taxIds,
      preferred_locale: preferredLocale,
      invoice_prefix: invoicePrefix,
      branding,
    });

    setIsLoading(false);

    if (!response?.success) {
      setFieldErrors(response?.result?.fields || {});
      openSnackbar(response?.message || copy.theBillingProfileCouldNot, "error");
      return;
    }

    onSaved(response.result);
    setIsOpen(false);
  };

  // Lifecycle
  useEffect(() => {
    (async () => {
      const response = await fetchEntityCollection({
        service: admin.services.billingProfile,
        payload: { queryselector: "catalogs" },
      });
      setTaxIdTypes(Object.values(response?.result?.tax_id_types || {}));
    })();
  }, []);

  // Render
  return (
    <div style={{ width: "min(760px, 94vw)", margin: "0 auto" }}>
      <section className="card mb-0">
        <header
          className="d-flex align-items-center justify-content-between"
          style={{ padding: "12px 60px 10px 24px", borderBottom: `1px solid ${THEME_COLORS.borderMuted}` }}
        >
          <h2 className="m-0" style={{ fontSize: 18, fontWeight: 600 }}>
            {legalName || (isEdit ? entitySelected.legal_name : copy.newIssuer)}
          </h2>
        </header>

        <form onSubmit={onSubmit}>
          <section className="p-4" style={{ borderLeft: `5px solid ${THEME_COLORS.brandPrimary}` }}>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-8 px-1">
                <TextField
                  fullWidth
                  autoFocus={!isEdit}
                  label={copy.legalName}
                  value={legalName}
                  onChange={(event) => setLegalName(event.target.value)}
                  placeholder={copy.blackwoodStoneHoldingsInc}
                  error={Boolean(errorFor("legal_name"))}
                  helperText={errorFor("legal_name")}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.issuerProfile) }}
                />
              </div>
              <div className="col-12 col-xl-4 px-1">
                <TextField
                  fullWidth
                  label={copy.invoiceNumberPrefix}
                  value={invoicePrefix}
                  onChange={(event) => setInvoicePrefix(event.target.value.toUpperCase())}
                  placeholder={copy.inv}
                  error={Boolean(errorFor("invoice_prefix"))}
                  helperText={errorFor("invoice_prefix")}
                  inputProps={{ style: { fontFamily: "monospace" } }}
                />
              </div>
            </div>
          </section>

          <section className="px-4 py-3" style={{ backgroundColor: THEME_COLORS.surfaceMuted }}>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-8 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.veripassIdentity}
                  value={ownerIdentity}
                  disabled={isEdit}
                  onChange={(event) => setOwnerIdentity(event.target.value)}
                  placeholder={copy.veripass}
                  inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
                />
              </div>
              <div className="col-12 col-xl-4 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  label={copy.kind}
                  value={ownerType}
                  disabled={isEdit}
                  onChange={(event) => setOwnerType(event.target.value)}
                >
                  {OWNER_TYPES.map((entry) => (
                    <MenuItem key={entry.name} value={entry.name}>
                      {entry.title}
                    </MenuItem>
                  ))}
                </SelectField>
              </div>
            </div>
          </section>

          <section className="p-4" style={{ maxHeight: "55vh", overflowY: "auto" }}>
            <p className="text-muted mb-3" style={{ fontSize: "0.8rem" }}>
              {copy.contactAndAddressExactlyAs}
            </p>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.displayName}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.billingEmail}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  error={Boolean(errorFor("email"))}
                  helperText={errorFor("email")}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.phone}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  label={copy.invoiceLanguage}
                  value={preferredLocale}
                  onChange={(event) => setPreferredLocale(event.target.value)}
                >
                  {LOCALES.map((entry) => (
                    <MenuItem key={entry.name} value={entry.name}>
                      {entry.title}
                    </MenuItem>
                  ))}
                </SelectField>
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.address}
                  value={address.line1 || ""}
                  onChange={(event) => patchAddress("line1", event.target.value)}
                  error={Boolean(errorFor("address.line1"))}
                  helperText={errorFor("address.line1")}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.suiteFloor}
                  value={address.line2 || ""}
                  onChange={(event) => patchAddress("line2", event.target.value)}
                />
              </div>
              <div className="col-12 col-xl-4 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.city}
                  value={address.city || ""}
                  onChange={(event) => patchAddress("city", event.target.value)}
                  error={Boolean(errorFor("address.city"))}
                  helperText={errorFor("address.city")}
                />
              </div>
              <div className="col-6 col-xl-4 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.stateOrRegion}
                  value={address.region || ""}
                  onChange={(event) => patchAddress("region", event.target.value)}
                />
              </div>
              <div className="col-6 col-xl-4 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.postalCode}
                  value={address.postal_code || ""}
                  onChange={(event) => patchAddress("postal_code", event.target.value)}
                  error={Boolean(errorFor("address.postal_code"))}
                  helperText={errorFor("address.postal_code")}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <CountrySelector
                  label={copy.country}
                  value={countryValue(address.country)}
                  onChange={({ country }) => {
                    if (country?.iso_code && country.iso_code !== address.country) {
                      patchAddress("country", country.iso_code);
                    }
                  }}
                />
                {errorFor("address.country") && <small className="text-danger">{errorFor("address.country")}</small>}
              </div>
            </div>

            <p className="text-muted mt-4 mb-2" style={{ fontSize: "0.8rem" }}>
              {copy.taxIds}
            </p>
            {taxIds.map((taxId, index) => (
              <div key={index} className="d-flex align-items-start gap-2 mb-2 flex-wrap">
                <SelectField
                  size="small"
                  label={copy.type}
                  value={taxId.type || ""}
                  onChange={(event) => patchTaxId(index, { type: event.target.value })}
                  error={Boolean(errorFor(`tax_ids.${index}.type`))}
                  sx={{ width: 120 }}
                >
                  {taxIdTypes.map((type) => (
                    <MenuItem key={type.name} value={type.name}>
                      {type.title}
                    </MenuItem>
                  ))}
                </SelectField>
                {taxId.type === "other" && (
                  <TextField
                    size="small"
                    label={copy.name}
                    value={taxId.label || ""}
                    onChange={(event) => patchTaxId(index, { label: event.target.value })}
                    error={Boolean(errorFor(`tax_ids.${index}.label`))}
                    sx={{ width: 140 }}
                  />
                )}
                <TextField
                  size="small"
                  label={copy.number}
                  value={taxId.value || ""}
                  onChange={(event) => patchTaxId(index, { value: event.target.value })}
                  error={Boolean(errorFor(`tax_ids.${index}.value`))}
                  helperText={errorFor(`tax_ids.${index}.value`)}
                  sx={{ flex: "1 1 160px" }}
                />
                <div style={{ flex: "1 1 200px" }}>
                  <CountrySelector
                    label={copy.issuedIn}
                    value={countryValue(taxId.country)}
                    onChange={({ country }) => {
                      if (country?.iso_code && country.iso_code !== taxId.country) {
                        patchTaxId(index, { country: country.iso_code });
                      }
                    }}
                  />
                </div>
                <IconButton
                  size="small"
                  onClick={() => setTaxIds((previous) => previous.filter((_, position) => position !== index))}
                >
                  <CloseIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </div>
            ))}
            {taxIds.length < MAX_TAX_IDS && (
              <Button
                size="small"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={() => setTaxIds((previous) => [...previous, { type: "", value: "", country: address.country || "" }])}
                sx={{ textTransform: "none", color: THEME_COLORS.brandPrimary }}
              >
                {copy.addATaxId}
              </Button>
            )}

            <p className="text-muted mt-4 mb-2" style={{ fontSize: "0.8rem" }}>
              {copy.howInvoicesLook}
            </p>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-9 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.logoUrlHttps}
                  value={branding.logo_url || ""}
                  onChange={(event) => patchBranding("logo_url", event.target.value)}
                  error={Boolean(errorFor("branding.logo_url"))}
                  helperText={errorFor("branding.logo_url")}
                />
              </div>
              <div className="col-12 col-xl-3 px-1">
                <TextField
                  fullWidth
                  size="small"
                  type="color"
                  label={copy.accent}
                  value={branding.accent_color || THEME_COLORS.brandPrimary}
                  onChange={(event) => patchBranding("accent_color", event.target.value)}
                  error={Boolean(errorFor("branding.accent_color"))}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.website}
                  value={branding.website || ""}
                  onChange={(event) => patchBranding("website", event.target.value)}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.supportEmail}
                  value={branding.support_email || ""}
                  onChange={(event) => patchBranding("support_email", event.target.value)}
                />
              </div>
              <div className="col-12 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.footer}
                  value={branding.footer_text || ""}
                  onChange={(event) => patchBranding("footer_text", event.target.value)}
                  placeholder={copy.thankYouForYourBusiness}
                />
              </div>
            </div>
          </section>

          <footer
            className="d-flex justify-content-between align-items-center px-4 py-3"
            style={{ borderTop: `1px solid ${THEME_COLORS.borderMuted}` }}
          >
            <Button onClick={() => setIsOpen(false)} sx={{ textTransform: "none", color: THEME_COLORS.textMuted }}>
              {copy.cancel}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={isLoading}
              startIcon={isLoading ? <CircularProgress size={14} /> : null}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                backgroundColor: THEME_COLORS.successDark,
                "&:hover": { backgroundColor: THEME_COLORS.success },
              }}
            >
              {isEdit ? copy.saveChanges : copy.createIssuer}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default withMonetizationAdmin(BillingProfileManage);
