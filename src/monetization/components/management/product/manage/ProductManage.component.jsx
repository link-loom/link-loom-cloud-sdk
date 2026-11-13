import React, { useState } from "react";
import { Autocomplete, Button, Chip, CircularProgress, MenuItem, TextField } from "@mui/material";
import { openSnackbar } from "@link-loom/react-sdk";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { createEntityRecord, updateEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";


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
  const copy = admin.labels.catalog.productManage;
  const PRODUCT_KINDS = ["platform", "module", "service", "marketplace", "internal"].map((name) => ({
    name,
    title: copy.kinds[name],
  }));
  const METERING_MODES = ["lenient", "strict"].map((name) => ({ name, title: copy.meteringModes[name] }));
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
      openSnackbar(copy.giveTheProductAName, "error");
      return;
    }

    if (!slug.trim()) {
      openSnackbar(copy.giveTheProductAPermanent, "error");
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
      openSnackbar(response?.message || copy.theProductCouldNotBe, "error");
      return;
    }

    onUpdatedEntity(isEdit ? "update" : "create", response);
    setIsOpen(false);
  };

  // Render
  return (
    <div style={{ width: "min(760px, 94vw)", margin: "0 auto" }}>
      <section className="card mb-0">
        <header
          className="d-flex align-items-center justify-content-between"
          style={{ padding: "12px 60px 10px 24px", borderBottom: `1px solid ${THEME_COLORS.surfaceMuted || "#eef0f2"}` }}
        >
          <h2 className="m-0" style={{ fontSize: 18, fontWeight: 600 }}>
            {name || (isEdit ? entitySelected.name : copy.newProduct)}
          </h2>
        </header>

        <form onSubmit={onSubmit}>
          <section className="p-4" style={{ borderLeft: `5px solid ${THEME_COLORS.brandPrimary}` }}>
            <TextField
              fullWidth
              autoFocus={!isEdit}
              label={copy.name}
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder={copy.linkLoomCloud}
              InputProps={{ endAdornment: helpAdornment(admin.labels.help.product) }}
            />
          </section>

          <section className="px-4 py-3" style={{ backgroundColor: "#f5f7f9" }}>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.permanentName}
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
                  label={copy.kind}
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
                      label={copy.otherSpellingsAlreadyInUse}
                      placeholder={copy.typeAndPressEnter}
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
              {copy.howTheProductPresentsItself}
            </p>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.taglineEnglish}
                  value={taglineEn}
                  onChange={(event) => setTaglineEn(event.target.value)}
                  placeholder={copy.appPlatform}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.taglineSpanish}
                  value={taglineEs}
                  onChange={(event) => setTaglineEs(event.target.value)}
                  placeholder={copy.plataformaDeApps}
                />
              </div>
              <div className="col-6 col-xl-3 px-1">
                <TextField
                  fullWidth
                  size="small"
                  type="color"
                  label={copy.accent}
                  value={accentColor}
                  onChange={(event) => setAccentColor(event.target.value)}
                />
              </div>
              <div className="col-6 col-xl-3 px-1">
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label={copy.order}
                  value={displayOrder}
                  onChange={(event) => setDisplayOrder(event.target.value)}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label={copy.website}
                  value={homeUrl}
                  onChange={(event) => setHomeUrl(event.target.value)}
                  placeholder={copy.httpsLinkloomIo}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  label={copy.ifTheEngineCannotAnswer}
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
                      label={copy.tags}
                      placeholder={copy.typeAndPressEnter}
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
              {isEdit ? copy.saveChanges : copy.registerProduct}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default withMonetizationAdmin(ProductManage);
