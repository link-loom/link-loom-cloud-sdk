import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MonetizationAdminProvider } from "../src/monetization/admin/MonetizationAdminContext.jsx";
import PlanStudio from "../src/monetization/components/management/studio/PlanStudio.component.jsx";
import PlanList from "../src/monetization/components/management/plan/list/PlanList.component.jsx";
import PlanQuickCreate from "../src/monetization/components/management/plan/quick-actions/create/PlanQuickCreate.component.jsx";
import ProductList from "../src/monetization/components/management/product/list/ProductList.component.jsx";
import ProductManage from "../src/monetization/components/management/product/manage/ProductManage.component.jsx";
import ProductWorkspace from "../src/monetization/components/management/product/workspace/ProductWorkspace.component.jsx";
import ProductBillingSettings from "../src/monetization/components/management/product/billing/ProductBillingSettings.component.jsx";
import BillingProfileManage from "../src/monetization/components/management/billing-profile/manage/BillingProfileManage.component.jsx";
import FeatureList from "../src/monetization/components/management/feature/list/FeatureList.component.jsx";
import FeatureManage from "../src/monetization/components/management/feature/manage/FeatureManage.component.jsx";
import SubscriptionList from "../src/monetization/components/management/subscription/list/SubscriptionList.component.jsx";
import SubscriptionPreview from "../src/monetization/components/management/subscription/preview/SubscriptionPreview.component.jsx";
import UsageAdminPanel from "../src/monetization/components/management/usage/UsageAdminPanel.component.jsx";

// The screens read the location hash on first render; the server renderer has no window of its own.
globalThis.window ??= { location: { hash: "", origin: "http://localhost", assign() {} }, addEventListener() {}, removeEventListener() {} };

const SERVICE_NAMES = [
  "product",
  "feature",
  "plan",
  "planVersion",
  "planCatalog",
  "subscription",
  "usageCounter",
  "invoice",
  "paymentAttempt",
  "billingProfile",
  "dispatch",
];

const emptyPage = { success: true, status: 200, result: { items: [], totalItems: 0, currentPage: 1 } };

const buildMockService = () => ({
  getByParameters: async () => emptyPage,
  create: async () => emptyPage,
  update: async () => emptyPage,
  delete: async () => emptyPage,
  publish: async () => emptyPage,
});

const buildMockServices = () => Object.fromEntries(SERVICE_NAMES.map((name) => [name, buildMockService()]));

const SCREENS = [
  ["PlanStudio", PlanStudio, { planId: "plan-demo" }],
  ["PlanList", PlanList, { productId: "product-demo" }],
  ["PlanQuickCreate", PlanQuickCreate, { productId: "product-demo" }],
  ["ProductList", ProductList, {}],
  ["ProductManage", ProductManage, {}],
  ["ProductWorkspace", ProductWorkspace, { productId: "product-demo" }],
  ["ProductBillingSettings", ProductBillingSettings, { product: { id: "product-demo", organization_id: "global" } }],
  ["BillingProfileManage", BillingProfileManage, {}],
  ["FeatureList", FeatureList, { productId: "product-demo" }],
  ["FeatureManage", FeatureManage, { productId: "product-demo" }],
  ["SubscriptionList", SubscriptionList, { productId: "product-demo" }],
  ["SubscriptionPreview", SubscriptionPreview, { entity: { id: "subscription-demo" }, planName: "Pro" }],
  ["UsageAdminPanel", UsageAdminPanel, { productId: "product-demo" }],
];

const hostProps = (locale) => ({
  services: buildMockServices(),
  locale,
  currency: "USD",
  minorUnits: 2,
  actor: { organization_id: "org-demo" },
  getHref: (target) => `#/${target.type}/${target.id || ""}`,
  onNavigate: () => {},
});

describe("management screens with mocked services", () => {
  for (const [name, Screen, props] of SCREENS) {
    for (const locale of ["en-US", "es-US"]) {
      it(`${name} renders in ${locale} inside the host provider`, () => {
        const html = renderToStaticMarkup(createElement(MonetizationAdminProvider, hostProps(locale), createElement(Screen, props)));

        assert.ok(html.length > 0);
      });
    }

    it(`${name} takes the shared properties directly, without a provider`, () => {
      const html = renderToStaticMarkup(createElement(Screen, { ...props, ...hostProps("en-US") }));

      assert.ok(html.length > 0);
    });
  }
});

describe("published package", () => {
  const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const rootIndex = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

  it("exports the root and the framework-free monetization entry", () => {
    assert.deepEqual(Object.keys(packageJson.exports).sort(), [".", "./monetization", "./package.json"]);
  });

  it("exports every management screen and the shared helpers from the root", () => {
    const expected = [
      "SectionIntro",
      "HelpHint",
      "helpAdornment",
      "helpHeader",
      "PlanStudio",
      "PlanList",
      "PlanQuickCreate",
      "ProductList",
      "ProductManage",
      "ProductWorkspace",
      "ProductBillingSettings",
      "BillingProfileManage",
      "FeatureList",
      "FeatureManage",
      "SubscriptionList",
      "SubscriptionPreview",
      "UsageAdminPanel",
      "MonetizationAdminProvider",
      "MonetizationInvoiceService",
      "MonetizationPaymentAttemptService",
      "MonetizationBillingProfileService",
      "MonetizationDispatchService",
    ];

    for (const exportName of expected) {
      assert.match(rootIndex, new RegExp(`\\b${exportName}\\b`), `${exportName} is missing from src/index.js`);
    }
  });
});
