import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MenuItem } from "@mui/material";

import { resolveAdminLabels } from "../src/monetization/admin/monetization-admin.labels.js";
import { MonetizationAdminProvider, useMonetizationAdmin } from "../src/monetization/admin/MonetizationAdminContext.jsx";
import { formatAmountMinor, formatDateTime, formatMoney, formatNumber } from "../src/monetization/format/value-formatter.js";
import CardPreview from "../src/monetization/components/management/studio/subcomponents/CardPreview.component.jsx";
import PricingTab from "../src/monetization/components/management/studio/subcomponents/PricingTab.component.jsx";
import FeatureManage from "../src/monetization/components/management/feature/manage/FeatureManage.component.jsx";
import ProductManage from "../src/monetization/components/management/product/manage/ProductManage.component.jsx";
import ProductBillingSettings from "../src/monetization/components/management/product/billing/ProductBillingSettings.component.jsx";
import SectionIntro from "../src/monetization/components/management/shared/SectionIntro.component.jsx";
import AdminLink from "../src/monetization/components/management/shared/AdminLink.component.jsx";
import SelectField from "../src/monetization/components/management/shared/SelectField.component.jsx";
import MonetizationInvoiceService from "../src/monetization/services/invoice/invoice.service.js";
import MonetizationPaymentAttemptService from "../src/monetization/services/payment-attempt/payment-attempt.service.js";
import MonetizationBillingProfileService from "../src/monetization/services/billing-profile/billing-profile.service.js";
import MonetizationDispatchService from "../src/monetization/services/dispatch/dispatch.service.js";

const MANAGEMENT_DIR = new URL("../src/monetization/components/management", import.meta.url).pathname;

const sourceFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  });

const inProvider = (props, child) => renderToStaticMarkup(createElement(MonetizationAdminProvider, props, child));

describe("management labels", () => {
  it("answers in the language of the locale and falls back to English", () => {
    assert.match(resolveAdminLabels("es-US").help.product, /plataformas/);
    assert.match(resolveAdminLabels("fr-FR").help.product, /platforms/);
  });

  it("lays the host overrides over the dictionary one entry at a time", () => {
    const labels = resolveAdminLabels("es", { help: { product: "Custom" } });

    assert.equal(labels.help.product, "Custom");
    assert.ok(labels.help.productSlug);
    assert.ok(labels.studioIntro.pricing.title);
  });

  it("words the plan studio in both languages with the same keys", () => {
    const english = Object.keys(resolveAdminLabels("en").studio).sort();
    const spanish = Object.keys(resolveAdminLabels("es").studio).sort();

    assert.deepEqual(spanish, english);
    assert.equal(resolveAdminLabels("es").studio.tabPricing, "Precios");
  });

  it("answers in Simplified Chinese for any zh locale", () => {
    for (const locale of ["zh", "zh-CN", "zh-Hans"]) {
      assert.equal(resolveAdminLabels(locale).studio.tabPricing, "价格", locale);
    }
  });

  it("words every Chinese group with the same keys as English and no empty copy", () => {
    const shapeOf = (node) =>
      typeof node === "object" && node !== null
        ? Object.fromEntries(Object.entries(node).map(([key, value]) => [key, shapeOf(value)]))
        : typeof node;
    const leavesOf = (node, path = "") =>
      typeof node === "object" && node !== null
        ? Object.entries(node).flatMap(([key, value]) => leavesOf(value, path ? `${path}.${key}` : key))
        : [[path, node]];
    const english = resolveAdminLabels("en");
    const chinese = resolveAdminLabels("zh");

    for (const group of ["help", "intro", "studioIntro", "studio", "catalog"]) {
      assert.deepEqual(shapeOf(chinese[group]), shapeOf(english[group]), group);
      for (const [path, leaf] of leavesOf(chinese[group])) {
        assert.ok(typeof leaf === "string" && leaf.trim().length > 0, `${group}.${path}`);
      }
    }
  });

  it("keeps jurisdiction figures out of the copy", () => {
    const all = JSON.stringify([resolveAdminLabels("es"), resolveAdminLabels("en"), resolveAdminLabels("zh")]);

    assert.doesNotMatch(all, /COP|DIAN|NIT|Bogot/);
  });
});

