// The languages the SDK's label sets ship in. A host may pass any BCP 47 tag ("es-CO", "zh-CN",
// "zh-Hans"): its language subtag picks the set, and a language that is not shipped reads English.

export const LABEL_LANGUAGES = Object.freeze(["en", "es", "zh"]);

const DEFAULT_LABEL_LANGUAGE = "en";

/** The shipped language of a locale tag: `zh-CN` → `zh`, `es-CO` → `es`, `fr` → `en`. */
export const labelLanguageOf = (locale) => {
  const language = String(locale || "")
    .split(/[-_]/)[0]
    .toLowerCase();

  return LABEL_LANGUAGES.includes(language) ? language : DEFAULT_LABEL_LANGUAGE;
};

/** The entry of a `{ en, es, zh }` map for a locale tag, English when that language has none. */
export const labelsForLocale = (labelsByLanguage, locale) =>
  labelsByLanguage[labelLanguageOf(locale)] || labelsByLanguage[DEFAULT_LABEL_LANGUAGE];
