import React, { useState } from "react";
import { Button, Chip, CircularProgress, Typography } from "@mui/material";
import { History as HistoryIcon } from "@mui/icons-material";
import { PopUp, openSnackbar } from "@link-loom/react-sdk";
import SectionIntro from "../../shared/SectionIntro.component";
import { fillTemplate, formatDateTime } from "../../../../format/value-formatter";
import { useMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";


const STATUS_COLORS = {
  draft: "#607d8b",
  published: "#0288d1",
  deprecated: "#795548",
};

// Label text marks bold fragments with ** so translations keep their own word order.
const renderRich = (text) =>
  text.split("**").map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : <React.Fragment key={index}>{part}</React.Fragment>));

/**
 * The plan's versions, and the two deliberate steps between a draft and the storefront.
 *
 * Publish and activate are separate on purpose: publishing freezes the draft, activating puts it on
 * sale. Each dialog says out loud what will and will not happen — above all that nobody already
 * subscribed is touched, with the real count of who that is.
 */
function VersionsTab({ plan, versions, subscriptions, onChanged }) {
  const admin = useMonetizationAdmin();
  const THEME_COLORS = admin.theme;
  const labels = admin.labels.studio;
  const formatDate = (value) => formatDateTime(value, { locale: admin.locale }) || "—";

  // Models
  const [dialog, setDialog] = useState(null); // { action, version }

  // UI states
  const [isWorking, setIsWorking] = useState(false);

  // Configs
  const subscribersByVersion = new Map();
  for (const subscription of subscriptions || []) {
    const key = subscription.plan_version_id;
    subscribersByVersion.set(key, (subscribersByVersion.get(key) || 0) + 1);
  }
  const totalSubscribers = (subscriptions || []).length;

  // Component Functions
  const run = async () => {
    if (!dialog) return;

    setIsWorking(true);

    const service = admin.services.dispatch;
    let response;

    if (dialog.action === "publish") {
      response = await service.publish({ id: dialog.version.id });
    } else if (dialog.action === "activate") {
      response = await service.activate({ id: dialog.version.id });
    } else {
      response = await service.duplicate({ id: dialog.version.id });
    }

    setIsWorking(false);

    if (!response?.success) {
      openSnackbar(response?.message || labels.versionsFailed, "error");
      return;
    }

    const warnings = response?.result?.warnings || [];
    if (warnings.length) {
      openSnackbar(fillTemplate(labels.versionsDoneWithNote, { note: warnings[0] }), "warning");
    } else {
      openSnackbar(
        labels.versionsDone[dialog.action],
        "success"
      );
    }

    setDialog(null);
    onChanged();
  };

  // Render
  return (
    <section className="h-100" style={{ overflowY: "auto" }}>
      <div className="px-3 pt-3" style={{ maxWidth: 860 }}>
        <SectionIntro
          Icon={HistoryIcon}
          title={admin.labels.studioIntro.versions.title}
          lead={admin.labels.studioIntro.versions.lead}
          example={admin.labels.studioIntro.versions.example}
        />
      </div>

      <div className="px-3 pb-4" style={{ maxWidth: 860 }}>
        {(versions || []).map((version) => {
          const statusName = version.status?.name || "draft";
          const color = STATUS_COLORS[statusName] || "#607d8b";
          const subscribers = subscribersByVersion.get(version.id) || 0;

          return (
            <article
              key={version.id}
              className="d-flex flex-wrap align-items-center justify-content-between gap-2 rounded px-3 py-2 mb-2"
              style={{
                border: `1px solid ${version.is_active ? THEME_COLORS.brandPrimary : "#e5e7eb"}`,
                background: "#fff",
              }}
            >
              <div className="d-flex align-items-center gap-2 flex-wrap" style={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontFamily: "monospace" }}>
                  {version.version}
                </Typography>
                <Chip
                  label={labels.catalogTitles?.versionStatuses?.[statusName] || version.status?.title || statusName}
                  size="small"
                  sx={{ height: 20, fontSize: 10, fontWeight: 600, backgroundColor: tint(color, "1A"), color }}
                />
                {version.is_active && (
                  <Chip
                    label={labels.onSale}
                    size="small"
                    sx={{ height: 20, fontSize: 10, fontWeight: 600, backgroundColor: tint("#2e7d32", "1A"), color: "#2e7d32" }}
                  />
                )}
                {subscribers > 0 && (
                  <Chip
                    label={fillTemplate(subscribers === 1 ? labels.versionsCustomersOne : labels.versionsCustomersOther, { count: subscribers })}
                    size="small"
                    variant="outlined"
                    sx={{ height: 20, fontSize: 10 }}
                  />
                )}
                {version.published_at && (
                  <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                    {fillTemplate(labels.versionsPublishedAt, { date: formatDate(version.published_at) })}
                  </Typography>
                )}
              </div>

              <div className="d-flex gap-1 flex-shrink-0">
                {statusName === "draft" && (
                  <Button
                    size="small"
                    variant="contained"
                    disableElevation
                    onClick={() => setDialog({ action: "publish", version })}
                    sx={{ textTransform: "none", fontWeight: 600, fontSize: 12, backgroundColor: THEME_COLORS.brandPrimary }}
                  >
                    {labels.versionsPublishAction}
                  </Button>
                )}
                {statusName === "published" && !version.is_active && (
                  <Button
                    size="small"
                    variant="contained"
                    disableElevation
                    onClick={() => setDialog({ action: "activate", version })}
                    sx={{ textTransform: "none", fontWeight: 600, fontSize: 12, backgroundColor: THEME_COLORS.successDark }}
                  >
                    {labels.versionsActivateAction}
                  </Button>
                )}
                {statusName !== "draft" && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => setDialog({ action: "duplicate", version })}
                    sx={{ textTransform: "none", fontWeight: 600, fontSize: 12 }}
                  >
                    {labels.versionsDuplicateAction}
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <PopUp
        data-testid="popup-modal"
        id="popup-modal-version"
        isOpen={Boolean(dialog)}
        setIsOpen={(isOpen) => setDialog(isOpen ? dialog : null)}
        className="col-lg-5 col-md-8 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {dialog && (
          <div style={{ width: "min(560px, 92vw)", margin: "0 auto" }}>
            <section className="card mb-0">
              <section className="p-4">
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  {fillTemplate(labels.versionsDialogTitle[dialog.action], { version: dialog.version.version })}
                </Typography>

                <Typography variant="body2" sx={{ color: "#4b5563", lineHeight: 1.6 }}>
                  {renderRich(fillTemplate(labels.versionsDialogBody[dialog.action], { version: dialog.version.version }))}
                  {dialog.action !== "duplicate" && totalSubscribers > 0 && (
                    <>
                      {" "}
                      {renderRich(
                        fillTemplate(
                          totalSubscribers === 1
                            ? labels.versionsSubscribedOne[dialog.action]
                            : labels.versionsSubscribedOther[dialog.action],
                          { count: totalSubscribers }
                        )
                      )}
                    </>
                  )}
                  {dialog.action === "activate" && totalSubscribers === 0 && <> {labels.versionsNobodySubscribed}</>}
                </Typography>
              </section>

              <footer
                className="d-flex justify-content-between align-items-center px-4 py-3"
                style={{ borderTop: "1px solid #eef0f2" }}
              >
                <Button onClick={() => setDialog(null)} sx={{ textTransform: "none", color: "#9ca3af" }}>
                  {labels.versionsCancel}
                </Button>
                <Button
                  variant="contained"
                  disableElevation
                  disabled={isWorking}
                  onClick={run}
                  startIcon={isWorking ? <CircularProgress size={14} /> : null}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    backgroundColor: dialog.action === "activate" ? THEME_COLORS.successDark : THEME_COLORS.brandPrimary,
                  }}
                >
                  {fillTemplate(labels.versionsConfirm[dialog.action], { version: dialog.version.version })}
                </Button>
              </footer>
            </section>
          </div>
        )}
      </PopUp>
    </section>
  );
}

export default VersionsTab;
