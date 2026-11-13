import React, { useEffect, useState } from "react";
import { Button, Chip, IconButton, MenuItem, TextField, Typography } from "@mui/material";
import { AccountTree as AccountTreeIcon, Add as AddIcon, Close as CloseIcon } from "@mui/icons-material";
import SectionIntro from "../../shared/SectionIntro.component";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchMultipleEntities } from "../../../../../services/utils/entityServiceAdapter";
import SelectField from "../../shared/SelectField.component";
import { useMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";


const OPERATIONS = ["multiply", "set", "add", "unlimited", "exclude", "remove"];

/**
 * What this plan inherits. Each include names a source — one plan, or every plan carrying a tag —
 * and adjusts what it contributes. The plan's own answers always win over anything here.
 */
function CompositionTab({ plan, draft, onCompositionChange }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const labels = admin.labels.studio;
  // Models
  const [products, setProducts] = useState([]);
  const [plansByProduct, setPlansByProduct] = useState(new Map());

  const composition = draft?.composition || { includes: [] };
  const includes = composition.includes || [];

  // Lifecycle — sources can come from any product, so the pickers need the whole registry.
  useEffect(() => {
    (async () => {
      const [productsResponse, plansResponse] = await fetchMultipleEntities([
        { service: admin.services.product, payload: { queryselector: "all", pageSize: 100 } },
        { service: admin.services.plan, payload: { queryselector: "all", pageSize: 200 } },
      ]);

      setProducts(productsResponse?.result?.items || []);

      const grouped = new Map();
      for (const entry of plansResponse?.result?.items || []) {
        if (!grouped.has(entry.product_id)) grouped.set(entry.product_id, []);
        grouped.get(entry.product_id).push(entry);
      }
      setPlansByProduct(grouped);
    })();
  }, []);

  // Component Functions
  const setIncludes = (next) => {
    onCompositionChange({ ...composition, includes: next });
  };

  const patchInclude = (index, patch) => {
    setIncludes(includes.map((include, i) => (i === index ? { ...include, ...patch } : include)));
  };

  const patchOverride = (includeIndex, overrideIndex, patch) => {
    const include = includes[includeIndex];
    const overrides = (include.overrides || []).map((override, i) =>
      i === overrideIndex ? { ...override, ...patch } : override
    );
    patchInclude(includeIndex, { overrides });
  };

  const allPlans = Array.from(plansByProduct.values()).flat();
  const planById = new Map(allPlans.map((entry) => [entry.id, entry]));

  // Render
  return (
    <section className="h-100" style={{ overflowY: "auto" }}>
      <div className="px-3 pt-3" style={{ maxWidth: 860 }}>
        <SectionIntro
          Icon={AccountTreeIcon}
          title={admin.labels.studioIntro.composition.title}
          lead={admin.labels.studioIntro.composition.lead}
          example={admin.labels.studioIntro.composition.example}
        />
      </div>

      <div className="px-3 pb-4" style={{ maxWidth: 860 }}>
        {includes.map((include, index) => {
          const sourceType = include.source?.type || "plan";
          const sourcePlan = planById.get(include.source?.plan_id);
          const sourceProductId = sourcePlan?.product_id || include.__product_id || "";

          return (
            <article key={index} className="rounded p-3 mb-3" style={{ border: "1px solid #e5e7eb", background: "#fff" }}>
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div className="d-flex flex-wrap align-items-start gap-2" style={{ minWidth: 0, flex: 1 }}>
                  <SelectField
                    size="small"
                    label={labels.compositionInheritFrom}
                    value={sourceType}
                    onChange={(event) =>
                      patchInclude(index, {
                        source: event.target.value === "tag" ? { type: "tag", tag: "" } : { type: "plan", plan_id: "" },
                      })
                    }
                    sx={{ width: 150 }}
                  >
                    <MenuItem value="plan">{labels.compositionOnePlan}</MenuItem>
                    <MenuItem value="tag">{labels.compositionEveryPlanTagged}</MenuItem>
                  </SelectField>

                  {sourceType === "plan" ? (
                    <>
                      <SelectField
                        size="small"
                        label={labels.compositionProduct}
                        value={sourceProductId}
                        onChange={(event) =>
                          patchInclude(index, { __product_id: event.target.value, source: { type: "plan", plan_id: "" } })
                        }
                        sx={{ minWidth: 170 }}
                      >
                        {products.map((product) => (
                          <MenuItem key={product.id} value={product.id}>
                            {product.name}
                          </MenuItem>
                        ))}
                      </SelectField>
                      <SelectField
                        size="small"
                        label={labels.compositionPlan}
                        value={include.source?.plan_id || ""}
                        onChange={(event) => patchInclude(index, { source: { type: "plan", plan_id: event.target.value } })}
                        sx={{ minWidth: 160 }}
                        InputProps={{ endAdornment: helpAdornment(admin.labels.help.includePlan) }}
                      >
                        {(plansByProduct.get(sourceProductId) || [])
                          .filter((entry) => entry.id !== plan?.id)
                          .map((entry) => (
                            <MenuItem key={entry.id} value={entry.id}>
                              {entry.name}
                            </MenuItem>
                          ))}
                      </SelectField>
                    </>
                  ) : (
                    <TextField
                      size="small"
                      label={labels.compositionTag}
                      value={include.source?.tag || ""}
                      onChange={(event) => patchInclude(index, { source: { type: "tag", tag: event.target.value } })}
                      placeholder="ecosystem-premium"
                      inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
                      InputProps={{ endAdornment: helpAdornment(admin.labels.help.includeTag) }}
                      sx={{ minWidth: 220 }}
                    />
                  )}

                  <TextField
                    size="small"
                    type="number"
                    label={labels.compositionWinsTies}
                    value={include.precedence ?? 0}
                    onChange={(event) => patchInclude(index, { precedence: Number(event.target.value) || 0 })}
                    InputProps={{ endAdornment: helpAdornment(admin.labels.help.precedence) }}
                    sx={{ width: 110 }}
                  />
                </div>

                <IconButton size="small" onClick={() => setIncludes(includes.filter((_, i) => i !== index))}>
                  <CloseIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </div>

              {/* Overrides */}
              <div className="mt-2 ps-2" style={{ borderLeft: `2px solid ${tint(THEME_COLORS.brandPrimary, "33")}` }}>
                <Typography variant="caption" sx={{ fontWeight: 600, fontSize: 11, color: "#6b7280" }}>
                  {labels.compositionAdjustments}
                  <HelpHint help={admin.labels.help.overrides} className="ms-1" />
                </Typography>

                {(include.overrides || []).map((override, overrideIndex) => (
                  <div key={overrideIndex} className="d-flex flex-wrap align-items-center gap-2 mt-1">
                    <TextField
                      size="small"
                      label={labels.compositionFeature}
                      value={override.feature_slug || ""}
                      onChange={(event) => patchOverride(index, overrideIndex, { feature_slug: event.target.value })}
                      placeholder="workflow.runs.monthly"
                      inputProps={{ style: { fontFamily: "monospace", fontSize: 12 } }}
                      sx={{ minWidth: 210, flex: "1 1 210px" }}
                    />
                    <SelectField
                      size="small"
                      label={labels.compositionDo}
                      value={override.operation || "multiply"}
                      onChange={(event) => patchOverride(index, overrideIndex, { operation: event.target.value })}
                      sx={{ width: 160 }}
                    >
                      {OPERATIONS.map((operation) => (
                        <MenuItem key={operation} value={operation}>
                          {labels.compositionOperations[operation]}
                        </MenuItem>
                      ))}
                    </SelectField>
                    {override.operation === "multiply" && (
                      <TextField
                        size="small"
                        type="number"
                        label={labels.compositionFactor}
                        value={override.factor ?? 2}
                        onChange={(event) => patchOverride(index, overrideIndex, { factor: Number(event.target.value) || 1 })}
                        sx={{ width: 90 }}
                      />
                    )}
                    {override.operation === "add" && (
                      <TextField
                        size="small"
                        type="number"
                        label={labels.compositionAmount}
                        value={override.delta ?? 0}
                        onChange={(event) => patchOverride(index, overrideIndex, { delta: Number(event.target.value) || 0 })}
                        sx={{ width: 100 }}
                      />
                    )}
                    {override.operation === "set" && (
                      <TextField
                        size="small"
                        type="number"
                        label={labels.compositionValue}
                        value={override.number_value ?? ""}
                        onChange={(event) =>
                          patchOverride(index, overrideIndex, {
                            number_value: event.target.value === "" ? null : Number(event.target.value),
                          })
                        }
                        sx={{ width: 110 }}
                      />
                    )}
                    <IconButton
                      size="small"
                      onClick={() =>
                        patchInclude(index, { overrides: (include.overrides || []).filter((_, i) => i !== overrideIndex) })
                      }
                    >
                      <CloseIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </div>
                ))}

                <Chip
                  label={labels.compositionAddAdjustment}
                  size="small"
                  icon={<AddIcon sx={{ fontSize: 14 }} />}
                  onClick={() =>
                    patchInclude(index, {
                      overrides: [...(include.overrides || []), { feature_slug: "", operation: "multiply", factor: 2 }],
                    })
                  }
                  sx={{ height: 24, fontSize: 11, cursor: "pointer", mt: 1 }}
                  variant="outlined"
                />
              </div>
            </article>
          );
        })}

        {!includes.length && (
          <div className="alert alert-secondary border-0 text-center">
            {labels.compositionEmpty}
          </div>
        )}

        <Button
          variant="outlined"
          startIcon={<AddIcon sx={{ fontSize: 16 }} />}
          onClick={() =>
            setIncludes([
              ...includes,
              { source: { type: "plan", plan_id: "" }, precedence: (includes.length + 1) * 10, overrides: [] },
            ])
          }
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderColor: THEME_COLORS.brandPrimary,
            color: THEME_COLORS.brandPrimary,
          }}
        >
          {labels.compositionAddInclude}
        </Button>
      </div>
    </section>
  );
}

export default CompositionTab;