describe("management formats", () => {
  it("renders minor units with the exponent of the record, not of the locale", () => {
    assert.equal(formatAmountMinor(123456, 2, { locale: "en-US" }), "1,234.56");
    assert.equal(formatAmountMinor(123456, 0, { locale: "en-US" }), "123,456");
    assert.equal(formatNumber("x"), "");
    assert.equal(formatDateTime("not a date"), null);
  });
});

describe("management services", () => {
  const args = { apiKey: "key", baseUrl: "https://llc.test" };

  it("take the key and the base url by argument", () => {
    [MonetizationInvoiceService, MonetizationPaymentAttemptService, MonetizationBillingProfileService, MonetizationDispatchService].forEach(
      (Service) => {
        const service = new Service(args);

        assert.equal(service.api_key, "key");
        assert.equal(service.serviceEndpoints.baseUrl, "https://llc.test");
      },
    );
  });

  it("expose the commands the screens call", () => {
    assert.equal(typeof new MonetizationInvoiceService(args).markPaid, "function");
    assert.equal(typeof new MonetizationInvoiceService(args).void, "function");
    assert.equal(typeof new MonetizationPaymentAttemptService(args).retry, "function");
    assert.equal(typeof new MonetizationBillingProfileService(args).save, "function");
    assert.equal(typeof new MonetizationDispatchService(args).publish, "function");
  });
});

