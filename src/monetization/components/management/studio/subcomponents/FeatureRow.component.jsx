import React from "react";
import { Chip, IconButton, MenuItem, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import { AllInclusive as AllInclusiveIcon } from "@mui/icons-material";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fillTemplate, formatNumber } from "../../../../format/value-formatter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";


const NUMERIC_TYPES = ["quota", "limit", "duration", "metered"];
// Only allowances that are consumed and refilled can be billed past their end.
const BILLABLE_OVERAGE_TYPES = ["quota", "metered"];

const toWholeNumber = (raw) => (raw === "" ? null : Math.max(0, Math.round(Number(raw))));

/**
 * One row of the composer: a feature, and this plan's answer for it.
 *
 * The three states are the heart of the matrix, and they are deliberately not a checkbox:
 *   - On       → granted, with a value
 *   - Crossed  → shown on the card struck through ("a higher plan gives you this")
 *   - Off      → not on the card at all
 * Collapsing crossed and off into one "no" would erase the difference the card exists to show.
 *
 * An inherited row is read-only until overridden — it shows which plan it came from and what was
 * applied to it, and "Override" copies it into this plan's own answers.
 *
 * A row from another product's catalog is fully read-only (`readOnly`): overriding it here would
 * mint a new same-named metric on this product instead of touching the inherited one. Those are
 * adjusted on the include itself, in the Inherits tab.
 */
