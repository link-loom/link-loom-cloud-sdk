import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  isOfflineSessionId,
  loadCachedAppBundle,
  storeAppBundle,
} from "../src/features/app-engine/runtime/offline/app-bundle.cache.js";

// CacheStorage and localStorage of a browser, enough for the bundle cache.
const createCacheStorage = () => {
  const caches = new Map();
  return {
    open: async (name) => {
      const entries = caches.get(name) || new Map();
      caches.set(name, entries);
      return {
        match: async (url) => (entries.has(url) ? new Response(entries.get(url)) : undefined),
        put: async (url, response) => void entries.set(url, await response.text()),
        delete: async (url) => entries.delete(url),
      };
    },
  };
};

const createLocalStorage = () => {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => void values.set(key, String(value)),
    removeItem: (key) => void values.delete(key),
  };
};

const openPayload = (versionId, code) => ({
  session: { id: "ses-1", app_version_id: versionId },
  app_version: { id: versionId, build_artifact: { "app.js": { content: code } } },
});

describe("app bundle cache (what opens an app with no network)", () => {
  const originals = {};

  beforeEach(() => {
    originals.caches = globalThis.caches;
    originals.localStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    globalThis.caches = createCacheStorage();
    Object.defineProperty(globalThis, "localStorage", { value: createLocalStorage(), configurable: true });
  });

  afterEach(() => {
    globalThis.caches = originals.caches;
    if (originals.localStorage) {
      Object.defineProperty(globalThis, "localStorage", originals.localStorage);
      return;
    }
    delete globalThis.localStorage;
  });

  it("returns the build artifact of the last version opened online", async () => {
    await storeAppBundle("stoneos-pos", openPayload("v1", "export default 1"));

    const cached = await loadCachedAppBundle("stoneos-pos");
    assert.equal(cached.app_version.build_artifact["app.js"].content, "export default 1");
  });

  it("replaces the previous version and keeps one bundle per app", async () => {
    await storeAppBundle("stoneos-pos", openPayload("v1", "one"));
    await storeAppBundle("stoneos-pos", openPayload("v2", "two"));

    assert.equal((await loadCachedAppBundle("stoneos-pos")).app_version.id, "v2");
    const cache = await globalThis.caches.open("stoneos-app-bundles");
    assert.equal(await cache.match("/__stoneos/app-bundles/v1"), undefined);
  });

  it("has nothing for an app that was never opened online", async () => {
    assert.equal(await loadCachedAppBundle("stoneos-jobs"), null);
  });

  it("recognizes the sessions the host opens without a server", () => {
    assert.equal(isOfflineSessionId("offline-1234"), true);
    assert.equal(isOfflineSessionId("ses-1"), false);
  });
});
