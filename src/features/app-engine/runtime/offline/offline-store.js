// Offline helper for apps that talk to their own namespace (`sdk.backend`). The App Data Store has its
// own cache and outbox (`sdk.data`); this one is for everything else:
//   - snapshots: the last good answer of a read, kept in IndexedDB so the screen opens with no network;
//   - an ordered outbox of mutations, each with a client id the backend uses to apply it once;
//   - replay in order on reconnect, with exponential backoff, and a status the app can show.
//
//   const offline = createOfflineStoreFromSdk(sdk);
//   const { value, source } = await offline.readThrough('menu', () => sdk.backend.get('/menu/all'));
//   await offline.enqueue({ method: 'POST', path: '/sale', body: sale, label: 'Sale 0042' });
//   const status = useOfflineStatus(offline); // { state, pending, failed, lastSyncAt, ... }
import { isRetryableHttpError } from "../shared/runtime-http.client";
import { createUuid } from "../shared/runtime-ids";
import { OFFLINE_STORES, openOfflineStorage } from "./offline-storage";

export const OFFLINE_STATES = Object.freeze({
  synced: "synced",
  syncing: "syncing",
  offline: "offline",
  retrying: "retrying",
  attention: "attention",
});

export const OUTBOX_ENTRY_STATES = Object.freeze({ pending: "pending", failed: "failed" });

export const OFFLINE_CLIENT_ID_HEADER = "x-client-id";
export const OFFLINE_METHODS = Object.freeze(["POST", "PATCH", "DELETE"]);

export const DEFAULT_BACKOFF = Object.freeze({ baseMs: 1000, maxMs: 60000, factor: 2, jitter: 0.2 });

const META_KEY = "state";
const UNAUTHORIZED = 401;

export const computeBackoffDelay = ({ attempt, baseMs, maxMs, factor, jitter }, random = Math.random) => {
  const exponential = Math.min(maxMs, baseMs * factor ** Math.max(0, attempt - 1));
  const spread = exponential * jitter * (random() * 2 - 1);
  return Math.max(0, Math.round(exponential + spread));
};

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

// The backend finds the client id in the header and, for object bodies, in `client_id`.
const withClientId = (body, clientId) => {
  if (!isPlainObject(body)) {
    return body;
  }
  return { client_id: clientId, ...body };
};

const toFailure = (entry) => ({
  client_id: entry.client_id,
  label: entry.label,
  method: entry.method,
  path: entry.path,
  status: entry.last_error?.status ?? 0,
  message: entry.last_error?.message || null,
  at: entry.last_error?.at ?? null,
});

const defaultIsOnline = () => globalThis.navigator?.onLine !== false;

class OfflineStore {
  constructor({
    scope,
    send,
    isOnline = defaultIsOnline,
    isSessionReady = () => true,
    storage = null,
    indexedDB = globalThis.indexedDB,
    backoff = {},
    now = () => Date.now(),
    random = Math.random,
    timers = { set: (callback, delay) => setTimeout(callback, delay), clear: (timer) => clearTimeout(timer) },
    connectivityTarget = globalThis.window,
    onApplied = () => {},
    onRejected = () => {},
    autoStart = true,
  }) {
    if (!scope) {
      throw new Error("createOfflineStore needs a scope (identity, organization and app) to keep users apart");
    }
    if (typeof send !== "function") {
      throw new Error("createOfflineStore needs a send({ method, path, body, client_id }) function");
    }

    this._send = send;
    this._isOnline = isOnline;
    this._isSessionReady = isSessionReady;
    this._backoff = { ...DEFAULT_BACKOFF, ...backoff };
    this._now = now;
    this._random = random;
    this._timers = timers;
    this._connectivityTarget = connectivityTarget;
    this._onApplied = onApplied;
    this._onRejected = onRejected;
    this._listeners = new Set();
    this._entries = [];
    this._meta = { next_seq: 1, last_sync_at: null };
    this._attempts = 0;
    this._nextRetryAt = null;
    this._retryTimer = null;
    this._draining = null;
    this._rerun = false;
    this._disposed = false;
    this._lastEmitted = "";
    this._storage = storage;
    this._handleOnline = () => this.#reconnect();
    this._handleOffline = () => this.#emit();
    this.ready = this.#load(scope, indexedDB);
    if (autoStart) {
      this.start();
    }
  }

