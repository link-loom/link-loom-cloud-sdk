import React, { useEffect, useState } from "react";
import { Button, Chip, Divider, LinearProgress, Typography } from "@mui/material";
import { openSnackbar } from "@link-loom/react-sdk";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchMultipleEntities } from "../../../../../services/utils/entityServiceAdapter";
import { formatDate as formatCalendarDate, formatMoney, formatNumber as formatLocaleNumber } from "../../../../format/value-formatter";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";


const SETTLEABLE_STATUSES = ["open", "uncollectible"];
const VOIDABLE_STATUSES = ["draft", "open"];

/**
 * One subscription in full: the rules the customer was given the day they joined, what they have
 * used against them, and the invoices they have received. Everything here reads the copy written
 * at subscription time — which is exactly the point of showing it.
 */
function SubscriptionPreview({ entity = null, planName = "" }) {
  const admin = useMonetizationAdmin();
  const copy = admin.labels.catalog.subscriptionPreview;
  const statusTitle = (entry, fallback = "") => admin.labels.studio.catalogTitles?.statuses?.[entry?.name || fallback] || entry?.title || fallback;
  const THEME_COLORS = admin.theme;
  const formatDate = (value) => formatCalendarDate(value, { locale: admin.locale }) || "—";
  const formatNumber = (value) => formatLocaleNumber(value, { locale: admin.locale });

  const formatAmount = (amountMinor, exponent = 0, currency = "") => {
    if (!Number.isFinite(Number(amountMinor))) return "—";
    return formatMoney(amountMinor, currency, exponent, { locale: admin.locale, baseCurrency: admin.currency });
  };

  const describeRule = (rule) => {
    if (rule.mode === "unlimited") return copy.unlimited;
    if (rule.mode === "excluded") return copy.notIncluded;
    if (rule.mode === "addon") return copy.purchasable;
    if (rule.mode === "contract") return copy.byContract;
    if (rule.value_type === "boolean") return rule.boolean_value ? copy.included : copy.notIncluded;
    if (rule.value_type === "enum") return rule.string_value || "—";
    if (Number.isFinite(rule.number_value)) {
      return `${formatNumber(rule.number_value)}${rule.unit ? ` ${rule.unit}` : ""}`;
    }
    return rule.mode;
  };

  // Models
  const [usage, setUsage] = useState(null);
  const [invoices, setInvoices] = useState([]);
  // Settling an invoice can reactivate the subscription, so its status is read again with the invoices.
  const [status, setStatus] = useState(entity?.status || null);

  // UI states
  const [busyInvoiceId, setBusyInvoiceId] = useState("");

  // Component Functions
  const loadDetails = async () => {
    const [usageResponse, invoicesResponse, subscriptionResponse] = await fetchMultipleEntities([
      {
        service: admin.services.usageCounter,
        payload: {
          queryselector: "summary",
          search: entity.subject_identity,
          subject_type: entity.subject_type,
          product: entity.product_id,
        },
      },
      {
        service: admin.services.invoice,
        payload: { queryselector: "subscription-id", search: entity.id, pageSize: 50 },
      },
      {
        service: admin.services.subscription,
        payload: { queryselector: "id", search: entity.id },
      },
    ]);

    setUsage(usageResponse?.result || null);
    setInvoices(invoicesResponse?.result?.items || []);
    setStatus(subscriptionResponse?.result?.items?.[0]?.status || entity.status || null);
  };

  const runInvoiceCommand = async (invoice, command, successMessage) => {
    setBusyInvoiceId(invoice.id);
    const response = await command();
    setBusyInvoiceId("");

    if (!response?.success) {
      openSnackbar(response?.message || copy.couldNotUpdate, "error");
      return;
    }

    openSnackbar(successMessage, "success");
    await loadDetails();
  };

  const onMarkPaid = (invoice) => {
    const reference = window.prompt(
      copy.markPaidPrompt
        .replace("{amount}", formatAmount(invoice.amount_due_minor, invoice.currency_exponent, invoice.currency))
        .replace("{number}", invoice.number)
    );
    if (reference === null) return;

    runInvoiceCommand(
      invoice,
      () =>
        admin.services.invoice.markPaid({
          id: invoice.id,
          amount_minor: invoice.amount_due_minor,
          currency: invoice.currency,
          payment_reference: reference.trim(),
        }),
      copy.markedPaid.replace("{number}", invoice.number)
    );
  };

  const onVoid = (invoice) => {
    const reason = window.prompt(copy.voidPrompt.replace("{number}", invoice.number || copy.thisDraft));
    if (reason === null) return;

    runInvoiceCommand(
      invoice,
      () => admin.services.invoice.void({ id: invoice.id, reason: reason.trim() }),
      copy.voided.replace("{number}", invoice.number || copy.draft)
    );
  };

  const onChargeAgain = (invoice) => {
    runInvoiceCommand(
      invoice,
      () => admin.services.paymentAttempt.retry({ invoice_id: invoice.id }),
      copy.chargeRequested.replace("{number}", invoice.number)
    );
  };

  // Lifecycle
  useEffect(() => {
    if (!entity?.subject_identity) return;

    loadDetails();
  }, [entity?.id]);

  if (!entity) return null;

  const rules = Object.values(entity.entitlements_snapshot || {});
  const usageByMetric = new Map((usage?.metrics || []).map((metric) => [metric.metric, metric]));
  const statusColor = status?.color || "#2e7d32";

  // Render
  return (
    <div style={{ width: "min(760px, 94vw)", margin: "0 auto" }}>
      <section className="card mb-0">
        <section className="p-4" style={{ borderLeft: `5px solid ${THEME_COLORS.brandPrimary}` }}>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Typography variant="h6" component="h2" sx={{ fontSize: 18, fontWeight: 600, m: 0 }}>
              {entity.subject_label || admin.labels.catalog.subscriptionList.unnamedCustomer}
            </Typography>
            <Chip
              label={statusTitle(status) || copy.active}
              size="small"
              sx={{ height: 22, fontSize: 11, fontWeight: 600, backgroundColor: tint(statusColor, "1A"), color: statusColor }}
            />
          </div>
        </section>

        <section className="px-4 py-3" style={{ backgroundColor: "#f5f7f9" }}>
          <div className="row mx-0 g-2">
            <div className="col-6 col-xl-3 px-1">
              <small className="text-muted d-block" style={{ fontSize: 11 }}>
                {copy.plan}
              </small>
              <span className="fw-semibold" style={{ fontSize: 13 }}>
                {planName || entity.plan_name_snapshot || entity.plan_slug_snapshot}
              </span>
            </div>
            <div className="col-6 col-xl-3 px-1">
              <small className="text-muted d-block" style={{ fontSize: 11 }}>
                {copy.rulesFromVersion}
              </small>
              <span className="fw-semibold" style={{ fontSize: 13, fontFamily: "monospace" }}>
                {entity.plan_version_snapshot || "—"}
              </span>
            </div>
            <div className="col-6 col-xl-3 px-1">
              <small className="text-muted d-block" style={{ fontSize: 11 }}>
                {copy.priceAgreed}
              </small>
              <span className="fw-semibold" style={{ fontSize: 13 }}>
                {formatAmount(entity.price_snapshot?.amount_minor, entity.currency_exponent_snapshot, entity.currency_snapshot)}
              </span>
            </div>
            <div className="col-6 col-xl-3 px-1">
              <small className="text-muted d-block" style={{ fontSize: 11 }}>
                {copy.currentPeriod}
              </small>
              <span className="fw-semibold" style={{ fontSize: 13 }}>
                {formatDate(entity.current_period_start)} – {formatDate(entity.current_period_end)}
              </span>
            </div>
          </div>
        </section>

        <section className="p-4" style={{ maxHeight: 420, overflowY: "auto" }}>
          <Typography
            variant="caption"
            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600, color: "#9ca3af" }}
          >
            {copy.rulesGiven}
            <HelpHint help={admin.labels.help.rulesTheyKeep} className="ms-1" />
          </Typography>

          <div className="mt-2">
            {rules.length ? (
              rules.map((rule) => {
                const metric = usageByMetric.get(rule.metric);
                const hasBar = metric && Number.isFinite(metric.limit) && metric.limit > 0;
                const pct = hasBar ? Math.min(100, Math.round((metric.used / metric.limit) * 100)) : null;

                return (
                  <div key={`${rule.product_id}-${rule.metric}`} className="py-2" style={{ borderBottom: "1px solid #f3f4f6" }}>
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <span style={{ fontSize: 13, minWidth: 0 }} className="text-truncate">
                        <span style={{ fontFamily: "monospace", fontSize: 12 }}>{rule.metric}</span>
                      </span>
                      <span className="fw-semibold flex-shrink-0" style={{ fontSize: 13 }}>
                        {describeRule(rule)}
                      </span>
                    </div>
                    {hasBar && (
                      <div className="d-flex align-items-center gap-2 mt-1">
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            flexGrow: 1,
                            height: 5,
                            borderRadius: 3,
                            backgroundColor: "#eef0f2",
                            "& .MuiLinearProgress-bar": {
                              borderRadius: 3,
                              backgroundColor: pct >= 90 ? "#c62828" : pct >= 80 ? "#ed6c02" : "#2e7d32",
                            },
                          }}
                        />
                        <small className="text-muted flex-shrink-0" style={{ fontSize: 11 }}>
                          {formatNumber(metric.used)} {copy.used}
                        </small>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                {copy.grantsNothing}
              </Typography>
            )}
          </div>

          {!!invoices.length && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography
                variant="caption"
                sx={{ textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600, color: "#9ca3af" }}
              >
                {copy.invoices}
                <HelpHint help={admin.labels.help.invoices} className="ms-1" />
              </Typography>
              <div className="mt-1">
                {invoices.map((invoice) => {
                  const statusName = invoice.status?.name;
                  const invoiceColor = invoice.status?.color || THEME_COLORS.textSecondary;
                  const isBusy = busyInvoiceId === invoice.id;

                  return (
                    <div key={invoice.id} className="py-2" style={{ borderBottom: "1px solid #f3f4f6" }}>
                      <div className="d-flex justify-content-between align-items-center gap-2" style={{ fontSize: 12.5 }}>
                        <span className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                          <span className="fw-semibold font-monospace">{invoice.number || copy.draft}</span>
                          <Chip
                            label={statusTitle(invoice.status, statusName)}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: 10,
                              fontWeight: 600,
                              backgroundColor: tint(invoiceColor, "1A"),
                              color: invoiceColor,
                            }}
                          />
                          <span className="text-muted text-truncate">
                            {formatDate(invoice.period_start)} – {formatDate(invoice.period_end)}
                          </span>
                        </span>
                        <span className="fw-semibold flex-shrink-0">
                          {formatAmount(invoice.total_minor, invoice.currency_exponent, invoice.currency)}
                        </span>
                      </div>
                      {(invoice.payment?.attempt_count > 0 ||
                        SETTLEABLE_STATUSES.includes(statusName) ||
                        VOIDABLE_STATUSES.includes(statusName)) && (
                        <div className="d-flex justify-content-between align-items-center gap-2 mt-1 flex-wrap">
                          <small className="text-muted" style={{ fontSize: 11.5 }}>
                            {invoice.payment?.attempt_count
                              ? `${copy.attemptLine.replace("{count}", invoice.payment.attempt_count).replace("{max}", invoice.payment.max_attempts)} · ${
                                  invoice.payment.last_attempt_status || copy.scheduled
                                }${invoice.payment.next_attempt_at ? ` · ${copy.next} ${formatDate(invoice.payment.next_attempt_at)}` : ""}`
                              : ""}
                          </small>
                          <span className="d-flex gap-1">
                            {SETTLEABLE_STATUSES.includes(statusName) && (
                              <>
                                <Button
                                  size="small"
                                  disabled={isBusy}
                                  onClick={() => onChargeAgain(invoice)}
                                  sx={{ textTransform: "none", fontSize: 12, minWidth: 0 }}
                                >
                                  {copy.chargeAgain}
                                </Button>
                                <Button
                                  size="small"
                                  disabled={isBusy}
                                  onClick={() => onMarkPaid(invoice)}
                                  title={admin.labels.help.markPaid}
                                  sx={{ textTransform: "none", fontSize: 12, minWidth: 0, color: THEME_COLORS.successDark }}
                                >
                                  {copy.markPaid}
                                </Button>
                              </>
                            )}
                            {VOIDABLE_STATUSES.includes(statusName) && (
                              <Button
                                size="small"
                                disabled={isBusy}
                                onClick={() => onVoid(invoice)}
                                title={admin.labels.help.voidInvoice}
                                sx={{ textTransform: "none", fontSize: 12, minWidth: 0, color: THEME_COLORS.errorDark }}
                              >
                                {copy.void}
                              </Button>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </section>
    </div>
  );
}

export default withMonetizationAdmin(SubscriptionPreview);
