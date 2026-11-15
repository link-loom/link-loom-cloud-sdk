import { test } from "node:test";
import assert from "node:assert/strict";

import { buildAppsNamespace } from "../src/features/app-engine/runtime/apps/app-apps.js";

const build = (overrides = {}) => {
  const opened = [];
  const events = [];
  const apps = buildAppsNamespace({
    fromAppSlug: "origin",
    fromLaunchMode: "fullscreen",
    manifest: { opens_apps: ["stoneos-reservas"] },
    entitlementService: { getByParameters: async () => ({ result: [{ enabled: true }] }) },
    onOpenApp: async (call) => opened.push(call),
    listApps: async () => [{ slug: "stoneos-reservas", name: "Reservas", icon: "event" }, { slug: "other", name: "Other", icon: "x" }],
    emitEvent: async (name, payload) => events.push({ name, payload }),
    ...overrides,
  });
  return { apps, opened, events };
};

test("rejects invalid routes", async () => {
  const { apps, opened } = build();
  for (const route of ["//evil", "https://x.com", "no-slash", "/a//b", 5]) {
    assert.deepEqual(await apps.open({ slug: "stoneos-reservas", route }), { opened: false, reason: "invalid_route" });
  }
  assert.equal(opened.length, 0);
});

test("rejects input that is not JSON-safe", async () => {
  const { apps } = build();
  const cycle = {};
  cycle.self = cycle;
  for (const input of [{ fn: () => 1 }, cycle, new Date(), [1], "text", { value: undefined }]) {
    assert.equal((await apps.open({ slug: "stoneos-reservas", input })).opened, false);
  }
});

test("not_found when the host does not know the app", async () => {
  const { apps } = build({ manifest: { opens_apps: ["ghost"] } });
  assert.deepEqual(await apps.open({ slug: "ghost" }), { opened: false, reason: "not_found" });
});

test("not_entitled when the organization does not have the app", async () => {
  const { apps } = build({ entitlementService: { getByParameters: async () => ({ result: [] }) } });
  assert.deepEqual(await apps.open({ slug: "stoneos-reservas" }), { opened: false, reason: "not_entitled" });
});

test("not_entitled wins over not_found when the host lists only the apps the organization can open", async () => {
  const { apps } = build({
    manifest: { opens_apps: ["stoneos-pos"] },
    entitlementService: { getByParameters: async () => ({ result: [] }) },
  });
  assert.deepEqual(await apps.open({ slug: "stoneos-pos" }), { opened: false, reason: "not_entitled" });
});

test("not_entitled when the entitlement answer is a page with no items", async () => {
  const { apps } = build({
    entitlementService: { getByParameters: async () => ({ result: { items: [], totalItems: 0, totalPages: 0, currentPage: 1, pageSize: 25 } }) },
  });
  assert.deepEqual(await apps.open({ slug: "stoneos-reservas" }), { opened: false, reason: "not_entitled" });
});

test("not_allowed without opens_apps or when the slug is not listed", async () => {
  assert.deepEqual(await build({ manifest: {} }).apps.open({ slug: "stoneos-reservas" }), { opened: false, reason: "not_allowed" });
  assert.deepEqual(await build().apps.open({ slug: "other" }), { opened: false, reason: "not_allowed" });
});

test("not_allowed without host callbacks, canOpen false, list empty", async () => {
  const { apps } = build({ onOpenApp: undefined, listApps: undefined });
  assert.deepEqual(await apps.open({ slug: "stoneos-reservas" }), { opened: false, reason: "not_allowed" });
  assert.equal(await apps.canOpen("stoneos-reservas"), false);
  assert.deepEqual(await apps.list(), []);
});

test("successful open passes mode and fromAppSlug to the host", async () => {
  const { apps, opened } = build();
  const result = await apps.open({ slug: "stoneos-reservas", route: "/booking/1", input: { id: "1" }, mode: "modal" });
  assert.deepEqual(result, { opened: true });
  assert.deepEqual(opened, [{ slug: "stoneos-reservas", route: "/booking/1", input: { id: "1" }, mode: "modal", fromAppSlug: "origin", fromLaunchMode: "fullscreen" }]);
});

test("audit event excludes the input", async () => {
  const { apps, events } = build();
  await apps.open({ slug: "stoneos-reservas", route: "/x", input: { secret: "data" } });
  assert.deepEqual(events, [{ name: "platform.industry.app.opened", payload: { from_app: "origin", to_app: "stoneos-reservas", route: "/x" } }]);
  assert.equal(JSON.stringify(events).includes("secret"), false);
});

test("never throws when the host fails", async () => {
  const { apps } = build({ onOpenApp: async () => { throw new Error("boom"); } });
  assert.deepEqual(await apps.open({ slug: "stoneos-reservas" }), { opened: false, reason: "not_allowed" });
});

test("canOpen and list report the allowed apps with entitlement", async () => {
  const { apps } = build();
  assert.equal(await apps.canOpen("stoneos-reservas"), true);
  assert.equal(await apps.canOpen("other"), false);
  assert.deepEqual(await apps.list(), [{ slug: "stoneos-reservas", name: "Reservas", icon: "event", entitled: true }]);
});
