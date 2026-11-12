import React from "react";
import { IconButton, InputAdornment, Tooltip, Typography } from "@mui/material";
import { HelpOutline as HelpOutlineIcon } from "@mui/icons-material";

import { useMonetizationAdmin } from "../../../admin/MonetizationAdminContext";

/**
 * A small "what is this?" affordance for jargon.
 *
 * The console exposes messaging concepts (partitions, offsets, consumer groups) that mean nothing to
 * someone who has never used a message bus, so every technical control carries one of these. Copy is
 * plain language on purpose: what it does for the user, not how it is implemented.
 */
const HelpTooltip = ({ title, children, placement = "top" }) => (
  <Tooltip
    arrow
    placement={placement}
    enterTouchDelay={0}
    title={
      <Typography variant="caption" sx={{ fontSize: 12.5, lineHeight: 1.55, display: "block", py: 0.5 }}>
        {title}
      </Typography>
    }
    slotProps={{ tooltip: { sx: { maxWidth: 280 } } }}
  >
    {children}
  </Tooltip>
);

/**
 * Standalone help icon — use next to a heading, a chip group or a DataGrid column header.
 *
 * @param {string} help - Plain-language explanation.
 * @param {number} [size] - Icon size in px.
 */
function HelpHint({ help, size = 15, placement = "top", className = "" }) {
  const { theme: THEME_COLORS } = useMonetizationAdmin();

  if (!help) {
    return null;
  }

  return (
    <HelpTooltip title={help} placement={placement}>
      <HelpOutlineIcon
        className={className}
        sx={{ fontSize: size, color: THEME_COLORS.textMuted, cursor: "help", verticalAlign: "middle" }}
      />
    </HelpTooltip>
  );
}

/**
 * Help icon shaped as a TextField `InputProps.endAdornment`, so the affordance sits inside the field
 * itself rather than competing with the label for space.
 *
 * Usage: `InputProps={{ endAdornment: helpAdornment("What a partition key is for…") }}`
 */
const HelpAdornment = ({ help }) => {
  const { theme: THEME_COLORS } = useMonetizationAdmin();

  return (
    <InputAdornment position="end">
      <HelpTooltip title={help}>
        <IconButton
          size="small"
          tabIndex={-1}
          aria-label="What is this?"
          sx={{ color: THEME_COLORS.textMuted, p: 0.25, cursor: "help" }}
        >
          <HelpOutlineIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </HelpTooltip>
    </InputAdornment>
  );
};

export const helpAdornment = (help) => {
  if (!help) {
    return null;
  }

  return <HelpAdornment help={help} />;
};

/**
 * DataGrid column header with a help icon. Pass as the column's `renderHeader`.
 *
 * Usage: `renderHeader: () => helpHeader("Lag", "How far behind this team is…")`
 */
export const helpHeader = (label, help) => (
  <span className="d-inline-flex align-items-center gap-1">
    <span style={{ fontWeight: 500 }}>{label}</span>
    <HelpHint help={help} size={14} />
  </span>
);

export default HelpHint;
