// Storage behind `createOfflineStore`: IndexedDB when the browser has it (no 2 MB localStorage cap),
// memory otherwise. Both speak the same async interface over named object stores.
export const OFFLINE_STORES = Object.freeze({ snapshots: "snapshots", outbox: "outbox", meta: "meta" });
export const OFFLINE_DB_PREFIX = "stoneos-offline:";

const DB_VERSION = 1;

const cloneValue = (value) => (typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value)));

const compareKeys = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

export const createMemoryStorage = () => {
  const stores = new Map(Object.values(OFFLINE_STORES).map((name) => [name, new Map()]));

  return {
    persistent: false,
    async get(store, key) {
      const value = stores.get(store).get(key);
      return value === undefined ? null : cloneValue(value);
    },
    async put(store, key, value) {
      stores.get(store).set(key, cloneValue(value));
    },
    async delete(store, key) {
      stores.get(store).delete(key);
    },
    async list(store) {
      return [...stores.get(store).entries()].sort(([left], [right]) => compareKeys(left, right)).map(([, value]) => cloneValue(value));
    },
    async clear(store) {
      stores.get(store).clear();
    },
    async close() {},
  };
};

const requestToPromise = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const transactionDone = (transaction) =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });

const openDatabase = (indexedDB, name) =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(name, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      Object.values(OFFLINE_STORES).forEach((store) => {
        if (!database.objectStoreNames.contains(store)) {
          database.createObjectStore(store);
        }
      });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("IndexedDB is blocked by another tab"));
  });

export const createIndexedDbStorage = async ({ name, indexedDB = globalThis.indexedDB }) => {
  const database = await openDatabase(indexedDB, `${OFFLINE_DB_PREFIX}${name}`);

  const run = async (store, mode, work) => {
    const transaction = database.transaction(store, mode);
    const result = requestToPromise(work(transaction.objectStore(store)));
    await transactionDone(transaction);
    return result;
  };

  return {
    persistent: true,
    async get(store, key) {
      const value = await run(store, "readonly", (objectStore) => objectStore.get(key));
      return value === undefined ? null : value;
    },
    async put(store, key, value) {
      await run(store, "readwrite", (objectStore) => objectStore.put(value, key));
    },
    async delete(store, key) {
      await run(store, "readwrite", (objectStore) => objectStore.delete(key));
    },
    // Values in key order (IndexedDB sorts numbers and strings natively).
    async list(store) {
      return run(store, "readonly", (objectStore) => objectStore.getAll());
    },
    async clear(store) {
      await run(store, "readwrite", (objectStore) => objectStore.clear());
    },
    async close() {
      database.close();
    },
  };
};

// IndexedDB when it works; a browser that refuses it (private mode, blocked storage) falls back to
// memory, and `persistent: false` tells the app its queue will not survive a reload.
export const openOfflineStorage = async ({ name, indexedDB = globalThis.indexedDB }) => {
  if (!indexedDB) {
    return createMemoryStorage();
  }

  try {
    return await createIndexedDbStorage({ name, indexedDB });
  } catch {
    return createMemoryStorage();
  }
};

export const clearAllOfflineData = async ({ indexedDB = globalThis.indexedDB } = {}) => {
  if (!indexedDB?.databases) {
    return;
  }

  const databases = await indexedDB.databases();
  const owned = databases.filter((database) => database.name?.startsWith(OFFLINE_DB_PREFIX));
  await Promise.all(
    owned.map(
      (database) =>
        new Promise((resolve) => {
          const request = indexedDB.deleteDatabase(database.name);
          request.onsuccess = () => resolve();
          request.onerror = () => resolve();
          request.onblocked = () => resolve();
        }),
    ),
  );
};
