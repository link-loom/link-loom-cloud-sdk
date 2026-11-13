import React, { useMemo } from "react";
import { Chip, Typography } from "@mui/material";

import { Tune as TuneIcon } from "@mui/icons-material";

import FeatureRow from "./FeatureRow.component";
import CardPreview from "./CardPreview.component";
import SectionIntro from "../../shared/SectionIntro.component";
import { useMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { fillTemplate } from "../../../../format/value-formatter";
import { tint } from "../../../../admin/monetization-admin.theme";

/**
 * The composer: every feature of the product on the left, this plan's answer for each in the
 * middle, and on the right the card exactly as the server renders it.
 *
 * Internal splits use xl breakpoints on purpose — Bootstrap measures the viewport, not this
 * column, and inside the admin's content area an lg split collapses far too early. Below xl the
 * rails give way and the preview lives in its own tab.
 */
function ComposerTab({ plan, draft, features, resolved, preview, isDirty, validation, onFeatureChange }) {
  const admin = useMonetizationAdmin();
  const labels = admin.labels.studio;
  const noFeaturesParts = labels.composerNoFeatures.split("{catalog}");
  // Configs
  const ownBySlug = useMemo(() => {
    const map = new Map();
    for (const value of draft?.features || []) {
      if (value?.feature_slug) map.set(value.feature_slug, value);
    }
    return map;
  }, [draft?.features]);

  // Two products can name a metric identically, so inherited rows are split by owning product:
  // same-product rows land on the catalog's own rows, every other product's row stays its own line.
  const ownProductId = plan?.product_id || draft?.product_id || "";

  const inheritedBySlug = useMemo(() => {
    const map = new Map();
    for (const value of resolved?.features || []) {
      if (!value?.feature_slug || value.source !== "inherited") continue;
      if (value.source_product_id && ownProductId && value.source_product_id !== ownProductId) continue;
      map.set(value.feature_slug, value);
    }
    return map;
  }, [resolved?.features, ownProductId]);

  const foreignInherited = useMemo(() => {
    return (resolved?.features || []).filter(
      (value) =>
        value?.feature_slug &&
        value.source === "inherited" &&
        value.source_product_id &&
        ownProductId &&
        value.source_product_id !== ownProductId
    );
  }, [resolved?.features, ownProductId]);

  const groups = useMemo(() => {
    const byGroup = new Map();

    for (const feature of features || []) {
      const key = feature.category?.name || "other";
      if (!byGroup.has(key)) {
        byGroup.set(key, { title: feature.category?.title || labels.composerGroupOther, color: feature.category?.color || "#607d8b", rows: [] });
      }
      byGroup.get(key).rows.push(feature);
    }

    // Rows granted by other products' plans — read-only here, adjusted in the Inherits tab.
    for (const inherited of foreignInherited) {
      const key = "inherited";
      if (!byGroup.has(key)) {
        byGroup.set(key, { title: labels.composerGroupInherited, color: "#7C3AED", rows: [] });
      }
      byGroup.get(key).rows.push({
        slug: `${inherited.source_product_id}::${inherited.feature_slug}`,
        name: inherited.feature_slug,
        value_type: { name: inherited.value_type || "quota", title: inherited.value_type || labels.composerValueFallback },
        display_template: "",
        unit: inherited.unit || "",
        foreign_value: inherited,
      });
    }

    return Array.from(byGroup.values());
  }, [features, foreignInherited, labels]);

  const counters = useMemo(() => {
    let on = 0;
    let crossed = 0;
    for (const value of draft?.features || []) {
      if (value.mode === "excluded") crossed += 1;
      else on += 1;
    }
    return { on, crossed, inherited: inheritedBySlug.size + foreignInherited.length };
  }, [draft?.features, inheritedBySlug, foreignInherited]);

  // Render
  return (
    <section className="row g-0 mx-0 h-100">
      {/* Left rail — identity + summary */}
      <aside className="col-xl-2 d-none d-xl-block" style={{ borderRight: "1px solid #e5e7eb", background: "#f9fafb" }}>
        <div className="p-3">
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: 13, wordBreak: "break-word" }}>
            {plan?.name}
          </Typography>
          <Typography variant="caption" sx={{ fontFamily: "monospace", color: "#9ca3af", display: "block" }}>
            {plan?.slug}
          </Typography>
          {draft && (
            <Chip
              label={`${draft.version} · ${labels.composerDraftSuffix}`}
              size="small"
              variant="outlined"
              sx={{ height: 20, fontSize: 10, fontFamily: "monospace", mt: 1 }}
            />
          )}

          <div className="mt-3 pt-3" style={{ borderTop: "1px solid #e5e7eb" }}>
            <Typography
              variant="caption"
              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", fontSize: 10, fontWeight: 600, color: "#9ca3af" }}
            >
              {labels.composerOnCard}
            </Typography>
            <div className="d-flex justify-content-between mt-1" style={{ fontSize: 12 }}>
              <span className="text-muted">{labels.composerGranted}</span>
              <span className="fw-semibold">{counters.on}</span>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: 12 }}>
              <span className="text-muted">{labels.composerCrossedOut}</span>
              <span className="fw-semibold">{counters.crossed}</span>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: 12 }}>
              <span className="text-muted">{labels.composerInherited}</span>
              <span className="fw-semibold">{counters.inherited}</span>
            </div>
          </div>

          {(resolved?.covered_product_ids || []).length > 1 && (
            <div className="mt-3 pt-3" style={{ borderTop: "1px solid #e5e7eb" }}>
              <Typography
                variant="caption"
                sx={{ textTransform: "uppercase", letterSpacing: "0.06em", fontSize: 10, fontWeight: 600, color: "#9ca3af" }}
              >
                {labels.composerGrantsAcross}
              </Typography>
              <Typography variant="caption" sx={{ display: "block", fontSize: 11.5, color: "#6b7280" }}>
                {fillTemplate(labels.composerProductsCount, { count: resolved.covered_product_ids.length })}
              </Typography>
            </div>
          )}
        </div>
      </aside>

      {/* Canvas — the rows */}
      <section className="col-12 col-xl-7 h-100" style={{ overflowY: "auto" }}>
        <div className="px-3 pt-3">
          <SectionIntro
            Icon={TuneIcon}
            title={admin.labels.studioIntro.composer.title}
            lead={admin.labels.studioIntro.composer.lead}
            example={admin.labels.studioIntro.composer.example}
          />
        </div>

        <div className="px-3 pb-4">
          {groups.map((group) => (
            <div key={group.title} className="mb-2">
              <div
                className="px-2 py-1 rounded"
                style={{ backgroundColor: tint(group.color, "0F"), position: "sticky", top: 0, zIndex: 1 }}
              >
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, fontSize: 11, color: group.color, textTransform: "uppercase", letterSpacing: "0.05em" }}
                >
                  {group.title}
                </Typography>
              </div>
              {group.rows.map((feature) => (
                <FeatureRow
                  key={feature.slug}
                  feature={feature}
                  value={feature.foreign_value ? null : ownBySlug.get(feature.slug) || null}
                  inherited={feature.foreign_value || inheritedBySlug.get(feature.slug) || null}
                  readOnly={Boolean(feature.foreign_value)}
                  currency={draft?.currency || ""}
                  onChange={(next) => onFeatureChange(feature.slug, next)}
                />
              ))}
            </div>
          ))}

          {!groups.length && (
            <div className="alert alert-secondary text-center border-0 mt-2">
              {noFeaturesParts[0]}
              <strong>{labels.composerFeatureCatalog}</strong>
              {noFeaturesParts[1]}
            </div>
          )}
        </div>
      </section>

      {/* Inspector — the card + what would block publishing */}
      <aside
        className="col-xl-3 d-none d-xl-block h-100"
        style={{ borderLeft: "1px solid #e5e7eb", background: "#f9fafb", overflowY: "auto" }}
      >
        <div className="p-3">
          <Typography
            variant="caption"
            sx={{
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              fontSize: 10,
              fontWeight: 600,
              color: "#9ca3af",
              display: "block",
              mb: 1,
            }}
          >
            {labels.composerCustomerSees}
          </Typography>
          <CardPreview plan={preview} isStale={isDirty} emptyLabel={labels.previewEmpty} />

          {!!validation.length && (
            <div className="mt-3">
              <Typography
                variant="caption"
                sx={{
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  fontSize: 10,
                  fontWeight: 600,
                  color: "#9ca3af",
                  display: "block",
                  mb: 0.5,
                }}
              >
                {labels.composerBeforePublishing}
              </Typography>
              {validation.map((item) => (
                <div
                  key={item.message}
                  className="px-2 py-1 rounded mb-1"
                  style={{
                    fontSize: 11.5,
                    backgroundColor: item.severity === "error" ? tint("#c62828", "12") : tint("#ed6c02", "12"),
                    color: item.severity === "error" ? "#c62828" : "#b45309",
                  }}
                >
                  {item.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </section>
  );
}

export default ComposerTab;
