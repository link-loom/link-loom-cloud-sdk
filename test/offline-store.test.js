import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  OFFLINE_STATES,
  computeBackoffDelay,
  createBackendSender,
  createOfflineStore,
  createOfflineStoreFromSdk,
} from "../src/features/app-engine/runtime/offline/offline-store.js";
import { createMemoryStorage, openOfflineStorage, clearAllOfflineData } from "../src/features/app-engine/runtime/offline/offline-storage.js";
import { RuntimeHttpError } from "../src/features/app-engine/runtime/shared/runtime-http.client.js";
import { createFakeIndexedDb } from "./support/fake-indexeddb.mjs";

const SCOPE = "vp-1:org-1:stoneos-pos";

// A clock and a timer queue the test drives by hand, and a connectivity target with the browser's events.
const createHarness = ({ online = true, sessionReady = true, respond = async () => ({ ok: true }), storage, indexedDB, scope = SCOPE } = {}) => {
  const state = { online, sessionReady, time: 1000 };
  const sent = [];
  const timers = [];
  const listeners = new Map();
  const target = {
    addEventListener: (name, listener) => listeners.set(name, listener),
    removeEventListener: (name) => listeners.delete(name),
  };
  const applied = [];
  const rejected = [];

  const store = createOfflineStore({
    scope,
    storage: indexedDB ? undefined : storage || createMemoryStorage(),
    indexedDB,
    send: async (request) => {
      sent.push(request);
      return respond(request, sent.length);
    },
    isOnline: () => state.online,
    isSessionReady: () => state.sessionReady,
    now: () => state.time,
    random: () => 0.5,
    timers: { set: (callback, delay) => timers.push({ callback, delay }) && timers.length, clear: (id) => (timers[id - 1] = null) },
    connectivityTarget: target,
    onApplied: (entry, result) => applied.push({ entry, result }),
    onRejected: (entry) => rejected.push(entry),
  });

  const fireTimer = async () => {
    const timer = timers.filter(Boolean).pop();
    timers.splice(timers.indexOf(timer), 1, null);
    timer.callback();
    await store.flush();
  };
  const emit = (name) => listeners.get(name)();
  const settled = async () => {
    await store.ready;
    await store.flush();
  };

  return { store, state, sent, timers, applied, rejected, fireTimer, emit, settled };
};

const networkFailure = () => new RuntimeHttpError({ network: true, message: "offline" });

describe("computeBackoffDelay", () => {
  const options = { baseMs: 1000, maxMs: 8000, factor: 2, jitter: 0.2 };

  it("doubles per attempt up to the ceiling", () => {
    const delays = [1, 2, 3, 4, 5].map((attempt) => computeBackoffDelay({ ...options, attempt }, () => 0.5));
    assert.deepEqual(delays, [1000, 2000, 4000, 8000, 8000]);
  });

  it("spreads the delay by the jitter on both sides", () => {
    assert.equal(computeBackoffDelay({ ...options, attempt: 1 }, () => 0), 800);
    assert.equal(computeBackoffDelay({ ...options, attempt: 1 }, () => 1), 1200);
  });
});

describe("offline store: snapshots", () => {
  it("keeps the last good read and answers with it when the network fails", async () => {
    const { store, state } = createHarness();
    state.time = 5000;

    const fresh = await store.readThrough("menu", async () => [{ id: "dish-1" }]);
    assert.deepEqual(fresh, { value: [{ id: "dish-1" }], source: "network", saved_at: 5000 });

    const offline = await store.readThrough("menu", async () => {
      throw networkFailure();
    });
    assert.deepEqual(offline, { value: [{ id: "dish-1" }], source: "snapshot", saved_at: 5000 });
  });

  it("throws the network error when there is no snapshot yet", async () => {
    const { store } = createHarness();
    await assert.rejects(
      store.readThrough("menu", async () => {
        throw networkFailure();
      }),
      { network: true },
    );
  });

  it("does not hide a rejection from the server behind an old snapshot", async () => {
    const { store } = createHarness();
    await store.saveSnapshot("menu", [1]);
    await assert.rejects(
      store.readThrough("menu", async () => {
        throw new RuntimeHttpError({ status: 403, message: "forbidden" });
      }),
      { status: 403 },
    );
  });
});

