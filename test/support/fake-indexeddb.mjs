// The slice of IndexedDB the offline storage uses (open, object stores, get/put/delete/getAll/clear inside a
// transaction), over Maps shared by name so a second `open` sees what the first wrote, like a reload would.
const settle = (request, work) => {
  queueMicrotask(() => {
    try {
      request.result = work();
      request.onsuccess?.();
    } catch (error) {
      request.error = error;
      request.onerror?.();
    }
  });
  return request;
};

const compare = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

export const createFakeIndexedDb = () => {
  const databases = new Map();

  const createObjectStoreApi = (data, transaction) => {
    const track = (work) => {
      transaction.pending += 1;
      const request = {};
      settle(request, work);
      const done = () => {
        transaction.pending -= 1;
        if (transaction.pending === 0) {
          queueMicrotask(() => transaction.oncomplete?.());
        }
      };
      queueMicrotask(() => queueMicrotask(done));
      return request;
    };

    return {
      get: (key) => track(() => data.get(key)),
      put: (value, key) => track(() => void data.set(key, structuredClone(value)) ?? key),
      delete: (key) => track(() => void data.delete(key)),
      clear: () => track(() => void data.clear()),
      getAll: () =>
        track(() =>
          [...data.entries()]
            .sort(([left], [right]) => compare(left, right))
            .map(([, value]) => structuredClone(value)),
        ),
    };
  };

  return {
    open(name) {
      const request = {};
      queueMicrotask(() => {
        const existing = databases.get(name);
        const stores = existing || new Map();
        databases.set(name, stores);

        const database = {
          objectStoreNames: { contains: (store) => stores.has(store) },
          createObjectStore: (store) => stores.set(store, new Map()),
          transaction(store) {
            const transaction = { pending: 0 };
            transaction.objectStore = () => createObjectStoreApi(stores.get(store), transaction);
            return transaction;
          },
          close() {},
        };

        request.result = database;
        if (!existing) {
          request.onupgradeneeded?.();
        }
        request.onsuccess?.();
      });
      return request;
    },
    async databases() {
      return [...databases.keys()].map((name) => ({ name }));
    },
    deleteDatabase(name) {
      const request = {};
      queueMicrotask(() => {
        databases.delete(name);
        request.onsuccess?.();
      });
      return request;
    },
  };
};
