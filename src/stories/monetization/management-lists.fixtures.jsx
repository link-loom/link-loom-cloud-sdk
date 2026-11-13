/**
 * In-memory services for the list and detail screens of the management set. Every service answers the
 * read it is asked with a small page, so a story shows the screen with data and no network.
 */

const PRODUCT = { id: "product-demo", slug: "workspace", name: "Workspace", product_id: "product-demo", organization_id: "org-demo" };

const FEATURE = { id: "feature-seats", slug: "seats", name: "Seats", value_type: "number", product_id: PRODUCT.id };

const PLAN = { id: "plan-pro", slug: "pro", name: "Pro", product_id: PRODUCT.id, active_version_id: "version-active" };

const SUBSCRIPTION = {
  id: "subscription-demo",
  plan_id: PLAN.id,
  product_id: PRODUCT.id,
  status: { id: 2, name: "active", title: "Active" },
  created_at: "2026-09-01T10:00:00.000Z",
};

const page = (items) => ({ success: true, status: 200, result: { items, totalItems: items.length, currentPage: 1 } });
const single = (result) => ({ success: true, status: 200, result });
const ok = single({});

const readerOf = (items) => ({
  getByParameters: async ({ queryselector }) => (queryselector === "catalogs" ? single({}) : page(items)),
  create: async () => ok,
  update: async () => ok,
  delete: async () => ok,
});

export const demoEntity = { product: PRODUCT, feature: FEATURE, plan: PLAN, subscription: SUBSCRIPTION };

export function createListServices() {
  return {
    product: readerOf([PRODUCT]),
    feature: readerOf([FEATURE]),
    plan: readerOf([PLAN]),
    planVersion: readerOf([]),
    planCatalog: readerOf([]),
    subscription: readerOf([SUBSCRIPTION]),
    usageCounter: readerOf([]),
    invoice: readerOf([]),
    paymentAttempt: readerOf([]),
    billingProfile: readerOf([]),
    dispatch: { publish: async () => ok },
  };
}

export const hostArgs = {
  locale: "en-US",
  currency: "USD",
  minorUnits: 2,
  actor: { organization_id: "org-demo" },
  getHref: (target) => `#/${target.type}/${target.id || ""}`,
  onNavigate: () => {},
};
