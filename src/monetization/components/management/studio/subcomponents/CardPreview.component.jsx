import React from "react";
import { Button, Chip, Divider, Typography } from "@mui/material";
import { ArrowForward as ArrowForwardIcon, Check as CheckIcon } from "@mui/icons-material";
import { formatAmountMinor } from "../../../../format/value-formatter";
import { useMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";


/**
 * The customer's card, drawn from the server's own rendering of this plan. Nothing here interprets
 * a value — every line arrives already worded, which is what makes this preview a promise.
 */
function CardPreview({ plan = null, isStale = false, emptyLabel = "" }) {
  const admin = useMonetizationAdmin();
  const labels = admin.labels.studio;
  const THEME_COLORS = admin.theme;
  const formatAmount = (price) => {
    if (!price) return "";
    if (price.display_amount) return price.display_amount;
    const amount = Number.isFinite(price.amount_minor_per_month) ? price.amount_minor_per_month : price.amount_minor;
    if (!Number.isFinite(amount)) return "";
    return formatAmountMinor(amount, price.currency_exponent, { locale: admin.locale });
  };

  if (!plan) {
    return (
      <div className="text-center py-4">
        <Typography variant="caption" sx={{ color: "#9ca3af" }}>
          {emptyLabel || labels.cardEmpty}
        </Typography>
      </div>
    );
  }

  const highlighted = plan.card_variant === "highlighted" || plan.is_highlighted;
  const suffix = plan.price?.display_suffix?.[admin.locale] || plan.price?.display_suffix?.en || "";

  return (
    <div style={{ position: "relative" }}>
      {isStale && (
        <Chip
          label={labels.cardSaveToRefresh}
          size="small"
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            zIndex: 2,
            height: 20,
            fontSize: 10,
            fontWeight: 600,
            backgroundColor: "#FEF3C7",
            color: "#92400E",
          }}
        />
      )}

      <article
        className="d-flex flex-column p-3 mx-auto"
        style={{
          maxWidth: 288,
          borderRadius: 16,
          background: "#fff",
          border: `1px solid ${highlighted ? THEME_COLORS.brandPrimary : "#e5e7eb"}`,
          boxShadow: highlighted ? "0 12px 32px rgba(0,0,0,0.08)" : "none",
          opacity: isStale ? 0.55 : 1,
          transition: "opacity 0.2s ease",
        }}
      >
        <div className="d-flex align-items-center gap-2 mb-1">
          <Typography
            variant="caption"
            sx={{ textTransform: "uppercase", letterSpacing: 1, fontWeight: 600, color: highlighted ? "#111827" : "#9ca3af" }}
          >
            {plan.name}
          </Typography>
          {highlighted && plan.highlight_label && (
            <Chip
              label={plan.highlight_label}
              size="small"
              sx={{ height: 18, fontSize: 10, bgcolor: THEME_COLORS.brandPrimary, color: "#fff" }}
            />
          )}
          {plan.is_draft_preview && <Chip label={labels.cardDraft} size="small" variant="outlined" sx={{ height: 18, fontSize: 10 }} />}
        </div>

        <Typography variant="h5" component="p" sx={{ fontWeight: 700, color: "#111827", m: 0 }}>
          {formatAmount(plan.price)}
          {suffix && <span style={{ fontWeight: 400, fontSize: "0.72rem", color: "#6b7280", marginLeft: 6 }}>{suffix}</span>}
        </Typography>

        {plan.tagline && (
          <Typography variant="body2" sx={{ color: "#6b7280", fontSize: "0.78rem", mb: 1 }}>
            {plan.tagline}
          </Typography>
        )}

        <Button
          fullWidth
          size="small"
          variant={highlighted ? "contained" : "outlined"}
          disableElevation
          endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
          sx={{
            borderRadius: "24px",
            textTransform: "none",
            fontWeight: 600,
            fontSize: "0.78rem",
            mb: 1.5,
            pointerEvents: "none",
            ...(highlighted
              ? { bgcolor: THEME_COLORS.brandPrimary }
              : { borderColor: THEME_COLORS.brandPrimary, color: THEME_COLORS.brandPrimary }),
          }}
        >
          {plan.cta?.label || labels.cardDefaultCta}
        </Button>

        <Divider sx={{ mb: 1 }} />

        <div>
          {(plan.features || []).map((line) => (
            <div className="d-flex align-items-start gap-2 mb-1" key={line.slug}>
              <CheckIcon sx={{ fontSize: 13, mt: "3px", flexShrink: 0, color: line.is_included ? "#2e7d32" : "#d1d5db" }} />
              <div style={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: "0.75rem",
                    lineHeight: 1.35,
                    color: line.is_included ? "#111827" : "#9ca3af",
                    textDecoration: line.is_included ? "none" : "line-through",
                  }}
                >
                  {line.display_text}
                </Typography>
                {line.note && (
                  <Typography variant="caption" sx={{ fontSize: "0.68rem", color: "#9ca3af", display: "block" }}>
                    {line.note}
                  </Typography>
                )}
              </div>
            </div>
          ))}
          {!(plan.features || []).length && (
            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
              {labels.cardNoFeatures}
            </Typography>
          )}
        </div>

        {plan.footer_block?.items?.length > 0 && (
          <div className="mt-2 pt-2" style={{ borderTop: "1px solid #e5e7eb" }}>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.76rem", color: "#111827" }}>
              {plan.footer_block.title}
            </Typography>
            <Typography variant="caption" sx={{ fontSize: "0.68rem", color: "#9ca3af" }}>
              {plan.footer_block.items.join(", ")}
            </Typography>
          </div>
        )}
      </article>
    </div>
  );
}

export default CardPreview;
