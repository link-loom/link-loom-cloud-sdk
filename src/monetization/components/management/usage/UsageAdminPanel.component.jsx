import React, { useState } from "react";
import { Button, Chip, CircularProgress, LinearProgress, MenuItem, TextField, Typography } from "@mui/material";
import { Search as SearchIcon, Speed as SpeedIcon } from "@mui/icons-material";
import { openSnackbar } from "@link-loom/react-sdk";
import SectionIntro from "../shared/SectionIntro.component";
import HelpHint, { helpAdornment, helpHeader } from "../shared/HelpHint.component";
import { fetchMultipleEntities } from "../../../../services/utils/entityServiceAdapter";
import { formatNumber as formatLocaleNumber, formatDate as formatCalendarDate } from "../../../format/value-formatter";
import SelectField from "../shared/SelectField.component";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../admin/MonetizationAdminContext";
import { tint } from "../../../admin/monetization-admin.theme";


/**
 * Subject-first usage: type who you are asking about and see everything they have consumed against
 * what their plan allows. The tester underneath asks the engine the exact question a program would —
 * and shows the exact answer, because that is the fastest way to debug an integration.
 */
function UsageAdminPanel({ productId = "" }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const copy = admin.labels.catalog.usageAdmin;
  const formatNumber = (value) => formatLocaleNumber(Number(value) || 0, { locale: admin.locale });
  const formatDate = (value) => formatCalendarDate(value, { locale: admin.locale }) || "—";

  // Models
  const [subjectIdentity, setSubjectIdentity] = useState("");
  const [subjectType, setSubjectType] = useState("organization");
  const [summary, setSummary] = useState(null);
  const [testerMetric, setTesterMetric] = useState("");
  const [testerAnswer, setTesterAnswer] = useState(null);

  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Component Functions
  const lookUp = async (event) => {
    event?.preventDefault?.();

    if (!subjectIdentity.trim()) {
      openSnackbar(copy.typeIdentity, "error");
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    setTesterAnswer(null);

    const [response] = await fetchMultipleEntities([
      {
        service: admin.services.usageCounter,
        payload: {
          queryselector: "summary",
          search: subjectIdentity.trim(),
          subject_type: subjectType,
          product: productId || "",
        },
      },
    ]);

    setIsLoading(false);
    setSummary(response?.result || null);

    const firstMetric = response?.result?.metrics?.[0]?.metric;
    if (firstMetric && !testerMetric) {
      setTesterMetric(firstMetric);
    }
  };

  const askEngine = async () => {
    if (!testerMetric.trim()) {
      openSnackbar(copy.pickMetric, "error");
      return;
    }

    setIsTesting(true);

    // The check command itself requires an API key; the console asks through its read-only twin,
    // which runs the same decision without counting anything.
    const [response] = await fetchMultipleEntities([
      {
        service: admin.services.usageCounter,
        payload: {
          queryselector: "decision",
          search: subjectIdentity.trim(),
          subject_type: subjectType,
          product: productId || summary?.metrics?.[0]?.product_id || "",
          metric: testerMetric.trim(),
        },
      },
    ]);

    setIsTesting(false);
    setTesterAnswer(response);
  };

  const metrics = summary?.metrics || [];

  // Render
  return (
    <section className="w-100">
      <SectionIntro
        Icon={SpeedIcon}
        title={admin.labels.intro.usage.title}
        lead={admin.labels.intro.usage.lead}
        example={admin.labels.intro.usage.example}
      />

      <form onSubmit={lookUp} className="d-flex flex-wrap align-items-start gap-2 mb-3">
        <div style={{ flex: "1 1 280px", minWidth: 240 }}>
          <TextField
            fullWidth
            size="small"
            label={copy.identity}
            value={subjectIdentity}
            onChange={(event) => setSubjectIdentity(event.target.value)}
            placeholder="veripass-…"
            inputProps={{ style: { fontFamily: "monospace", fontSize: 13 } }}
            InputProps={{ endAdornment: helpAdornment(admin.labels.help.subjectIdentity) }}
          />
        </div>
        <div style={{ flex: "0 1 170px", minWidth: 150 }}>
          <SelectField
            fullWidth
            size="small"
            label={copy.kind}
            value={subjectType}
            onChange={(event) => setSubjectType(event.target.value)}
          >
            <MenuItem value="organization">{copy.kindOrganization}</MenuItem>
            <MenuItem value="user">{copy.kindPerson}</MenuItem>
            <MenuItem value="other">{copy.kindSystem}</MenuItem>
          </SelectField>
        </div>
        <Button
          type="submit"
          variant="contained"
          disableElevation
          disabled={isLoading}
          startIcon={isLoading ? <CircularProgress size={14} /> : <SearchIcon sx={{ fontSize: 16 }} />}
          sx={{
            height: 40,
            textTransform: "none",
            fontWeight: 600,
            backgroundColor: "var(--ct-bg-topbar-dark)",
            "&:hover": { backgroundColor: "var(--ct-bg-topbar-dark)", opacity: 0.92 },
          }}
        >
          {copy.lookUp}
        </Button>
      </form>

      {!hasSearched ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          {copy.emptyLead} <strong>{copy.emptyEmphasis}</strong>{copy.emptyTail}
        </div>
      ) : !summary?.subscription_id ? (
        !isLoading && (
          <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
            {copy.noPlan}{productId ? copy.noPlanInProduct : ""}.
          </div>
        )
      ) : (
        <>
          <section className="d-flex align-items-center gap-2 flex-wrap mb-3">
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {summary.plan_name || summary.plan_slug}
            </Typography>
            <Chip
              label={summary.plan_version}
              size="small"
              variant="outlined"
              sx={{ height: 20, fontSize: 10, fontFamily: "monospace" }}
            />
            <Typography variant="caption" sx={{ color: "#6b7280" }}>
              {formatDate(summary.current_period_start)} – {formatDate(summary.current_period_end)}
            </Typography>
          </section>

          <section className="d-flex flex-wrap gap-4 mb-4">
            {metrics.map((metric) => {
              const hasBar = Number.isFinite(metric.limit) && metric.limit > 0;
              const pct = hasBar ? Math.min(100, Math.round((metric.used / metric.limit) * 100)) : null;

              return (
                <article
                  key={`${metric.product_id}-${metric.metric}`}
                  style={{ flex: "1 1 220px", minWidth: 200, maxWidth: 340 }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      fontSize: "0.62rem",
                      fontWeight: 600,
                      color: "#9ca3af",
                      display: "block",
                    }}
                    className="text-truncate"
                  >
                    {metric.metric}
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, mt: 0.25 }}>
                    {formatNumber(metric.used)}
                    <span style={{ fontWeight: 400, fontSize: "0.8rem", color: "#6b7280", marginLeft: 6 }}>
                      {metric.limit === null ? `· ${copy.unlimited}` : copy.ofLimit.replace("{limit}", formatNumber(metric.limit))}
                    </span>
                  </Typography>
                  {hasBar ? (
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: 6,
                        borderRadius: 3,
                        mt: 1,
                        backgroundColor: "#eef0f2",
                        "& .MuiLinearProgress-bar": {
                          borderRadius: 3,
                          backgroundColor: pct >= 90 ? "#c62828" : pct >= 80 ? "#ed6c02" : "#2e7d32",
                        },
                      }}
                    />
                  ) : (
                    <Typography variant="caption" sx={{ color: "#9ca3af", display: "block", mt: 1 }}>
                      {copy.noCeiling}
                    </Typography>
                  )}
                  {metric.rejected > 0 && (
                    <Typography variant="caption" sx={{ color: "#c62828", fontWeight: 600, display: "block", mt: 0.5 }}>
                      {formatNumber(metric.rejected)} {copy.refused}
                      <HelpHint help={admin.labels.help.rejectedCount} className="ms-1" />
                    </Typography>
                  )}
                </article>
              );
            })}
          </section>

          <section className="rounded p-3" style={{ backgroundColor: tint(THEME_COLORS.brandPrimary, "0A") }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
              {copy.askEngine}
              <HelpHint help={admin.labels.help.usageTester} className="ms-1" />
            </Typography>
            <div className="d-flex flex-wrap align-items-start gap-2">
              <div style={{ flex: "1 1 260px", minWidth: 220 }}>
                {metrics.length ? (
                  <SelectField
                    fullWidth
                    size="small"
                    label={copy.metric}
                    value={testerMetric}
                    onChange={(event) => setTesterMetric(event.target.value)}
                  >
                    {metrics.map((metric) => (
                      <MenuItem key={metric.metric} value={metric.metric}>
                        {metric.metric}
                      </MenuItem>
                    ))}
                  </SelectField>
                ) : (
                  <TextField
                    fullWidth
                    size="small"
                    label={copy.metric}
                    value={testerMetric}
                    onChange={(event) => setTesterMetric(event.target.value)}
                  />
                )}
              </div>
              <Button
                variant="outlined"
                disabled={isTesting}
                onClick={askEngine}
                startIcon={isTesting ? <CircularProgress size={14} /> : null}
                sx={{
                  height: 40,
                  textTransform: "none",
                  fontWeight: 600,
                  borderColor: THEME_COLORS.brandPrimary,
                  color: THEME_COLORS.brandPrimary,
                }}
              >
                {copy.wouldBeAllowed}
              </Button>
            </div>

            {testerAnswer && (
              <pre
                className="mt-2 mb-0 p-2 rounded"
                style={{ backgroundColor: "#111827", color: "#e5e7eb", fontSize: 12, maxHeight: 220, overflow: "auto" }}
              >
                {JSON.stringify(testerAnswer?.result ?? testerAnswer, null, 2)}
              </pre>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default withMonetizationAdmin(UsageAdminPanel);