describe("offline store: outbox", () => {
  it("sends mutations in the order they were queued, each with its client id", async () => {
    const { store, sent, settled } = createHarness({ online: false });
    await store.enqueue({ path: "/sale", body: { total: 10 }, clientId: "sale-1" });
    await store.enqueue({ method: "PATCH", path: "/sale/sale-1", body: { tip: 2 }, clientId: "sale-2" });
    await store.enqueue({ method: "DELETE", path: "/sale/old", clientId: "sale-3" });
    assert.equal(sent.length, 0);

    await settled();
    assert.equal(store.status().state, OFFLINE_STATES.offline);
    assert.equal(store.status().pending, 3);
  });

  it("replays in order on reconnect and settles to synced", async () => {
    const { store, state, sent, emit, applied } = createHarness({ online: false });
    await store.enqueue({ path: "/sale", body: { total: 10 }, clientId: "sale-1" });
    await store.enqueue({ method: "PATCH", path: "/sale/sale-1", body: { tip: 2 }, clientId: "sale-2" });

    state.online = true;
    state.time = 9000;
    emit("online");
    await store.flush();

    assert.deepEqual(
      sent.map((request) => [request.method, request.path, request.client_id]),
      [
        ["POST", "/sale", "sale-1"],
        ["PATCH", "/sale/sale-1", "sale-2"],
      ],
    );
    assert.deepEqual(sent[0].body, { client_id: "sale-1", total: 10 });
    assert.equal(applied.length, 2);
    assert.deepEqual(store.status(), {
      state: OFFLINE_STATES.synced,
      online: true,
      persistent: false,
      pending: 0,
      failed: 0,
      lastSyncAt: 9000,
      nextRetryAt: null,
      attempts: 0,
      failures: [],
    });
  });

  it("queues a client id once, so a double tap does not post twice", async () => {
    const { store } = createHarness({ online: false });
    const first = await store.enqueue({ path: "/sale", body: { total: 10 }, clientId: "sale-1" });
    const second = await store.enqueue({ path: "/sale", body: { total: 10 }, clientId: "sale-1" });
    assert.equal(first.seq, second.seq);
    assert.equal(store.entries().length, 1);
  });

  it("generates a client id when the app gives none", async () => {
    const { store } = createHarness({ online: false });
    const entry = await store.enqueue({ path: "/sale", body: { total: 1 } });
    assert.match(entry.client_id, /^[0-9a-f-]{36}$/);
    assert.equal(entry.body.client_id, entry.client_id);
  });

  it("refuses verbs and paths the outbox cannot replay", async () => {
    const { store } = createHarness({ online: false });
    await assert.rejects(store.enqueue({ method: "GET", path: "/sale" }), TypeError);
    await assert.rejects(store.enqueue({ path: "" }), TypeError);
  });

  it("keeps the line and retries with backoff while the network fails, then resumes", async () => {
    const outcomes = [networkFailure(), networkFailure()];
    const { store, sent, timers, fireTimer, settled } = createHarness({
      respond: async () => {
        const failure = outcomes.shift();
        if (failure) {
          throw failure;
        }
        return { ok: true };
      },
    });
    await store.enqueue({ path: "/sale", body: { total: 1 }, clientId: "sale-1" });
    await store.enqueue({ path: "/sale", body: { total: 2 }, clientId: "sale-2" });
    await settled();

    assert.equal(store.status().state, OFFLINE_STATES.retrying);
    assert.equal(store.status().attempts, 1);
    assert.equal(sent.length, 1);
    assert.equal(timers.at(-1).delay, 1000);

    await fireTimer();
    assert.equal(store.status().attempts, 2);
    assert.equal(timers.at(-1).delay, 2000);
    assert.equal(store.status().nextRetryAt, 1000 + 2000);

    await fireTimer();
    assert.deepEqual(
      sent.map((request) => request.client_id),
      ["sale-1", "sale-1", "sale-1", "sale-2"],
    );
    assert.equal(store.status().state, OFFLINE_STATES.synced);
  });

  it("cuts the backoff short when the connection comes back", async () => {
    let failing = true;
    const { store, state, sent, emit, settled } = createHarness({
      respond: async () => {
        if (failing) {
          throw networkFailure();
        }
        return { ok: true };
      },
    });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-1" });
    await settled();
    assert.equal(store.status().state, OFFLINE_STATES.retrying);

    failing = false;
    state.online = true;
    emit("online");
    await store.flush();
    assert.equal(sent.length, 2);
    assert.equal(store.status().state, OFFLINE_STATES.synced);
    assert.equal(store.status().attempts, 0);
  });

  it("treats an expired token as a wait, not as a refusal", async () => {
    const { store, settled } = createHarness({
      respond: async () => {
        throw new RuntimeHttpError({ status: 401, message: "unauthorized" });
      },
    });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-1" });
    await settled();
    assert.equal(store.status().state, OFFLINE_STATES.retrying);
    assert.equal(store.status().pending, 1);
  });

  it("waits for a real app session before replaying", async () => {
    const { store, state, sent, timers, fireTimer } = createHarness({ sessionReady: false });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-1" });
    await store.flush();
    assert.equal(sent.length, 0);
    assert.equal(store.status().state, OFFLINE_STATES.retrying);
    assert.equal(timers.at(-1).delay, 1000);

    state.sessionReady = true;
    await fireTimer();
    assert.equal(sent.length, 1);
    assert.equal(store.status().state, OFFLINE_STATES.synced);
  });

  it("marks a refused mutation as failed and keeps sending the rest", async () => {
    const { store, sent, rejected, settled } = createHarness({
      respond: async (request) => {
        if (request.client_id === "sale-1") {
          throw new RuntimeHttpError({ status: 422, message: "Invalid total" });
        }
        return { ok: true };
      },
    });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-1", label: "Sale 0001" });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-2" });
    await settled();

    assert.equal(sent.length, 2);
    assert.equal(rejected.length, 1);
    const status = store.status();
    assert.equal(status.state, OFFLINE_STATES.attention);
    assert.equal(status.failed, 1);
    assert.equal(status.pending, 0);
    assert.deepEqual(status.failures, [
      { client_id: "sale-1", label: "Sale 0001", method: "POST", path: "/sale", status: 422, message: "Invalid total", at: 1000 },
    ]);
  });

  it("puts a failed mutation back in the line with retry and drops it with discard", async () => {
    let refuse = true;
    const { store, sent, settled } = createHarness({
      respond: async () => {
        if (refuse) {
          throw new RuntimeHttpError({ status: 409, message: "Conflict" });
        }
        return { ok: true };
      },
    });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-1" });
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-2" });
    await settled();
    assert.equal(store.status().failed, 2);

    refuse = false;
    assert.equal(await store.retry("sale-1"), true);
    await store.flush();
    assert.equal(sent.at(-1).client_id, "sale-1");
    assert.equal(store.status().failed, 1);

    assert.equal(await store.discard("sale-2"), true);
    assert.equal(store.status().state, OFFLINE_STATES.synced);
    assert.equal(await store.retry("missing"), false);
  });

  it("notifies listeners only when the status changes and stops after dispose", async () => {
    const { store, settled } = createHarness({ online: false });
    await store.ready;
    const seen = [];
    store.onStatusChange((status) => seen.push(status.pending));
    await store.enqueue({ path: "/sale", body: {}, clientId: "sale-1" });
    await settled();
    await store.flush();
    assert.deepEqual(seen, [1]);

    store.dispose();
    await store.discard("sale-1");
    assert.deepEqual(seen, [1]);
  });
});

