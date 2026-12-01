import { EN_HELP, EN_INTRO, EN_STUDIO, EN_STUDIO_INTRO, EN_CATALOG } from "./monetization-admin.labels.en";
import { ES_HELP, ES_INTRO, ES_STUDIO, ES_STUDIO_INTRO, ES_CATALOG } from "./monetization-admin.labels.es";
import { ZH_HELP, ZH_INTRO, ZH_STUDIO, ZH_STUDIO_INTRO, ZH_CATALOG } from "./monetization-admin.labels.zh";

export const MONETIZATION_ADMIN_LABELS = {
  en: { help: EN_HELP, intro: EN_INTRO, studioIntro: EN_STUDIO_INTRO, studio: EN_STUDIO, catalog: EN_CATALOG },
  es: { help: ES_HELP, intro: ES_INTRO, studioIntro: ES_STUDIO_INTRO, studio: ES_STUDIO, catalog: ES_CATALOG },
  zh: { help: ZH_HELP, intro: ZH_INTRO, studioIntro: ZH_STUDIO_INTRO, studio: ZH_STUDIO, catalog: ZH_CATALOG },
};

const mergeGroups = (base, overrides = {}) =>
  Object.fromEntries(Object.entries(base).map(([group, entries]) => [group, { ...entries, ...(overrides?.[group] || {}) }]));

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
    studio: { ...base.studio, ...(overrides?.studio || {}) },
    catalog: mergeGroups(base.catalog, overrides?.catalog),
  };
}
