import { test } from "node:test";
import assert from "node:assert/strict";

import { localizeSuite, orderSuites, primarySuiteByAppSlug, suiteFolders } from "../src/features/app-engine/suites/suite.utils.js";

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

test("a suite reads the translation of the language of a regional tag", () => {
  const suite = { ...SUITES[1], translations: { ...SUITES[1].translations, zh: { name: "商务" } } };

  assert.equal(localizeSuite(suite, "zh-CN").name, "商务");
  assert.equal(localizeSuite(suite, "zh").name, "商务");
  assert.equal(localizeSuite(suite, "es-CO").name, "Comercial");
});

test("suites keep the catalog order", () => {
  assert.deepEqual(orderSuites(SUITES).map((suite) => suite.slug), ["commercial", "finance", "empty"]);
});

test("an app in two suites belongs to the first one in catalog order", () => {
  assert.equal(primarySuiteByAppSlug(SUITES).get("stoneos-crm").slug, "commercial");
  assert.equal(primarySuiteByAppSlug(SUITES).get("stoneos-billing").slug, "finance");
});

test("the launchpad makes one folder per suite with installed apps and leaves the rest loose", () => {
  const items = [
    { id: "a", kind: "app", slug: "stoneos-billing" },
    { id: "b", kind: "app", slug: "stoneos-crm" },
    { id: "g", kind: "group", members: [{ slug: "stoneos-billing" }] },
    { id: "c", kind: "app", slug: "stoneos-notes" },
  ];
  const { folders, loose } = suiteFolders({ items, suites: SUITES });

  assert.deepEqual(folders.map((folder) => [folder.suite.slug, folder.apps.map((item) => item.id)]), [
    ["commercial", ["b"]],
    ["finance", ["a"]],
  ]);
  assert.deepEqual(loose.map((item) => item.id), ["g", "c"]);
});

test("without suites everything stays loose", () => {
  const { folders, loose } = suiteFolders({ items: [{ id: "a", kind: "app", slug: "x" }], suites: [] });
  assert.equal(folders.length, 0);
  assert.equal(loose.length, 1);
});

test("an engine app shared by two industries sits with the suite that has more of the installed apps", () => {
  const suites = [
    { slug: "security", kind: { name: "industry" }, display_order: 1, apps: [{ app_slug: "stoneos-site-coverage" }, { app_slug: "stoneos-org-structure" }] },
    {
      slug: "staffing",
      kind: { name: "industry" },
      display_order: 2,
      apps: [{ app_slug: "stoneos-site-coverage" }, { app_slug: "stoneos-org-structure" }, { app_slug: "stoneos-payroll" }, { app_slug: "stoneos-recruiting" }],
    },
  ];
  const items = ["stoneos-site-coverage", "stoneos-org-structure", "stoneos-payroll", "stoneos-recruiting"].map((slug) => ({ id: slug, kind: "app", slug }));
  const { folders } = suiteFolders({ items, suites });

  assert.deepEqual(folders.map((folder) => folder.suite.slug), ["staffing"]);
  assert.equal(folders[0].apps.length, 4);
});

test("with the same count of installed apps the first suite in catalog order wins", () => {
  const suites = [
    { slug: "first", kind: { name: "industry" }, display_order: 1, apps: [{ app_slug: "shared" }] },
    { slug: "second", kind: { name: "industry" }, display_order: 2, apps: [{ app_slug: "shared" }] },
  ];

  assert.equal(primarySuiteByAppSlug(suites, ["shared"]).get("shared").slug, "first");
});

test("when two industry suites list every installed app, the one that lists them first wins (security and staffing)", () => {
  const member = (slugs) => slugs.map((app_slug, display_order) => ({ app_slug, display_order }));
  const suites = [
    {
      slug: "industry-security",
      kind: { name: "industry" },
      display_order: 17,
      apps: member(["stoneos-industry", "stoneos-spaces", "stoneos-site-coverage", "stoneos-contracts", "stoneos-assets", "stoneos-cameras", "stoneos-cases", "stoneos-payroll", "stoneos-recruiting", "stoneos-billing"]),
    },
    {
      slug: "industry-staffing",
      kind: { name: "industry" },
      display_order: 18,
      apps: member(["stoneos-industry", "stoneos-spaces", "stoneos-site-coverage", "stoneos-recruiting", "stoneos-payroll", "stoneos-billing", "stoneos-contracts", "stoneos-assets"]),
    },
  ];
  const installed = ["stoneos-industry", "stoneos-spaces", "stoneos-site-coverage", "stoneos-recruiting", "stoneos-payroll", "stoneos-billing", "stoneos-contracts", "stoneos-assets"];
  const items = installed.map((slug) => ({ id: slug, kind: "app", slug }));

  assert.deepEqual(suiteFolders({ items, suites }).folders.map((folder) => folder.suite.slug), ["industry-staffing"]);
  assert.equal(primarySuiteByAppSlug(suites, [...installed, "stoneos-cameras", "stoneos-cases"]).get("stoneos-site-coverage").slug, "industry-security");
});
