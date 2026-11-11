import { test } from "node:test";
import assert from "node:assert/strict";

import { localizeSuite, orderSuites, primarySuiteByAppSlug, sectionsBySuite } from "../src/features/app-engine/suites/suite.utils.js";

const SUITES = [
  { slug: "finance", name: "Finance", display_order: 2, apps: [{ app_slug: "stoneos-billing" }, { app_slug: "stoneos-crm" }] },
  {
    slug: "commercial",
    name: "Commercial",
    display_order: 1,
    translations: { es: { name: "Comercial", tagline: "Atraer y vender" } },
    apps: [{ app_slug: "stoneos-crm" }],
  },
  { slug: "empty", name: "Empty", display_order: 3, apps: [] },
];

test("a suite shows its translation when the language has one, and its own fields otherwise", () => {
  const spanish = localizeSuite(SUITES[1], "es");
  assert.equal(spanish.name, "Comercial");
  assert.equal(spanish.tagline, "Atraer y vender");
  assert.equal(localizeSuite(SUITES[1], "en"), SUITES[1]);
  assert.equal(localizeSuite(SUITES[1], "fr").name, "Commercial");
  assert.equal(localizeSuite(undefined, "es"), undefined);
});

test("suites keep the catalog order", () => {
  assert.deepEqual(orderSuites(SUITES).map((suite) => suite.slug), ["commercial", "finance", "empty"]);
});

test("an app in two suites belongs to the first one in catalog order", () => {
  assert.equal(primarySuiteByAppSlug(SUITES).get("stoneos-crm").slug, "commercial");
  assert.equal(primarySuiteByAppSlug(SUITES).get("stoneos-billing").slug, "finance");
});

test("the launchpad splits its items by suite, keeps their order, and ends with the apps of none", () => {
  const items = [
    { id: "a", kind: "app", slug: "stoneos-billing" },
    { id: "b", kind: "app", slug: "stoneos-crm" },
    { id: "g", kind: "group", members: [{ slug: "stoneos-billing" }] },
    { id: "c", kind: "app", slug: "stoneos-notes" },
  ];
  const sections = sectionsBySuite({ items, suites: SUITES });

  assert.deepEqual(sections.map((section) => [section.key, section.items.map((item) => item.id)]), [
    ["commercial", ["b"]],
    ["finance", ["a", "g"]],
    ["__other", ["c"]],
  ]);
});

test("without suites everything lands in the closing section", () => {
  const sections = sectionsBySuite({ items: [{ id: "a", kind: "app", slug: "x" }], suites: [] });
  assert.deepEqual(sections.map((section) => section.key), ["__other"]);
  assert.equal(sections[0].items.length, 1);
});