  async #load(scope, indexedDB) {
    this._storage = this._storage || (await openOfflineStorage({ name: scope, indexedDB }));
    this._entries = await this._storage.list(OFFLINE_STORES.outbox);
    this._meta = { ...this._meta, ...((await this._storage.get(OFFLINE_STORES.meta, META_KEY)) || {}) };
    this.#emit();
    if (this._entries.length) {
      this.flush();
    }
  }

  // ---- snapshots ---------------------------------------------------------------------------------

  async saveSnapshot(key, value) {
    await this.ready;
    const snapshot = { key, value, saved_at: this._now() };
    await this._storage.put(OFFLINE_STORES.snapshots, key, snapshot);
    return snapshot;
  }

  async loadSnapshot(key) {
    await this.ready;
    return this._storage.get(OFFLINE_STORES.snapshots, key);
  }

  async removeSnapshot(key) {
    await this.ready;
    await this._storage.delete(OFFLINE_STORES.snapshots, key);
  }

  // Network first; the snapshot answers only when the network fails. A rejection from the server
  // (4xx) is not an offline case and is thrown as it is.
  async readThrough(key, fetcher) {
    try {
      const value = await fetcher();
      const snapshot = await this.saveSnapshot(key, value);
      return { value, source: "network", saved_at: snapshot.saved_at };
    } catch (error) {
      if (!isRetryableHttpError(error)) {
        throw error;
      }
      const snapshot = await this.loadSnapshot(key);
      if (!snapshot) {
        throw error;
      }
      return { value: snapshot.value, source: "snapshot", saved_at: snapshot.saved_at };
    }
  }

  // ---- outbox ------------------------------------------------------------------------------------

  entries() {
    return this._entries.map((entry) => ({ ...entry }));
  }

  // Queues a mutation behind the ones already waiting and returns without touching the network. A
  // `clientId` the app already queued returns the queued entry, so a double tap cannot post twice.
  async enqueue({ method = "POST", path, body, label = null, clientId = null }) {
    await this.ready;
    const verb = String(method).toUpperCase();
    if (!OFFLINE_METHODS.includes(verb)) {
      throw new TypeError(`The outbox queues ${OFFLINE_METHODS.join(", ")} mutations, got: ${method}`);
    }
    if (typeof path !== "string" || !path) {
      throw new TypeError("The outbox needs the namespace path of the mutation, e.g. '/sale'");
    }

    const existing = clientId && this._entries.find((entry) => entry.client_id === clientId);
    if (existing) {
      return { ...existing };
    }

    const id = clientId || createUuid();
    const entry = {
      seq: this._meta.next_seq,
      client_id: id,
      method: verb,
      path,
      body: withClientId(body, id),
      label,
      created_at: this._now(),
      attempts: 0,
      state: OUTBOX_ENTRY_STATES.pending,
      last_error: null,
    };

    this._meta = { ...this._meta, next_seq: entry.seq + 1 };
    await this._storage.put(OFFLINE_STORES.meta, META_KEY, this._meta);
    await this.#saveEntry(entry);
    this._entries = [...this._entries, entry];
    this.#emit();
    this.flush();
    return { ...entry };
  }

  async #saveEntry(entry) {
    await this._storage.put(OFFLINE_STORES.outbox, entry.seq, entry);
  }

  async #replaceEntry(entry) {
    await this.#saveEntry(entry);
    this._entries = this._entries.map((candidate) => (candidate.seq === entry.seq ? entry : candidate));
  }

  async #removeEntry(entry) {
    await this._storage.delete(OFFLINE_STORES.outbox, entry.seq);
    this._entries = this._entries.filter((candidate) => candidate.seq !== entry.seq);
  }

  // A failed entry goes back to the line, in its original position.
  async retry(clientId) {
    await this.ready;
    const entry = this._entries.find((candidate) => candidate.client_id === clientId);
    if (!entry || entry.state !== OUTBOX_ENTRY_STATES.failed) {
      return false;
    }
    await this.#replaceEntry({ ...entry, state: OUTBOX_ENTRY_STATES.pending, attempts: 0, last_error: null });
    this.#emit();
    this.flush();
    return true;
  }

  async discard(clientId) {
    await this.ready;
    const entry = this._entries.find((candidate) => candidate.client_id === clientId);
    if (!entry) {
      return false;
    }
    await this.#removeEntry(entry);
    this.#emit();
    return true;
  }

  // ---- replay ------------------------------------------------------------------------------------

  flush() {
    if (this._disposed) {
      return Promise.resolve();
    }
    if (this._draining) {
      this._rerun = true;
      return this._draining;
    }
    this._draining = this.#drainUntilQuiet().finally(() => {
      this._draining = null;
      this.#emit();
    });
    this.#emit();
    return this._draining;
  }

  // A flush asked for while a pass is ending (a reconnect, a new entry) must not be lost: the pass runs
  // again, unless it ended waiting on a backoff timer, which only a reconnect or the timer itself cuts short.
  async #drainUntilQuiet() {
    do {
      this._rerun = false;
      await this.#drain();
    } while (this._rerun && this._retryTimer === null && !this._disposed);
  }

  #nextPending() {
    return this._entries.find((entry) => entry.state === OUTBOX_ENTRY_STATES.pending) || null;
  }

  async #drain() {
    await this.ready;
    this.#clearRetryTimer();

    if (!this.#nextPending()) {
      return;
    }
    if (!this._isOnline()) {
      return;
    }
    if (!this._isSessionReady()) {
      this.#scheduleRetry(this._backoff.baseMs);
      return;
    }

    for (let entry = this.#nextPending(); entry; entry = this.#nextPending()) {
      const delivered = await this.#deliver(entry);
      if (!delivered) {
        this.#scheduleRetry(computeBackoffDelay({ ...this._backoff, attempt: this._attempts }, this._random));
        return;
      }
    }
  }

  // True when the entry left the line (applied or refused for good); false when it must wait.
  async #deliver(entry) {
    try {
      const result = await this._send({
        method: entry.method,
        path: entry.path,
        body: entry.body,
        client_id: entry.client_id,
      });
      await this.#removeEntry(entry);
      this._attempts = 0;
      this._meta = { ...this._meta, last_sync_at: this._now() };
      await this._storage.put(OFFLINE_STORES.meta, META_KEY, this._meta);
      await this._onApplied(entry, result);
      return true;
    } catch (error) {
      return this.#settleFailure(entry, error);
    }
  }

  async #settleFailure(entry, error) {
    const lastError = { status: error?.status ?? 0, message: error?.message || null, at: this._now() };
    const mustWait = isRetryableHttpError(error) || error?.status === UNAUTHORIZED;

    if (mustWait) {
      this._attempts += 1;
      await this.#replaceEntry({ ...entry, attempts: entry.attempts + 1, last_error: lastError });
      return false;
    }

    // Refused for good (validation, conflict, forbidden): it stays visible as failed and the rest of the
    // line keeps going, so one bad record never holds the register.
    const failed = { ...entry, attempts: entry.attempts + 1, state: OUTBOX_ENTRY_STATES.failed, last_error: lastError };
    await this.#replaceEntry(failed);
    await this._onRejected(failed, error);
    return true;
  }

  #scheduleRetry(delayMs) {
    if (this._disposed) {
      return;
    }
    this._nextRetryAt = this._now() + delayMs;
    this._retryTimer = this._timers.set(() => {
      this._retryTimer = null;
      this._nextRetryAt = null;
      this.flush();
    }, delayMs);
  }

  #clearRetryTimer() {
    if (this._retryTimer !== null) {
      this._timers.clear(this._retryTimer);
    }
    this._retryTimer = null;
    this._nextRetryAt = null;
  }

  #reconnect() {
    this._attempts = 0;
    this.#clearRetryTimer();
    this.flush();
  }

  start() {
    this._connectivityTarget?.addEventListener?.("online", this._handleOnline);
    this._connectivityTarget?.addEventListener?.("offline", this._handleOffline);
  }

  dispose() {
    this._disposed = true;
    this.#clearRetryTimer();
    this._connectivityTarget?.removeEventListener?.("online", this._handleOnline);
    this._connectivityTarget?.removeEventListener?.("offline", this._handleOffline);
    this._listeners.clear();
  }

  // ---- status ------------------------------------------------------------------------------------

  #state({ pending, failed }) {
    if (!this._isOnline()) {
      return OFFLINE_STATES.offline;
    }
    if (this._draining) {
      return OFFLINE_STATES.syncing;
    }
    if (this._retryTimer !== null) {
      return OFFLINE_STATES.retrying;
    }
    if (failed > 0 && pending === 0) {
      return OFFLINE_STATES.attention;
    }
    return OFFLINE_STATES.synced;
  }

  // What the app shows: `state` is one of OFFLINE_STATES; `pending` entries wait to go out, `failed` ones were
  // refused by the server and need a person (`failures` says which, `retry`/`discard` act on them).
  status() {
    const failures = this._entries.filter((entry) => entry.state === OUTBOX_ENTRY_STATES.failed);
    const pending = this._entries.length - failures.length;
    const counts = { pending, failed: failures.length };

    return {
      state: this.#state(counts),
      online: this._isOnline(),
      persistent: Boolean(this._storage?.persistent),
      pending: counts.pending,
      failed: counts.failed,
      lastSyncAt: this._meta.last_sync_at,
      nextRetryAt: this._nextRetryAt,
      attempts: this._attempts,
      failures: failures.map(toFailure),
    };
  }

  onStatusChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  #emit() {
    const status = this.status();
    const signature = JSON.stringify(status);
    if (signature === this._lastEmitted) {
      return;
    }
    this._lastEmitted = signature;
    this._listeners.forEach((listener) => listener(status));
  }
}

