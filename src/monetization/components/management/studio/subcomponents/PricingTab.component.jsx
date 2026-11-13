import React from "react";
import { Button, Checkbox, FormControlLabel, MenuItem, TextField, Typography } from "@mui/material";
import { Add as AddIcon, Close as CloseIcon, Payments as PaymentsIcon } from "@mui/icons-material";
import { IconButton } from "@mui/material";


import CollectionPolicyFields from "../../collection-policy/CollectionPolicyFields.component";
import SectionIntro from "../../shared/SectionIntro.component";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fillTemplate, formatNumber } from "../../../../format/value-formatter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";

const CYCLES = ["monthly", "annual", "one-time"];

/**
 * What the plan costs, per billing cycle. Every figure is stored as an exact whole number — the
 * per-month figure of an annual price included, because a discount's rounding is a decision, not
 * arithmetic. A live warning appears when the badge and the stored figures disagree.
 *
 * The currency comes from the engine's list, and its decimal places with it. Below the prices, the
 * version can override the product's collection terms field by field.
 */
function PricingTab({
  draft,
  currencies = [],
  productCatalogs,
  productPolicy = {},
  plans = [],
  onPricesChange,
  onCurrencyChange,
  onCollectionPolicyChange,
}) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const labels = admin.labels.studio;
  const prices = draft?.prices || [];
  const currency = draft?.currency || admin.currency;
  const currencyExponent = draft?.currency_exponent ?? admin.minorUnits ?? 0;

  // Component Functions
  const changeCurrency = (code) => {
    const entry = currencies.find((candidate) => candidate.name === code);
    if (!entry) return;

    onCurrencyChange({
      currency: entry.name,
      currency_exponent: entry.exponent,
      prices: prices.map((price) => ({ ...price, currency: entry.name, currency_exponent: entry.exponent })),
    });
  };

  const patchPrice = (index, patch) => {
    onPricesChange(prices.map((price, i) => (i === index ? { ...price, ...patch } : price)));
  };

  const setDefault = (index) => {
    onPricesChange(prices.map((price, i) => ({ ...price, is_default: i === index })));
  };

  const discountMismatch = (() => {
    const monthly = prices.find((price) => price.cycle === "monthly");
    const annual = prices.find((price) => price.cycle === "annual");

    if (!monthly || !annual) return null;
    if (!Number.isFinite(annual.discount_percent) || !Number.isFinite(annual.amount_minor_per_month)) return null;
    if (!Number.isFinite(monthly.amount_minor)) return null;

    const expected = monthly.amount_minor * (1 - annual.discount_percent / 100);

    if (Math.abs(expected - annual.amount_minor_per_month) <= 1) return null;

    return fillTemplate(labels.pricingDiscountMismatch, {
      percent: annual.discount_percent,
      stored: formatNumber(annual.amount_minor_per_month, { locale: admin.locale }),
      base: formatNumber(monthly.amount_minor, { locale: admin.locale }),
      expected: formatNumber(Math.round(expected), { locale: admin.locale }),
    });
  })();

  // Render
  return (
    <section className="h-100" style={{ overflowY: "auto" }}>
      <div className="px-3 pt-3" style={{ maxWidth: 860 }}>
        <SectionIntro
          Icon={PaymentsIcon}
          title={admin.labels.studioIntro.pricing.title}
          lead={admin.labels.studioIntro.pricing.lead}
          example={admin.labels.studioIntro.pricing.example}
        />
      </div>

      <div className="px-3 pb-4" style={{ maxWidth: 860 }}>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <SelectField
            size="small"
            label={labels.pricingCurrency}
            value={currency}
            onChange={(event) => changeCurrency(event.target.value)}
            sx={{ width: 240 }}
            InputProps={{ endAdornment: helpAdornment(admin.labels.help.currency) }}
          >
            {!currencies.some((entry) => entry.name === currency) && (
              <MenuItem value={currency} disabled>
                {fillTemplate(labels.pricingCurrencyUnsupported, { currency })}
              </MenuItem>
            )}
            {currencies.map((entry) => (
              <MenuItem key={entry.name} value={entry.name}>
                {entry.name} — {entry.title}
              </MenuItem>
            ))}
          </SelectField>
          <small className="text-muted" style={{ fontSize: 12 }}>
            {fillTemplate(labels.pricingSmallestUnit, { unit: 10 ** currencyExponent, currency })}
          </small>
        </div>

        {discountMismatch && (
          <div
            className="rounded px-3 py-2 mb-3"
            style={{ backgroundColor: tint("#ed6c02", "14"), color: "#b45309", fontSize: 12.5 }}
          >
            {discountMismatch}
          </div>
        )}

        {prices.map((price, index) => (
          <article key={index} className="rounded p-3 mb-3" style={{ border: "1px solid #e5e7eb", background: "#fff" }}>
            <div className="d-flex align-items-start justify-content-between gap-2">
              <div className="d-flex flex-wrap align-items-start gap-2" style={{ flex: 1 }}>
                <SelectField
                  size="small"
                  label={labels.pricingCycle}
                  value={price.cycle || "monthly"}
                  onChange={(event) => patchPrice(index, { cycle: event.target.value })}
                  sx={{ width: 130 }}
                >
                  {CYCLES.map((cycle) => (
                    <MenuItem key={cycle} value={cycle}>
                      {labels.pricingCycles[cycle]}
                    </MenuItem>
                  ))}
                </SelectField>

                <TextField
                  size="small"
                  type="number"
                  label={fillTemplate(labels.pricingChargedPerCycle, { currency })}
                  value={price.amount_minor ?? ""}
                  onChange={(event) =>
                    patchPrice(index, { amount_minor: event.target.value === "" ? null : Math.round(Number(event.target.value)) })
                  }
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.amountMinor) }}
                  sx={{ width: 190 }}
                />

                {price.cycle === "annual" && (
                  <>
                    <TextField
                      size="small"
                      type="number"
                      label={labels.pricingAdvertisedPerMonth}
                      value={price.amount_minor_per_month ?? ""}
                      onChange={(event) =>
                        patchPrice(index, {
                          amount_minor_per_month: event.target.value === "" ? null : Math.round(Number(event.target.value)),
                        })
                      }
                      InputProps={{ endAdornment: helpAdornment(admin.labels.help.perMonthFigure) }}
                      sx={{ width: 180 }}
                    />
                    <TextField
                      size="small"
                      type="number"
                      label={labels.pricingBadgePercent}
                      value={price.discount_percent ?? ""}
                      onChange={(event) =>
                        patchPrice(index, { discount_percent: event.target.value === "" ? null : Number(event.target.value) })
                      }
                      InputProps={{ endAdornment: helpAdornment(admin.labels.help.discountBadge) }}
                      sx={{ width: 110 }}
                    />
                  </>
                )}

                <TextField
                  size="small"
                  label={labels.priceSuffixLabel}
                  value={price.display_suffix?.[admin.locale] || ""}
                  onChange={(event) =>
                    patchPrice(index, { display_suffix: { ...(price.display_suffix || {}), [admin.locale]: event.target.value } })
                  }
                  placeholder={fillTemplate(
                    price.cycle === "annual" ? labels.priceSuffixPlaceholderAnnual : labels.priceSuffixPlaceholder,
                    { currency },
                  )}
                  InputProps={{ endAdornment: helpAdornment(admin.labels.help.priceSuffix) }}
                  sx={{ minWidth: 230, flex: "1 1 230px" }}
                />
              </div>

              <IconButton size="small" onClick={() => onPricesChange(prices.filter((_, i) => i !== index))}>
                <CloseIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </div>

            <FormControlLabel
              className="mt-1"
              control={<Checkbox size="small" checked={!!price.is_default} onChange={() => setDefault(index)} />}
              label={<span style={{ fontSize: 12.5 }}>{labels.pricingDefaultCycle}</span>}
            />
          </article>
        ))}

        {!prices.length && (
          <div className="alert alert-secondary border-0 text-center">
            {labels.pricingEmpty}
          </div>
        )}

        <Button
          variant="outlined"
          startIcon={<AddIcon sx={{ fontSize: 16 }} />}
          onClick={() =>
            onPricesChange([
              ...prices,
              {
                cycle: prices.some((price) => price.cycle === "monthly") ? "annual" : "monthly",
                amount_minor: 0,
                currency,
                currency_exponent: currencyExponent,
                display_suffix: { [admin.locale]: "" },
                is_default: !prices.length,
              },
            ])
          }
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderColor: THEME_COLORS.brandPrimary,
            color: THEME_COLORS.brandPrimary,
          }}
        >
          {labels.pricingAddCycle}
        </Button>

        <article className="rounded p-3 mt-4" style={{ border: "1px solid #e5e7eb", background: "#fff" }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {labels.pricingCollectionTitle}
          </Typography>
          <p className="text-muted mb-3" style={{ fontSize: 12.5 }}>
            {labels.pricingCollectionLead}
          </p>
          <CollectionPolicyFields
            value={draft?.collection_policy || null}
            fallback={productPolicy}
            catalogs={productCatalogs}
            plans={plans}
            onChange={onCollectionPolicyChange}
          />
        </article>
      </div>
    </section>
  );
}

export default PricingTab;
