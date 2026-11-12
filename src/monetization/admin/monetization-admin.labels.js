import { EN_HELP, EN_INTRO, EN_STUDIO_INTRO } from "./monetization-admin.labels.en";
import { ES_HELP, ES_INTRO, ES_STUDIO_INTRO } from "./monetization-admin.labels.es";

export const MONETIZATION_ADMIN_LABELS = {
  en: { help: EN_HELP, intro: EN_INTRO, studioIntro: EN_STUDIO_INTRO },
  es: { help: ES_HELP, intro: ES_INTRO, studioIntro: ES_STUDIO_INTRO },
};

const DEFAULT_LANGUAGE = "en";

/**
 * Pick the dictionary for the reader's language and lay the host's overrides over it, one group at a time.
 */
export function resolveAdminLabels(locale, overrides = {}) {
  const language = String(locale || DEFAULT_LANGUAGE).slice(0, 2).toLowerCase();
  const base = MONETIZATION_ADMIN_LABELS[language] || MONETIZATION_ADMIN_LABELS[DEFAULT_LANGUAGE];

  return {
    help: { ...base.help, ...(overrides?.help || {}) },
    intro: { ...base.intro, ...(overrides?.intro || {}) },
    studioIntro: { ...base.studioIntro, ...(overrides?.studioIntro || {}) },
  };
}
