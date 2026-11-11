/**
 * Suites as the person reads them: the suite's own fields are the default (English), and
 * `translations[locale]` overrides name, tagline and description when the reader's language has one.
 */
const TRANSLATED_FIELDS = ["name", "tagline", "description"];

export const localizeSuite = (suite, locale) => {
  const translation = suite?.translations?.[locale];

  if (!translation) return suite;

  const translated = Object.fromEntries(TRANSLATED_FIELDS.filter((field) => translation[field]).map((field) => [field, translation[field]]));

  return { ...suite, ...translated };
};

const byCatalogOrder = (left, right) =>
  (Number(left.display_order) || 0) - (Number(right.display_order) || 0) || String(left.slug).localeCompare(String(right.slug));

export const orderSuites = (suites) => [...suites].sort(byCatalogOrder);

/**
 * The suite each app is shown under: the first suite, in catalog order, that lists it. The model has
 * no primary suite, and the catalog seeds every app in the suite of its domain, so this is that one.
 */
export const primarySuiteByAppSlug = (suites) => {
  const primary = new Map();

  orderSuites(suites).forEach((suite) => {
    (suite.apps || []).forEach((member) => {
      if (!primary.has(member.app_slug)) primary.set(member.app_slug, suite);
    });
  });

  return primary;
};

/**
 * Splits the launchpad's top-level items into one folder per suite that has installed apps (suites in
 * catalog order, the apps of each in the order the person arranged them) and the loose rest: apps in
 * no suite, and the folders people made themselves, which stay as they are.
 */
export const suiteFolders = ({ items, suites }) => {
  const primary = primarySuiteByAppSlug(suites);
  const appsBySuite = new Map();
  const loose = [];

  items.forEach((item) => {
    const suite = item.kind === "group" ? null : primary.get(item.slug);

    if (!suite) {
      loose.push(item);
      return;
    }

    appsBySuite.set(suite.slug, [...(appsBySuite.get(suite.slug) || []), item]);
  });

  const folders = orderSuites(suites)
    .filter((suite) => appsBySuite.has(suite.slug))
    .map((suite) => ({ suite, apps: appsBySuite.get(suite.slug) }));

  return { folders, loose };
};
