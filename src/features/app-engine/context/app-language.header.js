/**
 * The language the host page is showing, sent as `Accept-Language` on the catalog reads so App Engine
 * answers app names and store copy in it. The host keeps `<html lang>` in step with the person's
 * choice; without it the browser language applies.
 */
export const createLanguageHeaders = () => {
  const language = (typeof document !== "undefined" && document.documentElement?.lang) || (typeof navigator !== "undefined" && navigator.language) || "";

  return language ? { "Accept-Language": language } : {};
};