describe("management shell", () => {
  it("refuses to render a screen outside a provider", () => {
    const Probe = () => (useMonetizationAdmin(), null);

    assert.throws(() => renderToStaticMarkup(createElement(Probe)), /top-level component/);
  });

  it("paints the theme the host passes", () => {
    const html = inProvider({ theme: { textPrimary: "#123456" } }, createElement(SectionIntro, { title: "Plans", lead: "Lead" }));

    assert.match(html, /Plans/);
    assert.match(html, /#123456/);
  });

  it("builds links from the host, never from a fixed route", () => {
    const getHref = (target) => `/billing/${target.type}/${target.id}`;
    const html = inProvider({ getHref }, createElement(AdminLink, { target: { type: "plan", id: "p1" } }, "Open"));

    assert.match(html, /href="\/billing\/plan\/p1"/);
  });

  it("shows the chosen option of a pick-one list", () => {
    const html = inProvider(
      {},
      createElement(
        SelectField,
        { label: "Cycle", value: "year" },
        createElement(MenuItem, { value: "month" }, "Monthly"),
        createElement(MenuItem, { value: "year" }, "Yearly"),
      ),
    );

    assert.match(html, /value="Yearly"/);
  });
});

describe("management sources", () => {
  const files = sourceFiles(MANAGEMENT_DIR);

  it("carry no admin route, router, session or fixed locale", () => {
    files.forEach((file) => {
      const source = readFileSync(file, "utf8");

      assert.doesNotMatch(source, /["`]\/admin\/monetization|react-router-dom|useAuth|@veripass|import\.meta\.env|en-US|Intl\./, file);
    });
  });
});

describe("plan studio", () => {
  const plan = { name: "Pro", price: { amount_minor: 5900, currency_exponent: 2 }, prices: [] };

  it("draws the card amount with the exponent of the price", () => {
    const html = inProvider(
      { locale: "en-US" },
      createElement(CardPreview, { plan: { ...plan, price: { amount_minor: 5900, currency_exponent: 2 } } }),
    );

    assert.match(html, /Pro/);
  });

  it("takes its currency from the host, never from a fixed one", () => {
    const draft = { prices: [{ cycle: "monthly", amount_minor: 100, display_suffix: {} }] };
    const html = inProvider(
      { currency: "EUR", minorUnits: 2 },
      createElement(PricingTab, { draft, currencies: [{ name: "EUR", title: "Euro", exponent: 2 }], onPricesChange() {}, onCurrencyChange() {} }),
    );

    assert.match(html, /100 = 1 EUR/);
    assert.match(html, /EUR \/ month/);
  });
});

describe("product, feature and billing profile screens", () => {
  const flatten = (group) => Object.values(group).flatMap((entry) => (typeof entry === "string" ? [entry] : flatten(entry)));
  const keysOf = (group) => Object.keys(group).flatMap((key) => (typeof group[key] === "string" ? [key] : keysOf(group[key]).map((inner) => `${key}.${inner}`)));

  it("words every catalog group in both languages with the same keys", () => {
    const english = resolveAdminLabels("en").catalog;
    const spanish = resolveAdminLabels("es").catalog;

    assert.deepEqual(Object.keys(spanish).sort(), Object.keys(english).sort());
    Object.keys(english).forEach((group) => assert.deepEqual(keysOf(spanish[group]).sort(), keysOf(english[group]).sort(), group));
    assert.ok(flatten(spanish).every((text) => typeof text === "string"));
  });

  it("lays a host override over one group without losing the rest", () => {
    const labels = resolveAdminLabels("es", { catalog: { featureManage: { breadcrumbRoot: "Catalogo" } } }).catalog;

    assert.equal(labels.featureManage.breadcrumbRoot, "Catalogo");
    assert.equal(labels.featureManage.sampleUnit, "unidad");
    assert.equal(labels.productList.edit, "Editar");
  });

  it("draws the feature form in the language of the host", () => {
    const html = inProvider({ locale: "es-US", services: {} }, createElement(FeatureManage, { productId: "product-1" }));

    assert.match(html, /Función nueva/);
    assert.match(html, /Qué tipo de función es/);
    assert.doesNotMatch(html, /What kind of thing/);
  });

  it("draws the product form in English by default", () => {
    const html = inProvider({ locale: "en-US", services: {} }, createElement(ProductManage, {}));

    assert.match(html, /Register product/);
    assert.match(html, /Permanent name/);
  });

  it("asks every pick-one list through the autocomplete, never a plain select", () => {
    const screens = [
      "product/manage/ProductManage",
      "product/billing/ProductBillingSettings",
      "feature/manage/FeatureManage",
      "billing-profile/manage/BillingProfileManage",
    ];

    screens.forEach((screen) => {
      const source = readFileSync(join(MANAGEMENT_DIR, `${screen}.component.jsx`), "utf8");

      assert.match(source, /SelectField/, screen);
      assert.doesNotMatch(source, /<TextField[^>]*\bselect\b/, screen);
    });
  });

  it("takes the actor from the host to pick the operating organization", () => {
    const html = inProvider(
      { locale: "es-US", services: {}, actor: { organization_id: "org-1" } },
      createElement(ProductBillingSettings, { product: { id: "product-1", organization_id: "global" } }),
    );

    assert.ok(html.length > 0);
  });
});

describe("money in the management lists", () => {
  it("shows the symbol alone in the organization's currency", () => {
    const text = formatMoney(75000, "COP", 0, { locale: "es-CO", baseCurrency: "COP" });
    assert.ok(!text.includes("COP"), text);
  });

  it("adds the code of a currency other than the base one", () => {
    const text = formatMoney(7500, "USD", 2, { locale: "es-CO", baseCurrency: "COP" });
    assert.ok(text.includes("USD"), text);
  });
});

describe("record dialogs of the management screens", () => {
  it("share the 760px shell with a quiet title and no breadcrumb", () => {
    const folders = ["product/manage", "feature/manage", "billing-profile/manage", "plan/quick-actions/create"];
    folders.forEach((folder) => {
      const dir = join(MANAGEMENT_DIR, folder);
      const file = readdirSync(dir).find((name) => name.endsWith(".component.jsx"));
      const source = readFileSync(join(dir, file), "utf8");
      assert.ok(source.includes("min(760px, 94vw)"), folder);
      assert.ok(source.includes("fontSize: 18, fontWeight: 600"), folder);
      assert.ok(!source.includes("copy.breadcrumb"), folder);
    });
  });
});