function FeatureRow({ feature, value, inherited, readOnly = false, currency = "", onChange }) {
  const admin = useMonetizationAdmin();
  const labels = admin.labels.studio;
  const typeName = feature.value_type?.name || "boolean";
  const typeColor = feature.value_type?.color || "#607d8b";
  const isNumeric = NUMERIC_TYPES.includes(typeName);
  const isOwn = Boolean(value);
  const isInherited = !isOwn && Boolean(inherited);
  const effective = value || inherited || null;

  const state = !effective ? "hidden" : effective.mode === "excluded" ? "excluded" : "included";
  const canPriceOverage =
    state === "included" && isOwn && BILLABLE_OVERAGE_TYPES.includes(typeName) && effective.mode !== "unlimited";
  const sourceLabel = inherited?.source_plan_name || inherited?.source_plan_slug || "";

  // Component Functions
  const setState = (next) => {
    if (!next) return;

    if (next === "hidden") {
      onChange(null);
      return;
    }

    if (next === "excluded") {
      onChange({ feature_slug: feature.slug, value_type: typeName, mode: "excluded" });
      return;
    }

    // Turning a feature on starts from the inherited value when there is one, so an override begins
    // where the source left off instead of from a blank box.
    const base = inherited || {};
    onChange({
      feature_slug: feature.slug,
      value_type: typeName,
      mode: base.mode === "unlimited" ? "unlimited" : "included",
      number_value: Number.isFinite(base.number_value) ? base.number_value : isNumeric ? 0 : undefined,
      boolean_value: typeName === "boolean" ? true : undefined,
      string_value: base.string_value ?? undefined,
      display_text: base.display_text ?? undefined,
    });
  };

  const patchValue = (patch) => {
    onChange({ ...(value || { feature_slug: feature.slug, value_type: typeName, mode: "included" }), ...patch });
  };

  const patchOveragePrice = (patch) => {
    const next = {
      amount_minor: value?.overage_price?.amount_minor ?? null,
      per_quantity: value?.overage_price?.per_quantity ?? 1,
      ...patch,
    };
    patchValue({ overage_price: next.amount_minor === null ? undefined : next });
  };

  const sampleLine = () => {
    const source = effective;
    if (!source || source.mode === "excluded") return feature.display_template_unlimited || feature.name;

    if (source.display_text?.[admin.locale]) return source.display_text[admin.locale];
    if (source.display_text?.en) return source.display_text.en;
    if (typeof source.display_text === "string" && source.display_text) return source.display_text;

    const template =
      source.mode === "unlimited" ? feature.display_template_unlimited || feature.display_template : feature.display_template;
    const amount = Number.isFinite(source.number_value) ? formatNumber(source.number_value, { locale: admin.locale }) : "";

    // Rows from another product's catalog have no local template — show the value plainly.
    if (!template) {
      if (source.mode === "unlimited") return `${feature.name} — ${labels.rowUnlimitedLower}`;
      return amount ? `${feature.name}: ${amount}` : feature.name;
    }

    return template
      .replace(/\{value\}/g, amount)
      .replace(/\{unit_plural\}/g, feature.unit_plural || feature.unit || "")
      .replace(/\{unit\}/g, feature.unit || "")
      .replace(/\{period\}/g, feature.reset_period?.mode || "")
      .replace(/\s+/g, " ")
      .trim();
  };

  // Render
  return (
    <div
      className="py-2 px-2"
      style={{ borderBottom: "1px solid #f3f4f6", backgroundColor: isInherited ? "#fafbfc" : "transparent" }}
    >
      <div className="d-flex flex-wrap align-items-center gap-2">
        {/* Identity */}
        <div style={{ flex: "1 1 220px", minWidth: 180 }}>
          <div className="d-flex align-items-center gap-1">
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }} className="text-truncate">
              {feature.name}
            </Typography>
            <HelpHint help={feature.description?.[admin.locale] || feature.description?.en || admin.labels.help.feature} size={13} />
          </div>
          <div className="d-flex align-items-center gap-1 flex-wrap">
            <Chip
              label={feature.value_type?.title || typeName}
              size="small"
              sx={{ height: 16, fontSize: 9, fontWeight: 600, backgroundColor: tint(typeColor, "1A"), color: typeColor }}
            />
            {isInherited && (
              <Tooltip
                title={
                  inherited.applied_operation?.operation === "multiply"
                    ? fillTemplate(labels.rowInheritedMultiplied, { source: sourceLabel, factor: inherited.applied_operation.factor })
                    : fillTemplate(labels.rowInherited, { source: sourceLabel })
                }
              >
                <Chip
                  label={
                    inherited.applied_operation?.operation === "multiply"
                      ? fillTemplate(labels.rowFromMultiplied, { source: sourceLabel, factor: inherited.applied_operation.factor })
                      : fillTemplate(labels.rowFrom, { source: sourceLabel })
                  }
                  size="small"
                  sx={{ height: 16, fontSize: 9, fontWeight: 600, backgroundColor: tint("#7C3AED", "14"), color: "#7C3AED" }}
                />
              </Tooltip>
            )}
          </div>
        </div>

        {/* State */}
        {readOnly ? (
          <Tooltip title={labels.rowViaInheritsHint}>
            <Chip label={labels.rowViaInherits} size="small" variant="outlined" sx={{ height: 22, fontSize: 11, color: "#7C3AED" }} />
          </Tooltip>
        ) : (
          <ToggleButtonGroup
            exclusive
            size="small"
            value={state}
            onChange={(_event, next) => setState(next)}
            sx={{ flexShrink: 0, "& .MuiToggleButton-root": { px: 1, py: 0.25, fontSize: 11, textTransform: "none" } }}
          >
            <ToggleButton value="included">{labels.rowStateOn}</ToggleButton>
            <Tooltip title={admin.labels.help.excludedFeature}>
              <ToggleButton value="excluded" sx={{ textDecoration: "line-through" }}>
                {labels.rowStateCrossed}
              </ToggleButton>
            </Tooltip>
            <Tooltip title={admin.labels.help.hiddenFeature}>
              <ToggleButton value="hidden">{labels.rowStateOff}</ToggleButton>
            </Tooltip>
          </ToggleButtonGroup>
        )}

        {/* Value widget */}
        <div className="d-flex align-items-center gap-1" style={{ flex: "0 1 240px", minWidth: 170 }}>
          {state === "included" && isOwn && isNumeric && (
            <>
              <TextField
                size="small"
                type="number"
                value={effective.mode === "unlimited" ? "" : (effective.number_value ?? "")}
                disabled={effective.mode === "unlimited"}
                placeholder={effective.mode === "unlimited" ? labels.rowUnlimited : "0"}
                onChange={(event) =>
                  patchValue({ mode: "included", number_value: event.target.value === "" ? null : Number(event.target.value) })
                }
                inputProps={{ style: { textAlign: "right", fontSize: 13, padding: "6px 8px" } }}
                sx={{ width: 110 }}
              />
              <Tooltip title={admin.labels.help.unlimitedValue}>
                <IconButton
                  size="small"
                  onClick={() => patchValue({ mode: effective.mode === "unlimited" ? "included" : "unlimited" })}
                  sx={{
                    border: "1px solid",
                    borderColor: effective.mode === "unlimited" ? "#2e7d32" : "#e5e7eb",
                    borderRadius: "8px",
                    color: effective.mode === "unlimited" ? "#2e7d32" : "#9ca3af",
                    backgroundColor: effective.mode === "unlimited" ? tint("#2e7d32", "14") : "transparent",
                  }}
                >
                  <AllInclusiveIcon sx={{ fontSize: 15 }} />
                </IconButton>
              </Tooltip>
              {typeName === "metered" && (
                <SelectField
                  size="small"
                  value={effective.mode === "addon" ? "addon" : "included"}
                  onChange={(event) => patchValue({ mode: event.target.value })}
                  sx={{ width: 120 }}
                >
                  <MenuItem value="included">{labels.rowIncluded}</MenuItem>
                  <MenuItem value="addon">{labels.rowAddon}</MenuItem>
                </SelectField>
              )}
            </>
          )}

          {state === "included" && isOwn && typeName === "enum" && (
            <SelectField
              size="small"
              value={effective.string_value || ""}
              onChange={(event) => patchValue({ string_value: event.target.value })}
              sx={{ minWidth: 150 }}
            >
              {(feature.options || []).map((option) => {
                const name = option?.name ?? option;
                return (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                );
              })}
            </SelectField>
          )}

          {state === "included" && isOwn && typeName === "descriptive" && (
            <TextField
              size="small"
              fullWidth
              placeholder={labels.rowWordsOnCard}
              value={effective.display_text?.[admin.locale] || effective.display_text?.en || ""}
              onChange={(event) => patchValue({ display_text: { ...(effective.display_text || {}), [admin.locale]: event.target.value } })}
            />
          )}

          {isInherited && !readOnly && state !== "hidden" && (
            <Chip
              label={labels.rowOverride}
              size="small"
              onClick={() => setState("included")}
              sx={{ height: 22, fontSize: 11, cursor: "pointer" }}
              variant="outlined"
            />
          )}
        </div>
      </div>

      {canPriceOverage && (
        <div className="d-flex align-items-center flex-wrap gap-2 mt-1 ms-1">
          <Typography variant="caption" sx={{ fontSize: 11.5, color: "#6b7280" }}>
            {labels.rowExtraUsageCosts}
          </Typography>
          <TextField
            size="small"
            type="number"
            placeholder={labels.rowNotBilled}
            value={value?.overage_price?.amount_minor ?? ""}
            onChange={(event) => patchOveragePrice({ amount_minor: toWholeNumber(event.target.value) })}
            inputProps={{ style: { textAlign: "right", fontSize: 12, padding: "4px 8px" } }}
            sx={{ width: 110 }}
          />
          <Typography variant="caption" sx={{ fontSize: 11.5, color: "#6b7280" }}>
            {fillTemplate(labels.rowCurrencyPer, { currency })}
          </Typography>
          <TextField
            size="small"
            type="number"
            value={value?.overage_price?.per_quantity ?? 1}
            disabled={!value?.overage_price}
            onChange={(event) => patchOveragePrice({ per_quantity: Math.max(1, toWholeNumber(event.target.value) || 1) })}
            inputProps={{ style: { textAlign: "right", fontSize: 12, padding: "4px 8px" } }}
            sx={{ width: 90 }}
          />
          <Typography variant="caption" sx={{ fontSize: 11.5, color: "#6b7280" }}>
            {feature.unit_plural || feature.unit || labels.rowUnitsFallback}
          </Typography>
          <HelpHint help={admin.labels.help.overagePrice} size={13} />
        </div>
      )}

      {/* The sentence this row becomes on the card */}
      {state !== "hidden" && (
        <Typography
          variant="caption"
          sx={{
            display: "block",
            mt: 0.25,
            ml: 0.25,
            fontSize: 11.5,
            color: state === "excluded" ? "#9ca3af" : "#6b7280",
            textDecoration: state === "excluded" ? "line-through" : "none",
          }}
        >
          {sampleLine()}
        </Typography>
      )}
    </div>
  );
}

export default FeatureRow;
