/**
 * Responses shaped like the monetization endpoints the plan studio reads, and in-memory services that
 * answer with them. Money is in minor units; the exponent travels with each amount.
 */

const PRODUCT = { id: "product-sample", slug: "workspace", name: "Workspace", product_id: "product-sample" };

const PLAN = {
  id: "plan-pro",
  product_id: PRODUCT.id,
  slug: "pro",
  name: "Pro",
  active_version_id: "version-active",
};

const FEATURES = [
  { id: "feature-seats", slug: "seats", name: "Seats", value_type: "number", product_id: PRODUCT.id },
  { id: "feature-sso", slug: "sso", name: "Single sign-on", value_type: "boolean", product_id: PRODUCT.id },
];

const priceOf = (cycle, amountMinor, currency, exponent) => ({
  cycle,
  amount_minor: amountMinor,
  currency,
  currency_exponent: exponent,
  is_default: cycle === "monthly",
});

export const buildVersions = ({ currency = "USD", exponent = 2, withDraft = true } = {}) => {
  const active = {
    id: "version-active",
    plan_id: PLAN.id,
    version: 1,
    status: { id: 3, name: "active", title: "Active" },
    currency,
    currency_exponent: exponent,
    prices: [priceOf("monthly", 4900, currency, exponent)],
    features: [{ feature_slug: "seats", number_value: 10 }],
    composition: { includes: [] },
    published_at: "2026-09-01T10:00:00.000Z",
  };

  if (!withDraft) {
    return [active];
  }

  return [
    active,
    {
      ...active,
      id: "version-draft",
      version: 2,
      status: { id: 1, name: "draft", title: "Draft" },
      prices: [priceOf("monthly", 5900, currency, exponent), priceOf("annual", 59000, currency, exponent)],
      features: [
        { feature_slug: "seats", number_value: 25 },
        { feature_slug: "sso", boolean_value: true },
      ],
      published_at: null,
    },
  ];
};

const page = (items) => ({ success: true, status: 200, result: { items, totalItems: items.length, currentPage: 1 } });
const single = (result) => ({ success: true, status: 200, result });

export const CURRENCIES = [
  { name: "USD", title: "US dollar", exponent: 2 },
  { name: "EUR", title: "Euro", exponent: 2 },
  { name: "JPY", title: "Japanese yen", exponent: 0 },
];

export function createStudioServices({ versions = buildVersions() } = {}) {
  const ok = { success: true, status: 200, result: {} };

  return {
    plan: {
      getByParameters: async () => page([PLAN]),
      update: async () => ok,
    },
    planVersion: {
      getByParameters: async ({ queryselector }) => {
        if (queryselector === "catalogs") {
          return single({ currencies: CURRENCIES });
        }
        if (queryselector === "resolved") {
          return single({ features: [] });
        }
        return page(versions);
      },
      update: async () => ok,
    },
    planCatalog: { getByParameters: async () => single({ plan: { ...PLAN, prices: versions[versions.length - 1].prices } }) },
    feature: { getByParameters: async () => page(FEATURES) },
    product: {
      getByParameters: async ({ queryselector }) => (queryselector === "catalogs" ? single({}) : page([PRODUCT])),
    },
    subscription: { getByParameters: async () => page([]) },
    dispatch: { publish: async () => ok },
  };
}

export const studioArgs = {
  planId: PLAN.id,
  locale: "en-US",
  currency: "USD",
  minorUnits: 2,
  getHref: (target) => `#/${target.type}/${target.id || ""}`,
  onNavigate: () => {},
};
