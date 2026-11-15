export const INTEGRATOR_APP_SLUG = "stoneos-industry";

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * What the integrator's card shows of the host's brand: the organization name and logo, and the accent
 * only when it is a valid hex. Any other app, or a host without a brand, gets null and keeps the plain card.
 */
export const resolveIntegratorBrand = (entry, brand) => {
  if (entry?.slug !== INTEGRATOR_APP_SLUG) return null;
  if (!brand?.display_name) return null;
  const accent = typeof brand.accent === "string" && HEX_COLOR.test(brand.accent.trim()) ? brand.accent.trim() : null;
  return { display_name: brand.display_name, logo_url: brand.logo_url || null, accent };
};
