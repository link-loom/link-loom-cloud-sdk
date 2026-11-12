/**
 * Default look of the management screens. A host replaces any token through the `theme` prop
 * (the StoneOS apps pass the colors of the StoneOS kit).
 */
export const MONETIZATION_ADMIN_THEME = {
  brandPrimary: "#2A317B", // Link Loom Indigo 
  brandPrimaryDark: "#1E2459", // Deeper Link Loom Indigo
  brandAccent: "#25BDD6", // Link Loom logo cyan
  success: "#30BBB7", // Holding Success 500 (same as Sommatic)
  successDark: "#299E9C", // Holding Success Dark 700 — Save/confirm buttons base
  error: "#FB7185", // Holding Error — Rose 400 (same as Sommatic)
  errorDark: "#9F1239", // Holding Error Dark — Rose 700; Delete buttons base
  errorDarker: "#7F0F2E", // Delete buttons hover (Sommatic parity)
  warning: "#F59E0B", // Amber 500
  warningDark: "#92400E", // Amber 800
  purple: "#8B5CF6", // Violet 500
  textSecondary: "#6B7280", // Gray 500
  textPrimary: "#1F2937", // Gray 800
  surfaceSecondary: "#E5E7EB", // Gray 200 (secondary action buttons)
  surfaceMuted: "#F5F7F9", // Detail shell meta band background
  borderMuted: "#E5E7EB", // Gray 200 borders
  textMuted: "#9CA3AF", // Gray 400 (uppercase micro-labels)
  textBody: "#374151", // Gray 700 (long-form paragraphs)
  textBodyMuted: "#4B5563", // Gray 600 (secondary paragraphs)
  textStrong: "#111827", // Gray 900 (active toggle text)
  white: "#FFFFFF",
  surfaceCard: "#F9FAFB", // Gray 50 (inset cards, soft row borders)
  surfaceTrack: "#F3F4F6", // Gray 100 (progress tracks, subtle borders)
  surfaceToggle: "#E2E4E8", // Billing cycle toggle background
  borderDashed: "#D1D5DB", // Gray 300 dashed borders
  statusSigned: "#43A047", // Canonical "signed" contract status color (backend parity)
};

// Soft tint: the entity color at low alpha as background, the same color as foreground.
export const tint = (color, alphaHex = "26") => `${color}${alphaHex}`;
