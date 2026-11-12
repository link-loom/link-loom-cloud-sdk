import React, { useState } from "react";
import { Autocomplete, Button, Chip, CircularProgress, MenuItem, TextField } from "@mui/material";
import { openSnackbar } from "@link-loom/react-sdk";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { createEntityRecord, updateEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";


const PRODUCT_KINDS = [
  { name: "platform", title: "Platform" },
  { name: "module", title: "Module" },
  { name: "service", title: "Service" },
  { name: "marketplace", title: "Marketplace" },
  { name: "internal", title: "Internal" },
];

const METERING_MODES = [
  { name: "lenient", title: "Lenient — allow when the engine is down" },
  { name: "strict", title: "Strict — refuse when the engine is down" },
];

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Create or edit a product. One form for both, because a product's identity is small: what it is
 * called, how it is drawn, and how metering behaves when the engine cannot answer. How it bills lives
 * in the product's Billing tab.
 */
function ProductManage({ entitySelected = null, onUpdatedEntity = () => {}, setIsOpen = () => {} }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  // Models
  const isEdit = Boolean(entitySelected?.id);
  const [name, setName] = useState(entitySelected?.name || "");
  const [slug, setSlug] = useState(entitySelected?.slug || "");
  const [aliases, setAliases] = useState(entitySelected?.aliases || []);
  const [kind, setKind] = useState(entitySelected?.product_kind?.name || "platform");
  const [tags, setTags] = useState(entitySelected?.tags || []);
  const [accentColor, setAccentColor] = useState(entitySelected?.brand?.accent_color || "#2A317B");
  const [homeUrl, setHomeUrl] = useState(entitySelected?.brand?.home_url || "");
  const [taglineEn, setTaglineEn] = useState(entitySelected?.presentation?.tagline?.en || "");
  const [taglineEs, setTaglineEs] = useState(entitySelected?.presentation?.tagline?.es || "");
  const [displayOrder, setDisplayOrder] = useState(entitySelected?.display_order ?? 0);
  const [meteringMode, setMeteringMode] = useState(entitySelected?.metering_mode || "lenient");

  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(isEdit);

  // Component Functions
  const onNameChange = (value) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      openSnackbar("Give the product a name.", "error");
      return;
    }

    if (!slug.trim()) {
      openSnackbar("Give the product a permanent name (slug).", "error");
      return;
    }

    setIsLoading(true);

    const kindEntry = PRODUCT_KINDS.find((entry) => entry.name === kind);
    const payload = {
      ...(isEdit ? { id: entitySelected.id } : {}),
      name: name.trim(),
      slug: slugify(slug),
      aliases,
      tags,
      product_kind: kindEntry ? { name: kindEntry.name, title: kindEntry.title } : undefined,
      brand: { ...(entitySelected?.brand || {}), accent_color: accentColor, home_url: homeUrl },
      presentation: {
        ...(entitySelected?.presentation || {}),
        tagline: { en: taglineEn, es: taglineEs },
      },
      display_order: Number(displayOrder) || 0,
      metering_mode: meteringMode,
    };

    const response = isEdit
      ? await updateEntityRecord({ service: admin.services.product, payload })
      : await createEntityRecord({ service: admin.services.product, payload });

    setIsLoading(false);

    if (!response || !response.success) {
      openSnackbar(response?.message || "The product could not be saved.", "error");
      return;
    }

    onUpdatedEntity(isEdit ? "update" : "create", response);
    setIsOpen(false);
  };

  // Render
  return (
    <div style={{ width: "min(680px, 92vw)", margin: "0 auto" }}>
      <section className="card mb-0">
        <header
          className="d-flex align-items-center justify-content-between"
          style={{ padding: "12px 60px 10px 24px", borderBottom: `1px solid ${THEME_COLORS.surfaceMuted || "#eef0f2"}` }}
        >
          <small className="text-muted">
            Products / <span className="text-dark fw-semibold">{name || (isEdit ? entitySelected.name : "New product")}</span>
          </small>
        </header>

        <form onSubmit={onSubmit}>
          <section className="p-4" style={{ borderLeft: `5px solid ${THEME_COLORS.brandPrimary}` }}>
            <TextField
              fullWidth
              autoFocus={!isEdit}
              label="Name"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="Link Loom Cloud"
              InputProps={{ endAdornment: helpAdornment(admin.labels.help.product) }}
            />
          </section>

          <section className="px-4 py-3" style={{ backgroundColor: "#f5f7f9" }}>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label="Permanent name"
                  value={slug}
                  disabled={isEdit}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                  inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.productSlug) }}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  label="Kind"
                  value={kind}
                  onChange={(event) => setKind(event.target.value)}
                >
                  {PRODUCT_KINDS.map((entry) => (
                    <MenuItem key={entry.name} value={entry.name}>
                      {entry.title}
                    </MenuItem>
                  ))}
                </SelectField>
              </div>
              <div className="col-12 px-1">
                <Autocomplete
                  multiple
                  freeSolo
                  size="small"
                  options={[]}
                  value={aliases}
                  onChange={(_event, next) => setAliases(next.map((alias) => slugify(alias)))}
                  renderTags={(value, getTagProps) =>
                    value.map((option, index) => (
                      <Chip
                        label={option}
                        size="small"
                        {...getTagProps({ index })}
                        key={option}
                        sx={{ fontFamily: "monospace", fontSize: 11 }}
                      />
                    ))
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Other spellings already in use"
                      placeholder="Type and press Enter"
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {params.InputProps?.endAdornment}
                            {helpAdornment(admin.labels.help.aliases)}
                          </>
                        ),
                      }}
                    />
                  )}
                />
              </div>
            </div>
          </section>

          <section className="p-4" style={{ minHeight: 150 }}>
            <p className="text-muted mb-3" style={{ fontSize: "0.8rem" }}>
              How the product presents itself, and what metering does when the engine cannot answer.
            </p>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label="Tagline (English)"
                  value={taglineEn}
                  onChange={(event) => setTaglineEn(event.target.value)}
                  placeholder="App platform"
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label="Tagline (Spanish)"
                  value={taglineEs}
                  onChange={(event) => setTaglineEs(event.target.value)}
                  placeholder="Plataforma de apps"
                />
              </div>
              <div className="col-6 col-xl-3 px-1">
                <TextField
                  fullWidth
                  size="small"
                  type="color"
                  label="Accent"
                  value={accentColor}
                  onChange={(event) => setAccentColor(event.target.value)}
                />
              </div>
              <div className="col-6 col-xl-3 px-1">
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Order"
                  value={displayOrder}
                  onChange={(event) => setDisplayOrder(event.target.value)}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label="Website"
                  value={homeUrl}
                  onChange={(event) => setHomeUrl(event.target.value)}
                  placeholder="https://linkloom.io/"
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  label="If the engine cannot answer"
                  value={meteringMode}
                  onChange={(event) => setMeteringMode(event.target.value)}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.meteringMode) }}
                >
                  {METERING_MODES.map((entry) => (
                    <MenuItem key={entry.name} value={entry.name}>
                      {entry.title}
                    </MenuItem>
                  ))}
                </SelectField>
              </div>
              <div className="col-12 px-1">
                <Autocomplete
                  multiple
                  freeSolo
                  size="small"
                  options={["ecosystem-premium"]}
                  value={tags}
                  onChange={(_event, next) => setTags(next.map((tag) => slugify(tag)))}
                  renderTags={(value, getTagProps) =>
                    value.map((option, index) => <Chip label={option} size="small" {...getTagProps({ index })} key={option} />)
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Tags"
                      placeholder="Type and press Enter"
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {params.InputProps?.endAdornment}
                            {helpAdornment(admin.labels.help.productTags)}
                          </>
                        ),
                      }}
                    />
                  )}
                />
              </div>
            </div>
          </section>

          <footer
            className="d-flex justify-content-between align-items-center px-4 py-3"
            style={{ borderTop: "1px solid #eef0f2" }}
          >
            <Button onClick={() => setIsOpen(false)} sx={{ textTransform: "none", color: THEME_COLORS.textMuted }}>
              Cancel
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
              {isEdit ? "Save changes" : "Register product"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default withMonetizationAdmin(ProductManage);
