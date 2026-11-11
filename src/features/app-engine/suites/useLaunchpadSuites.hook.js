import { useEffect, useMemo, useState } from "react";

import fetchAllPages from "../../../services/utils/fetchAllPages";
import { useAppEngineSDK } from "../context/AppEngineSDK.context";
import { useLaunchpadConfig } from "../launchpad/LaunchpadConfig.context";
import { localizeSuite, orderSuites } from "./suite.utils";

/**
 * The suites the launchpad groups installed apps by, in catalog order and in the reader's language.
 * A suite list that fails to load is not an error for the launchpad: it falls back to one flat grid.
 *
 * Must render under an `AppEngineSDKProvider`.
 */
export default function useLaunchpadSuites() {
  const { appSuiteService } = useAppEngineSDK();
  const { storeLabels } = useLaunchpadConfig();
  const [suites, setSuites] = useState([]);

  useEffect(() => {
    if (!appSuiteService) return undefined;

    let cancelled = false;

    fetchAllPages((params) => appSuiteService.getAll(params)).then((response) => {
      if (cancelled || !response?.success) return;
      setSuites(response.result.items);
    });

    return () => {
      cancelled = true;
    };
  }, [appSuiteService]);

  return useMemo(() => orderSuites(suites).map((suite) => localizeSuite(suite, storeLabels.locale)), [suites, storeLabels.locale]);
}
