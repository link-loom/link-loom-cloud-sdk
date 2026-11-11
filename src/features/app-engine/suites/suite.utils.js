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

/** The slug a launchpad item answers to: an app's own, or its folder's first app. */
const slugOf = (item) => (item.kind === "group" ? item.members?.[0]?.slug : item.slug);

/**
 * Splits launchpad items (apps and the folders people made, in the order they chose) into one
 * section per suite, suites in catalog order, and a last section for what belongs to none. Sections
 * without items are dropped, except the last one, which is always there to carry the trailing tiles.
 */
export const sectionsBySuite = ({ items, suites }) => {
  const primary = primarySuiteByAppSlug(suites);
  const sections = orderSuites(suites).map((suite) => ({ key: suite.slug, suite, items: [] }));
  const bySuiteSlug = new Map(sections.map((section) => [section.key, section]));
  const others = { key: "__other", suite: null, items: [] };

  items.forEach((item) => {
    const suite = primary.get(slugOf(item));
    const section = suite ? bySuiteSlug.get(suite.slug) : others;
    section.items.push(item);
  });

  return [...sections.filter((section) => section.items.length > 0), others];
};
