import React, { useState } from "react";
import { Button, Checkbox, CircularProgress, FormControlLabel, MenuItem, TextField } from "@mui/material";
import { openSnackbar } from "@link-loom/react-sdk";
import HelpHint, { helpAdornment, helpHeader } from "../../../shared/HelpHint.component";
import { createEntityRecord } from "../../../../../../services/utils/entityServiceAdapter";
import SelectField from "../../../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../../admin/MonetizationAdminContext";


const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Create a plan and jump straight into its studio, where the real work happens. Creating a plan
 * also drafts its first version, so the studio always opens on something editable.
 */
function PlanQuickCreate({ productId = "", onUpdatedEntity = () => {}, onCreated = null, setIsOpen = () => {} }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const copy = admin.labels.catalog.planQuickCreate;
  const language = String(admin.locale || "en").slice(0, 2).toLowerCase();
  // Hooks

  // Models
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [cardVariant, setCardVariant] = useState("standard");
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [openStudio, setOpenStudio] = useState(true);

  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  // Component Functions
  const onNameChange = (value) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!productId) {
      openSnackbar(copy.needsProduct, "error");
      return;
    }

    if (!name.trim() || !slug.trim()) {
      openSnackbar(copy.giveName, "error");
      return;
    }

    setIsLoading(true);

    const response = await createEntityRecord({
      service: admin.services.plan,
      payload: {
        product_id: productId,
        name: name.trim(),
        slug: slugify(slug),
        tagline: tagline ? { [language]: tagline } : undefined,
        card_variant: isHighlighted ? "highlighted" : cardVariant,
        is_highlighted: isHighlighted,
        highlight_label: isHighlighted ? { [language]: copy.mostPopular } : undefined,
      },
    });

    setIsLoading(false);

    if (!response || !response.success) {
      openSnackbar(response?.message || copy.couldNotCreate, "error");
      return;
    }

    onUpdatedEntity("create", response);
    setIsOpen(false);

    if (openStudio && response.result?.id) {
      if (onCreated) {
        onCreated(response.result);
        return;
      }

      admin.navigateTo({ type: "plan", id: response.result.id, tab: "composer" });
    }
  };

  // Render
  return (
    <div style={{ width: "min(760px, 94vw)", margin: "0 auto" }}>
      <section className="card mb-0">
        <header
          className="d-flex align-items-center justify-content-between"
          style={{ padding: "12px 60px 10px 24px", borderBottom: "1px solid #eef0f2" }}
        >
          <h2 className="m-0" style={{ fontSize: 18, fontWeight: 600 }}>
            {name || copy.newPlan}
          </h2>
        </header>

        <form onSubmit={onSubmit}>
          <section className="p-4" style={{ borderLeft: `5px solid ${THEME_COLORS.brandPrimary}` }}>
            <TextField
              fullWidth
              autoFocus
              label={copy.name}
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder={copy.namePlaceholder}
              InputProps={{ endAdornment: helpAdornment(admin.labels.help.plan) }}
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
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                  inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.planSlug) }}
                />
              </div>
              <div className="col-12 col-xl-6 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  label={copy.cardStyle}
                  value={isHighlighted ? "highlighted" : cardVariant}
                  onChange={(event) => {
                    setCardVariant(event.target.value);
                    setIsHighlighted(event.target.value === "highlighted");
                  }}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.cardVariant) }}
                >
                  <MenuItem value="standard">{copy.optionStandard}</MenuItem>
                  <MenuItem value="highlighted">{copy.optionHighlighted}</MenuItem>
                  <MenuItem value="banner">{copy.optionBanner}</MenuItem>
                </SelectField>
              </div>
            </div>
          </section>

          <section className="p-4">
            <TextField
              fullWidth
              size="small"
              label={copy.tagline}
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              placeholder={copy.taglinePlaceholder}
            />
            <FormControlLabel
              className="mt-2"
              control={<Checkbox size="small" checked={openStudio} onChange={(event) => setOpenStudio(event.target.checked)} />}
              label={<span style={{ fontSize: 13 }}>{copy.openStudio}</span>}
            />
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
              {copy.createPlan}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default withMonetizationAdmin(PlanQuickCreate);
