import { test } from "node:test";
import assert from "node:assert/strict";

import { buildAppsNamespace } from "../src/features/app-engine/runtime/apps/app-apps.js";

const wait = () => new Promise((resolve) => setTimeout(resolve, 5));

const build = (overrides = {}) => {
  const mounted = [];
  const unmounted = [];
  const apps = buildAppsNamespace({
    fromAppSlug: "stoneos-whiteboard",
    manifest: { opens_apps: ["stoneos-bookings"] },
    entitlementService: { getByParameters: async () => ({ result: [{ enabled: true }] }) },
    onOpenApp: async () => {},
    onMountEmbedded: (call) => {
      mounted.push(call);
      return { unmount: () => unmounted.push(call.slug) };
    },
    listApps: async () => [{ slug: "stoneos-bookings", name: "Bookings" }],
    ...overrides,
  });
  return { apps, mounted, unmounted };
};

test("mounts an allowed app in its container", async () => {
  const { apps, mounted, unmounted } = build();
  const handle = apps.mountEmbedded({ slug: "stoneos-bookings", input: { entity_id: "b1" }, container: {}, onState: () => {} });
  await wait();
  assert.equal(mounted.length, 1);
  handle.unmount();
  assert.deepEqual(unmounted, ["stoneos-bookings"]);
});

test("an app outside opens_apps is never mounted and reports no_access", async () => {
  const reports = [];
  const { apps, mounted } = build();
  apps.mountEmbedded({ slug: "stoneos-cases", container: {}, onState: (report) => reports.push(report) });
  await wait();
  assert.equal(mounted.length, 0);
  assert.equal(reports[0].sync_state, "no_access");
});

test("unmounting before the checks end cancels the mount", async () => {
  const { apps, mounted } = build();
  apps.mountEmbedded({ slug: "stoneos-bookings", container: {} }).unmount();
  await wait();
  assert.equal(mounted.length, 0);
});
