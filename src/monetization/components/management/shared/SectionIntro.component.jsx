import React from "react";
import { Typography } from "@mui/material";

import { tint } from "../../../admin/monetization-admin.theme";
import { useMonetizationAdmin } from "../../../admin/MonetizationAdminContext";

/**
 * A plain-language header that explains what a section is for before showing its data.
 *
 * Written for someone who has never used a message bus: it answers "what is this and why do I care?"
 * in one sentence, then offers a concrete example. Keep the copy free of jargon — the technical terms
 * are explained in place by HelpHint.
 *
 * @param {Function} Icon - MUI icon component.
 * @param {string} title - Section name.
 * @param {string} lead - One sentence: what this is, in everyday words.
 * @param {string} [example] - A concrete "for example…" line.
 */
function SectionIntro({ Icon, title, lead, example }) {
  const { theme: THEME_COLORS } = useMonetizationAdmin();

  return (
    <section className="rounded d-flex gap-3 px-3 py-3 mb-3" style={{ backgroundColor: tint(THEME_COLORS.brandPrimary, "0A") }}>
      {Icon ? (
        <div
          className="d-flex align-items-center justify-content-center flex-shrink-0"
          style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: tint(THEME_COLORS.brandPrimary, "1A") }}
        >
          <Icon sx={{ fontSize: 19, color: THEME_COLORS.brandPrimary }} />
        </div>
      ) : null}
      <div style={{ minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: THEME_COLORS.textPrimary, mb: 0.25 }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ fontSize: 13, color: THEME_COLORS.textSecondary, lineHeight: 1.55 }}>
          {lead}
        </Typography>
        {example ? (
          <Typography
            variant="caption"
            sx={{ fontSize: 12.5, color: THEME_COLORS.textMuted, lineHeight: 1.55, display: "block", mt: 0.5 }}
          >
            {example}
          </Typography>
        ) : null}
      </div>
    </section>
  );
}

export default SectionIntro;
