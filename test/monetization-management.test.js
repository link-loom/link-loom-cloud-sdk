import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MenuItem } from "@mui/material";

import { resolveAdminLabels } from "../src/monetization/admin/monetization-admin.labels.js";
import { MonetizationAdminProvider, useMonetizationAdmin } from "../src/monetization/admin/MonetizationAdminContext.jsx";
import { formatAmountMinor, formatDateTime, formatNumber } from "../src/monetization/format/value-formatter.js";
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

  it("keeps jurisdiction figures out of the copy", () => {
    const all = JSON.stringify([resolveAdminLabels("es"), resolveAdminLabels("en")]);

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
