import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { buildAppsNamespace } from "../src/features/app-engine/runtime/apps/app-apps.js";

const hostSource = readFileSync(
  new URL("../src/components/app-engine/runtime/AppRuntimeHost.component.jsx", import.meta.url),
  "utf8",
);

const entitled = { getByParameters: async () => ({ result: [{ enabled: true }] }) };
const catalog = async () => [{ slug: "stoneos-reservas", name: "Reservas", icon: "event" }];

describe("AppRuntimeHost sdk.apps", () => {
  it("exposes sdk.apps built from the host props and the loaded manifest", () => {
    assert.match(hostSource, /apps: buildAppsNamespace\(\{/);
    assert.match(hostSource, /fromAppSlug: sessionData\.app_slug \|\| appSlug/);
    assert.match(hostSource, /fromLaunchMode: sessionData\.launch_mode \|\| launchMode/);
    assert.match(hostSource, /manifest: fullPayload\.app_version\?\.manifest/);
    assert.match(hostSource, /^\s+onOpenApp,$/m);
    assert.match(hostSource, /^\s+listApps,$/m);
  });

  it("keeps the existing sdk members and navigate as in-app routes only", () => {
    for (const member of ["session:", "input:", "identity:", "context:", "data:", "navigate:", "submitOutput:", "close:", "cancel:", "signals:"]) {
      assert.ok(hostSource.includes(`        ${member}`), member);
    }
    assert.match(hostSource, /navigate: \(path\) => \{\s+if \(onNavigate\) onNavigate\(path\);/);
  });

  it("without host callbacks open resolves not_allowed and never throws", async () => {
    const apps = buildAppsNamespace({ fromAppSlug: "origin", manifest: { opens_apps: ["stoneos-reservas"] }, entitlementService: entitled });
    assert.deepEqual(await apps.open({ slug: "stoneos-reservas" }), { opened: false, reason: "not_allowed" });
    assert.equal(await apps.canOpen("stoneos-reservas"), false);
    assert.deepEqual(await apps.list(), []);
  });

  it("forwards fromAppSlug, mode and the origin launch mode to the host", async () => {
    const calls = [];
    const apps = buildAppsNamespace({
      fromAppSlug: "origin",
      fromLaunchMode: "modal",
      manifest: { opens_apps: ["stoneos-reservas"] },
      entitlementService: entitled,
      onOpenApp: async (call) => calls.push(call),
      listApps: catalog,
    });
    assert.deepEqual(await apps.open({ slug: "stoneos-reservas", route: "/r/1", input: { id: "r1" } }), { opened: true });
    assert.deepEqual(calls, [
      { slug: "stoneos-reservas", route: "/r/1", input: { id: "r1" }, mode: "auto", fromAppSlug: "origin", fromLaunchMode: "modal" },
    ]);
  });
});