export const createOfflineStore = (options) => new OfflineStore(options);

// `sdk.backend` carries the app session headers; the client id rides in its own header too.
export const createBackendSender =
  (backend) =>
  ({ method, path, body, client_id: clientId }) => {
    const options = { headers: { [OFFLINE_CLIENT_ID_HEADER]: clientId } };
    if (method === "POST") {
      return backend.post(path, body, options);
    }
    if (method === "PATCH") {
      return backend.patch(path, body, options);
    }
    return backend.delete(path, body, options);
  };

const OFFLINE_SESSION_PREFIX = "offline-";

// The store of an app runtime: scoped to the signed-in person, organization and app, sending through
// `sdk.backend`. An offline-opened session has no server id yet, so replay waits for the real one.
export const createOfflineStoreFromSdk = (sdk, options = {}) => {
  if (!sdk?.backend) {
    throw new Error("createOfflineStoreFromSdk needs sdk.backend: declare backend: { namespace } in the app definition");
  }

  const scope = [sdk.identity?.veripassIdentity || "anonymous", sdk.identity?.organizationId || "personal", sdk.session?.appSlug].join(":");

  return createOfflineStore({
    scope,
    send: createBackendSender(sdk.backend),
    isSessionReady: () => {
      const sessionId = sdk.session?.id;
      return Boolean(sessionId) && !String(sessionId).startsWith(OFFLINE_SESSION_PREFIX);
    },
    ...options,
  });
};