describe("offline store: IndexedDB", () => {
  it("survives a reload: the queue and the snapshots come back from the database", async () => {
    const indexedDB = createFakeIndexedDb();
    const first = createHarness({ online: false, indexedDB });
    await first.store.enqueue({ path: "/sale", body: { total: 10 }, clientId: "sale-1" });
    await first.store.saveSnapshot("menu", [{ id: "dish-1" }]);
    first.store.dispose();

    const second = createHarness({ online: true, indexedDB });
    await second.settled();

    assert.equal(second.store.status().persistent, true);
    assert.deepEqual((await second.store.loadSnapshot("menu")).value, [{ id: "dish-1" }]);
    assert.deepEqual(
      second.sent.map((request) => request.client_id),
      ["sale-1"],
    );
    assert.equal(second.store.status().state, OFFLINE_STATES.synced);
  });

  it("keeps the sequence going after a reload, so the order holds", async () => {
    const indexedDB = createFakeIndexedDb();
    const first = createHarness({ online: false, indexedDB });
    await first.store.enqueue({ path: "/a", body: {}, clientId: "a" });
    first.store.dispose();

    const second = createHarness({ online: false, indexedDB });
    await second.store.enqueue({ path: "/b", body: {}, clientId: "b" });
    assert.deepEqual(
      second.store.entries().map((entry) => [entry.client_id, entry.seq]),
      [
        ["a", 1],
        ["b", 2],
      ],
    );
  });

  it("keeps people and organizations apart by scope", async () => {
    const indexedDB = createFakeIndexedDb();
    const owner = createHarness({ online: false, indexedDB, scope: "vp-1:org-1:stoneos-pos" });
    await owner.store.enqueue({ path: "/sale", body: {}, clientId: "sale-1" });

    const other = createHarness({ online: false, indexedDB, scope: "vp-2:org-1:stoneos-pos" });
    await other.store.ready;
    assert.equal(other.store.entries().length, 0);
  });

  it("falls back to memory when the browser has no IndexedDB, and says so", async () => {
    const storage = await openOfflineStorage({ name: SCOPE, indexedDB: null });
    assert.equal(storage.persistent, false);

    const refused = await openOfflineStorage({
      name: SCOPE,
      indexedDB: {
        open: () => {
          const request = {};
          queueMicrotask(() => request.onerror?.());
          return request;
        },
      },
    });
    assert.equal(refused.persistent, false);
  });

  it("clears every offline database on request", async () => {
    const indexedDB = createFakeIndexedDb();
    const { store } = createHarness({ online: false, indexedDB });
    await store.ready;
    assert.equal((await indexedDB.databases()).length, 1);

    await clearAllOfflineData({ indexedDB });
    assert.equal((await indexedDB.databases()).length, 0);
  });
});

