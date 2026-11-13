import React from "react";
import { MenuItem, TextField } from "@mui/material";
import HelpHint, { helpAdornment, helpHeader } from "../shared/HelpHint.component";
import SelectField from "../shared/SelectField.component";
import { useMonetizationAdmin } from "../../../admin/MonetizationAdminContext";
import { fillTemplate } from "../../../format/value-formatter";


const toWholeNumber = (raw) => (raw === "" ? undefined : Math.max(0, Math.round(Number(raw))));

/**
 * The collection terms: when an invoice is due, how often a failed payment is retried, how many
 * times, and what happens when every attempt fails.
 *
 * Every field is optional. An empty field keeps the value shown as its placeholder — `fallback`, the
 * terms this level inherits (the system defaults for a product, the product's terms for a plan) — so
 * an override only ever says what it changes.
 */
function CollectionPolicyFields({ value, fallback = {}, catalogs, plans = [], disabled = false, onChange }) {
  const admin = useMonetizationAdmin();
  const labels = admin.labels.studio;
  const policy = value || {};
  const units = Object.values(catalogs?.retry_interval_units || {});
  const actions = Object.values(catalogs?.exhausted_actions || {});
  const retryInterval = policy.retry_interval || {};
  const fallbackInterval = fallback.retry_interval || {};
  const effectiveAction = policy.on_exhausted || fallback.on_exhausted;
  const actionTitle = (name) =>
    labels.catalogTitles?.exhaustedActions?.[name] || actions.find((action) => action.name === name)?.title || name || "";
  const unitTitle = (name) =>
    labels.catalogTitles?.retryUnits?.[name] || units.find((unit) => unit.name === name)?.title?.toLowerCase() || name || "";
  const capitalized = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : "");
  const planName = (id) => plans.find((plan) => plan.id === id)?.name || "";

  const paymentTermsDays = policy.payment_terms_days ?? fallback.payment_terms_days;

  // Component Functions
  const patch = (fields) => {
    const next = { ...policy, ...fields };

    Object.keys(next).forEach((field) => {
      if (next[field] === undefined || next[field] === "") {
        delete next[field];
      }
    });

    onChange(Object.keys(next).length ? next : null);
  };

  const patchRetryInterval = (fields) => {
    const next = {
      value: retryInterval.value ?? fallbackInterval.value,
      unit: retryInterval.unit || fallbackInterval.unit,
      ...fields,
    };
    patch({ retry_interval: Number.isFinite(next.value) && next.value > 0 ? next : undefined });
  };

  // Render
  return (
    <div className="row g-3 mx-0">
      <div className="col-12 col-xl-6 px-1">
        <TextField
          fullWidth
          size="small"
          type="number"
          label={labels.policyPaymentTerms}
          value={policy.payment_terms_days ?? ""}
          placeholder={String(fallback.payment_terms_days ?? "")}
          disabled={disabled}
          onChange={(event) => patch({ payment_terms_days: toWholeNumber(event.target.value) })}
          InputLabelProps={{ shrink: true }}
          InputProps={{ endAdornment: helpAdornment(admin.labels.help.paymentTerms) }}
        />
      </div>
      <div className="col-12 col-xl-6 px-1">
        <TextField
          fullWidth
          size="small"
          type="number"
          label={labels.policyMaxAttempts}
          value={policy.max_attempts ?? ""}
          placeholder={String(fallback.max_attempts ?? "")}
          disabled={disabled}
          onChange={(event) => patch({ max_attempts: toWholeNumber(event.target.value) || undefined })}
          InputLabelProps={{ shrink: true }}
          InputProps={{ endAdornment: helpAdornment(admin.labels.help.maxAttempts) }}
        />
      </div>
      <div className="col-6 col-xl-3 px-1">
        <TextField
          fullWidth
          size="small"
          type="number"
          label={labels.policyRetryEvery}
          value={retryInterval.value ?? ""}
          placeholder={String(fallbackInterval.value ?? "")}
          disabled={disabled}
          onChange={(event) => patchRetryInterval({ value: toWholeNumber(event.target.value) })}
          InputLabelProps={{ shrink: true }}
        />
      </div>
      <div className="col-6 col-xl-3 px-1">
        <SelectField
          fullWidth
          size="small"
          label={labels.policyUnit}
          value={retryInterval.unit || fallbackInterval.unit || ""}
          disabled={disabled}
          onChange={(event) => patchRetryInterval({ unit: event.target.value })}
          InputProps={{ endAdornment: helpAdornment(admin.labels.help.retryInterval) }}
        >
          {units.map((unit) => (
            <MenuItem key={unit.name} value={unit.name}>
              {capitalized(labels.catalogTitles?.retryUnits?.[unit.name]) || unit.title}
            </MenuItem>
          ))}
        </SelectField>
      </div>
      <div className="col-12 col-xl-6 px-1">
        <TextField
          fullWidth
          size="small"
          type="number"
          label={labels.policyResponseTimeout}
          value={policy.response_timeout_hours ?? ""}
          placeholder={String(fallback.response_timeout_hours ?? "")}
          disabled={disabled}
          onChange={(event) => patch({ response_timeout_hours: toWholeNumber(event.target.value) || undefined })}
          InputLabelProps={{ shrink: true }}
          InputProps={{ endAdornment: helpAdornment(admin.labels.help.responseTimeout) }}
        />
      </div>
      <div className="col-12 col-xl-6 px-1">
        <SelectField
          fullWidth
          size="small"
          label={labels.policyOnExhausted}
          value={policy.on_exhausted || ""}
          disabled={disabled}
          onChange={(event) => patch({ on_exhausted: event.target.value })}
          SelectProps={{
            displayEmpty: true,
            renderValue: (selected) => actionTitle(selected) || fillTemplate(labels.policyInheritedValue, { value: actionTitle(fallback.on_exhausted) }),
          }}
          InputLabelProps={{ shrink: true }}
          InputProps={{ endAdornment: helpAdornment(admin.labels.help.onExhausted) }}
        >
          <MenuItem value="">{fillTemplate(labels.policyInheritOption, { value: actionTitle(fallback.on_exhausted) })}</MenuItem>
          {actions.map((action) => (
            <MenuItem key={action.name} value={action.name}>
              {capitalized(labels.catalogTitles?.exhaustedActions?.[action.name]) || action.title}
            </MenuItem>
          ))}
        </SelectField>
      </div>
      {effectiveAction === catalogs?.exhausted_actions?.downgrade?.name && (
        <div className="col-12 col-xl-6 px-1">
          <SelectField
            fullWidth
            size="small"
            label={labels.policyDowngradePlan}
            value={policy.downgrade_plan_id || ""}
            disabled={disabled}
            onChange={(event) => patch({ downgrade_plan_id: event.target.value })}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                planName(selected) ||
                (fallback.downgrade_plan_id ? fillTemplate(labels.policyInheritedValue, { value: planName(fallback.downgrade_plan_id) }) : labels.policyChoosePlan),
            }}
            InputLabelProps={{ shrink: true }}
          >
            {plans.map((plan) => (
              <MenuItem key={plan.id} value={plan.id}>
                {plan.name}
              </MenuItem>
            ))}
          </SelectField>
        </div>
      )}
      <div className="col-12 px-1">
        <small className="text-muted" style={{ fontSize: 12 }}>
          {fillTemplate(paymentTermsDays ? labels.policySummaryDays : labels.policySummarySameDay, {
            days: paymentTermsDays,
            every: retryInterval.value ?? fallbackInterval.value ?? "—",
            unit: unitTitle(retryInterval.unit || fallbackInterval.unit),
            attempts: policy.max_attempts ?? fallback.max_attempts ?? "—",
            action: actionTitle(effectiveAction).toLowerCase(),
          })}
        </small>
      </div>
    </div>
  );
}

export default CollectionPolicyFields;
