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
