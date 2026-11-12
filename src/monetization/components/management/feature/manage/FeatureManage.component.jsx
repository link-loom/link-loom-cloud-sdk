import React, { useMemo, useState } from "react";
import { Button, Chip, CircularProgress, MenuItem, TextField, Typography } from "@mui/material";
import { openSnackbar } from "@link-loom/react-sdk";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { createEntityRecord, updateEntityRecord } from "../../../../../services/utils/entityServiceAdapter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";


const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9.]+/g, ".")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "");

/**
 * Define or edit one feature: what kind of thing it is, whose allowance it is, when it resets, and
 * how its value becomes a sentence on the card. Plans then only fill in values for it.
 */
function FeatureManage({
  productId = "",
  catalogs = null,
  entitySelected = null,
  onUpdatedEntity = () => {},
  setIsOpen = () => {},
}) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  // Models
  const isEdit = Boolean(entitySelected?.id);
  const [name, setName] = useState(entitySelected?.name || "");
  const [slug, setSlug] = useState(entitySelected?.slug || "");
  const [valueType, setValueType] = useState(entitySelected?.value_type?.name || "quota");
  const [category, setCategory] = useState(entitySelected?.category?.name || "capacity");
  const [unit, setUnit] = useState(entitySelected?.unit || "");
  const [unitPlural, setUnitPlural] = useState(entitySelected?.unit_plural || "");
  const [template, setTemplate] = useState(entitySelected?.display_template || "");
  const [templateUnlimited, setTemplateUnlimited] = useState(entitySelected?.display_template_unlimited || "");
  const [quotaScope, setQuotaScope] = useState(entitySelected?.quota_scope || "subscription");
  const [resetMode, setResetMode] = useState(entitySelected?.reset_period?.mode || "month");
  const [enforcementMode, setEnforcementMode] = useState(entitySelected?.enforcement?.mode || "hard");
  const [onExceed, setOnExceed] = useState(entitySelected?.enforcement?.on_exceed || "block");
  const [displayOrder, setDisplayOrder] = useState(entitySelected?.display_order ?? 10);
  const [optionsText, setOptionsText] = useState(
    (entitySelected?.options || []).map((option) => option?.name ?? option).join(", ")
  );

  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(isEdit);

  // Configs — read the enumerations the server exposes, fall back to the known set.
  const valueTypes = useMemo(
    () =>
      Object.values(
        catalogs?.value_types || {
          quota: { name: "quota", title: "Allowance", color: "#ef6c00" },
          limit: { name: "limit", title: "Ceiling", color: "#c62828" },
          boolean: { name: "boolean", title: "On or off", color: "#1976d2" },
          duration: { name: "duration", title: "Duration", color: "#00796b" },
          enum: { name: "enum", title: "Choice", color: "#7b1fa2" },
          descriptive: { name: "descriptive", title: "Words only", color: "#546e7a" },
          metered: { name: "metered", title: "Counted", color: "#5d4037" },
        }
      ),
    [catalogs]
  );
  const categories = useMemo(() => Object.values(catalogs?.categories || {}), [catalogs]);

  const isNumeric = ["quota", "limit", "duration", "metered"].includes(valueType);
  const isEnum = valueType === "enum";

  // Component Functions
  const onNameChange = (value) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!productId && !isEdit) {
      openSnackbar("This screen needs a product — open one from the products list first.", "error");
      return;
    }

    if (!name.trim() || !slug.trim()) {
      openSnackbar("Give the feature a name.", "error");
      return;
    }

    setIsLoading(true);

    const typeEntry = valueTypes.find((entry) => entry.name === valueType);
    const categoryEntry = categories.find((entry) => entry.name === category);
    const payload = {
      ...(isEdit ? { id: entitySelected.id } : { product_id: productId }),
      name: name.trim(),
      slug: slugify(slug),
      value_type: typeEntry ? { name: typeEntry.name, title: typeEntry.title, color: typeEntry.color } : { name: valueType },
      category: categoryEntry || { name: category },
      unit: unit.trim(),
      unit_plural: unitPlural.trim() || undefined,
      display_template: template,
      display_template_unlimited: templateUnlimited,
      quota_scope: quotaScope,
      reset_period: { mode: resetMode },
      enforcement: { mode: enforcementMode, on_exceed: onExceed, soft_limit_pct: 80 },
      display_order: Number(displayOrder) || 0,
      options: isEnum
        ? optionsText
            .split(",")
            .map((option) => option.trim())
            .filter(Boolean)
            .map((option) => ({ name: option }))
        : undefined,
    };

    const response = isEdit
      ? await updateEntityRecord({ service: admin.services.feature, payload })
      : await createEntityRecord({ service: admin.services.feature, payload });

    setIsLoading(false);

    if (!response || !response.success) {
      openSnackbar(response?.message || "The feature could not be saved.", "error");
      return;
    }

    onUpdatedEntity(isEdit ? "update" : "create", response);
    setIsOpen(false);
  };

  // Live sample of the card line, so the author sees the sentence while shaping the template.
  const sampleLine = (template || "")
    .replace(/\{value\}/g, "25,000")
    .replace(/\{unit_plural\}/g, unitPlural || unit || "units")
    .replace(/\{unit\}/g, unit || "unit")
    .replace(/\{period\}/g, resetMode)
    .replace(/\s+/g, " ")
    .trim();

  // Render
  return (
    <div style={{ width: "min(680px, 92vw)", margin: "0 auto" }}>
      <section className="card mb-0">
        <header
          className="d-flex align-items-center justify-content-between"
          style={{ padding: "12px 60px 10px 24px", borderBottom: "1px solid #eef0f2" }}
        >
          <small className="text-muted">
            Feature catalog / <span className="text-dark fw-semibold">{name || "New feature"}</span>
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
              placeholder="Workflow runs"
              InputProps={{ endAdornment: helpAdornment(admin.labels.help.feature) }}
            />
          </section>

          <section className="px-4 py-3" style={{ backgroundColor: "#f5f7f9" }}>
            <div className="row g-3 mx-0">
              <div className="col-12 col-xl-7 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label="Metric — the word programs send"
                  value={slug}
                  disabled={isEdit}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                  inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.metric) }}
                />
              </div>
              <div className="col-12 col-xl-5 px-1">
                <SelectField
                  fullWidth
                  size="small"
                  disabled={isEdit}
                  label="What kind of thing is it"
                  value={valueType}
                  onChange={(event) => setValueType(event.target.value)}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.valueType) }}
                >
                  {valueTypes.map((entry) => (
                    <MenuItem key={entry.name} value={entry.name}>
                      <span className="d-inline-flex align-items-center gap-2">
                        <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: entry.color || "#999" }} />
                        {entry.title}
                      </span>
                    </MenuItem>
                  ))}
                </SelectField>
              </div>
            </div>
          </section>

          <section className="p-4" style={{ minHeight: 150 }}>
            <div className="row g-3 mx-0">
              {isNumeric && (
                <>
                  <div className="col-6 col-xl-3 px-1">
                    <TextField
                      fullWidth
                      size="small"
                      label="Unit"
                      value={unit}
                      onChange={(event) => setUnit(event.target.value)}
                      placeholder="run"
                    />
                  </div>
                  <div className="col-6 col-xl-3 px-1">
                    <TextField
                      fullWidth
                      size="small"
                      label="Plural"
                      value={unitPlural}
                      onChange={(event) => setUnitPlural(event.target.value)}
                      placeholder="runs"
                    />
                  </div>
                  <div className="col-6 col-xl-3 px-1">
                    <SelectField
                      fullWidth
                      size="small"
                      label="Resets"
                      value={resetMode}
                      onChange={(event) => setResetMode(event.target.value)}
                      InputProps={{ endAdornment: helpAdornment(admin.labels.help.resetPeriod) }}
                    >
                      <MenuItem value="none">Never — a fixed ceiling</MenuItem>
                      <MenuItem value="day">Every day</MenuItem>
                      <MenuItem value="month">Every month</MenuItem>
                      <MenuItem value="year">Every year</MenuItem>
                      <MenuItem value="cycle">Every billing cycle</MenuItem>
                    </SelectField>
                  </div>
                  <div className="col-6 col-xl-3 px-1">
                    <SelectField
                      fullWidth
                      size="small"
                      label="Whose allowance"
                      value={quotaScope}
                      onChange={(event) => setQuotaScope(event.target.value)}
                      InputProps={{ endAdornment: helpAdornment(admin.labels.help.quotaScope) }}
                    >
                      <MenuItem value="subscription">Shared by the subscriber</MenuItem>
                      <MenuItem value="subject">Per subject</MenuItem>
                    </SelectField>
                  </div>
                  <div className="col-6 col-xl-4 px-1">
                    <SelectField
                      fullWidth
                      size="small"
                      label="At the ceiling"
                      value={onExceed}
                      onChange={(event) => {
                        setOnExceed(event.target.value);
                        setEnforcementMode(event.target.value === "observe" ? "meter" : "hard");
                      }}
                      InputProps={{ endAdornment: helpAdornment(admin.labels.help.enforcement) }}
                    >
                      <MenuItem value="block">Stop</MenuItem>
                      <MenuItem value="overage">Allow and bill the extra</MenuItem>
                      <MenuItem value="throttle">Make it wait</MenuItem>
                      <MenuItem value="observe">Just count</MenuItem>
                    </SelectField>
                  </div>
                </>
              )}

              {isEnum && (
                <div className="col-12 px-1">
                  <TextField
                    fullWidth
                    size="small"
                    label="Choices, separated by commas"
                    value={optionsText}
                    onChange={(event) => setOptionsText(event.target.value)}
                    placeholder="community, email, priority"
                  />
                </div>
              )}

              <div className="col-12 col-xl-8 px-1">
                <TextField
                  fullWidth
                  size="small"
                  label="How it reads on the card"
                  value={template}
                  onChange={(event) => setTemplate(event.target.value)}
                  placeholder="{value} {unit_plural} / month included"
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.displayTemplate) }}
                />
              </div>
              <div className="col-6 col-xl-4 px-1">
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Order on the card"
                  value={displayOrder}
                  onChange={(event) => setDisplayOrder(event.target.value)}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.displayOrder) }}
                />
              </div>
              {isNumeric && (
                <div className="col-12 px-1">
                  <TextField
                    fullWidth
                    size="small"
                    label="How it reads when unlimited"
                    value={templateUnlimited}
                    onChange={(event) => setTemplateUnlimited(event.target.value)}
                    placeholder="Unlimited {unit_plural}"
                  />
                </div>
              )}
              {!!sampleLine && (
                <div className="col-12 px-1">
                  <Typography variant="caption" sx={{ color: THEME_COLORS.textMuted || "#6b7280" }}>
                    On the card this reads:{" "}
                    <Chip label={sampleLine} size="small" sx={{ height: 22, fontSize: 12, fontWeight: 500 }} />
                  </Typography>
                </div>
              )}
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
              {isEdit ? "Save changes" : "Define feature"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default withMonetizationAdmin(FeatureManage);
