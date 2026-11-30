import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { RealtimeConnectionRegistry } from "../src/features/app-engine/runtime/realtime/realtime-connection.registry.js";
import AppRealtimeHub from "../src/features/app-engine/runtime/realtime/app-realtime.hub.js";

class FakeEventSource {
  static instances = [];

  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.listeners = new Map();
    FakeEventSource.instances.push(this);
  }

  addEventListener(name, listener) {
    if (!this.listeners.has(name)) {
      this.listeners.set(name, []);
    }
    this.listeners.get(name).push(listener);
  }

  open() {
    this.readyState = 1;
    this.onopen?.();
  }

  emit(name, data) {
    (this.listeners.get(name) || []).forEach((listener) => listener({ data: JSON.stringify(data) }));
  }

  close() {
    this.readyState = 2;
  }
}

const createRegistry = () => {
  FakeEventSource.instances = [];
  return new RealtimeConnectionRegistry({
    EventSourceImpl: FakeEventSource,
    timers: { setTimeout: () => 0, clearTimeout: () => {} },
    documentRef: null,
    windowRef: null,
  });
};

const createHub = (registry, sessionId, { token = "jwt-ana", organizationId = "org-alpha" } = {}) =>
  new AppRealtimeHub({
    baseUrl: "http://llc.test",
    registry,
    getParams: () => ({
      platform: "app",
      organization_id: organizationId,
      access_token: token,
      app_session_id: sessionId,
    }),
  });

const openSources = () => FakeEventSource.instances.filter((source) => source.readyState !== 2);

const query = (source) => new URL(source.url).searchParams;

describe("one Signals connection for the cards of a page", () => {
  it("keeps the connection of a single app session exactly as before", () => {
    const registry = createRegistry();
    const hub = createHub(registry, "ses-cases");
    hub.listen("app-data:stoneos-cases:case:cas-1", ["record.updated"], () => {});
    registry.reconcile();

    assert.equal(openSources().length, 1);
    const params = query(openSources()[0]);
    assert.equal(params.get("app_session_id"), "ses-cases");
    assert.equal(params.get("app_session_ids"), null);
    assert.equal(params.get("envelope"), null);
  });

  it("opens one connection for the app sessions of five cards and names every session", () => {
    const registry = createRegistry();
    const sessions = ["ses-e", "ses-a", "ses-c", "ses-b", "ses-d"];
    sessions.forEach((sessionId) => createHub(registry, sessionId).listen(`app-data:app-${sessionId}:item`, ["record.updated"], () => {}));
    registry.reconcile();

    assert.equal(openSources().length, 1);
    assert.equal(registry.openConnectionCount(), 1);
    const params = query(openSources()[0]);
    assert.equal(params.get("app_session_ids"), "ses-a,ses-b,ses-c,ses-d,ses-e");
    assert.equal(params.get("app_session_id"), null);
    assert.equal(params.get("envelope"), "channel");
    assert.equal(params.get("channels").split(",").length, 5);
  });

  it("delivers a labelled signal only to the card listening to its channel", () => {
    const registry = createRegistry();
    const received = { cases: [], bookings: [] };
    createHub(registry, "ses-cases").listen("app-data:stoneos-cases:case:cas-1", ["record.updated"], (payload) =>
      received.cases.push(payload),
    );
    createHub(registry, "ses-bookings").listen("app-data:stoneos-bookings:booking:bkg-1", ["record.updated"], (payload) =>
      received.bookings.push(payload),
    );
    registry.reconcile();

    const [source] = openSources();
    source.open();
    source.emit("record.updated", { channel: "app-data:stoneos-cases:case:cas-1", payload: { id: "cas-1" } });

    assert.deepEqual(received.cases, [{ id: "cas-1" }]);
    assert.deepEqual(received.bookings, []);
  });

  it("splits the sessions over lanes of at most 32", () => {
    const registry = createRegistry();
    for (let index = 0; index < 33; index += 1) {
      const sessionId = `ses-${String(index).padStart(2, "0")}`;
      createHub(registry, sessionId).listen(`app-data:app-${index}:item`, ["record.updated"], () => {});
    }
    registry.reconcile();

    const lanes = openSources().map((source) => query(source).get("app_session_ids").split(",").length);
    assert.deepEqual(lanes.sort((left, right) => left - right), [1, 32]);
  });

  it("keeps another identity or organization on its own connection", () => {
    const registry = createRegistry();
    createHub(registry, "ses-a").listen("app-data:app-a:item", ["record.updated"], () => {});
    createHub(registry, "ses-b").listen("app-data:app-b:item", ["record.updated"], () => {});
    createHub(registry, "ses-c", { organizationId: "org-beta" }).listen("app-data:app-c:item", ["record.updated"], () => {});
    registry.reconcile();

    assert.equal(openSources().length, 2);
  });

  it("replaces the connection when a card is added and lets the moved cards catch up", () => {
    const registry = createRegistry();
    let reconnects = 0;
    const first = createHub(registry, "ses-a");
    first.listen("app-data:app-a:item", ["record.updated"], () => {});
    first.onReconnect(() => {
      reconnects += 1;
    });
    registry.reconcile();
    openSources()[0].open();

    createHub(registry, "ses-b").listen("app-data:app-b:item", ["record.updated"], () => {});
    registry.reconcile();

    assert.equal(openSources().length, 1);
    assert.equal(query(openSources()[0]).get("app_session_ids"), "ses-a,ses-b");
    openSources()[0].open();
    assert.equal(reconnects, 1);
  });

  it("goes back to the single-session connection when the other cards leave", () => {
    const registry = createRegistry();
    createHub(registry, "ses-a").listen("app-data:app-a:item", ["record.updated"], () => {});
    const second = createHub(registry, "ses-b");
    second.listen("app-data:app-b:item", ["record.updated"], () => {});
    registry.reconcile();

    second.dispose();
    registry.reconcile();

    assert.equal(openSources().length, 1);
    assert.equal(query(openSources()[0]).get("app_session_id"), "ses-a");
  });
});
