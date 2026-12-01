/**
 * Suites as the person reads them: the suite's own fields are the default (English), and
 * `translations[locale]` overrides name, tagline and description when the reader's language has one
 * (the full tag first, then its language: "zh-CN" reads `translations.zh`).
 */
const TRANSLATED_FIELDS = ["name", "tagline", "description"];

const languageOf = (locale) => String(locale || "").split(/[-_]/)[0].toLowerCase();

export const localizeSuite = (suite, locale) => {
  const translation = suite?.translations?.[locale] || suite?.translations?.[languageOf(locale)];

  if (!translation) return suite;

  const translated = Object.fromEntries(TRANSLATED_FIELDS.filter((field) => translation[field]).map((field) => [field, translation[field]]));

  return { ...suite, ...translated };
};

const byCatalogOrder = (left, right) =>
  (Number(left.display_order) || 0) - (Number(right.display_order) || 0) || String(left.slug).localeCompare(String(right.slug));

export const orderSuites = (suites) => [...suites].sort(byCatalogOrder);

/**
 * The suite each app is shown under: the first suite, in catalog order, that lists it, except that an engine app shared by
 * several industry suites sits with the industry suite that has the most of the installed apps (the one the organization runs).
 * The model has no primary suite, and the catalog seeds every app in the suite of its domain, so this is that one.
 * Two industry suites can list every installed app (security and staffing share their engines): then the one that lists the
 * installed apps first wins, because an industry suite lists its core apps before the engines it borrows.
 */
export const primarySuiteByAppSlug = (suites, installedSlugs = []) => {
  const primary = new Map();
  const installed = new Set(installedSlugs);
  const isIndustry = (suite) => suite.kind?.name === "industry" || suite.kind === "industry";
  const installedOf = (suite) => (suite.apps || []).map((member, position) => ({ member, position })).filter(({ member }) => installed.has(member.app_slug));
  const rankOf = (suite) => {
    const members = installedOf(suite);

    return { count: members.length, depth: members.reduce((sum, { member, position }) => sum + (Number.isFinite(Number(member.display_order)) ? Number(member.display_order) : position), 0) };
  };
  const outranks = (rank, current) => rank.count > current.count || (rank.count === current.count && rank.count > 0 && rank.depth < current.depth);

  orderSuites(suites).forEach((suite) => {
    const rank = rankOf(suite);

    (suite.apps || []).forEach((member) => {
      const current = primary.get(member.app_slug);

      if (!current) primary.set(member.app_slug, { suite, rank });
      else if (isIndustry(suite) && isIndustry(current.suite) && outranks(rank, current.rank)) primary.set(member.app_slug, { suite, rank });
    });
  });

  return new Map([...primary].map(([appSlug, { suite }]) => [appSlug, suite]));
};

/**
 * Splits the launchpad's top-level items into one folder per suite that has installed apps (suites in
 * catalog order, the apps of each in the order the person arranged them) and the loose rest: apps in
 * no suite, and the folders people made themselves, which stay as they are.
 */
export const suiteFolders = ({ items, suites }) => {
  const primary = primarySuiteByAppSlug(
    suites,
    items.filter((item) => item.kind !== "group").map((item) => item.slug),
  );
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
