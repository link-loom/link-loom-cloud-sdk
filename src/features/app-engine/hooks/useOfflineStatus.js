import { useEffect, useState } from "react";

const EMPTY_STATUS = { state: "synced", online: true, persistent: false, pending: 0, failed: 0, lastSyncAt: null, nextRetryAt: null, attempts: 0, failures: [] };

// The status of an offline store (`createOfflineStore`) as React state, for the app's connection badge.
export default function useOfflineStatus(offlineStore) {
  const [status, setStatus] = useState(() => offlineStore?.status() || EMPTY_STATUS);

  useEffect(() => {
    if (!offlineStore) {
      return undefined;
    }

    setStatus(offlineStore.status());
    const unsubscribe = offlineStore.onStatusChange(setStatus);
    const refresh = () => setStatus(offlineStore.status());
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);

    return () => {
      unsubscribe();
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, [offlineStore]);

  return status;
}