describe("app runtime wiring", () => {
  const createBackend = () => {
    const calls = [];
    const record = (method) => async (path, body, options) => {
      calls.push({ method, path, body, headers: options?.headers });
      return { ok: true };
    };
    return { calls, backend: { post: record("POST"), patch: record("PATCH"), delete: record("DELETE") } };
  };

  it("sends through sdk.backend with the client id in a header", async () => {
    const { calls, backend } = createBackend();
    const send = createBackendSender(backend);
    await send({ method: "POST", path: "/sale", body: { total: 1 }, client_id: "sale-1" });
    await send({ method: "PATCH", path: "/sale/1", body: {}, client_id: "sale-2" });
    await send({ method: "DELETE", path: "/sale/1", body: undefined, client_id: "sale-3" });

    assert.deepEqual(
      calls.map((call) => [call.method, call.headers["x-client-id"]]),
      [
        ["POST", "sale-1"],
        ["PATCH", "sale-2"],
        ["DELETE", "sale-3"],
      ],
    );
  });

  it("builds the store of an app session and waits while the session is the offline one", async () => {
    const { calls, backend } = createBackend();
    const sdk = {
      backend,
      identity: { veripassIdentity: "vp-1", organizationId: "org-1" },
      session: { id: "offline-123", appSlug: "stoneos-pos" },
    };
    const store = createOfflineStoreFromSdk(sdk, { storage: createMemoryStorage(), connectivityTarget: null, isOnline: () => true });
    await store.enqueue({ path: "/sale", body: { total: 1 }, clientId: "sale-1" });
    await store.flush();
    assert.equal(calls.length, 0);

    sdk.session.id = "ses-9";
    store.dispose();
    const ready = createOfflineStoreFromSdk(sdk, { storage: createMemoryStorage(), connectivityTarget: null, isOnline: () => true });
    await ready.enqueue({ path: "/sale", body: { total: 1 }, clientId: "sale-1" });
    await ready.flush();
    assert.equal(calls.length, 1);
    ready.dispose();
  });

  it("needs sdk.backend", () => {
    assert.throws(() => createOfflineStoreFromSdk({ session: {} }), /sdk\.backend/);
  });
});
