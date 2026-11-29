export const APP_OPEN_REASONS = {
  notEntitled: "not_entitled",
  notFound: "not_found",
  notAllowed: "not_allowed",
  invalidRoute: "invalid_route",
};

export const APP_OPEN_MODES = {
  auto: "auto",
  fullscreen: "fullscreen",
  modal: "modal",
};

export const EMBEDDED_LAUNCH_MODE = "embedded";

export const APP_OPENED_EVENT = "platform.industry.app.opened";

const ABSOLUTE_URL = /^[a-z][a-z0-9+.-]*:/i;

// Port of the host `deepLinkTarget` rule: a route of the target app starts with one `/`, has no `//` and no scheme.
export const isValidAppRoute = (route) =>
  typeof route === "string" && route.startsWith("/") && !route.includes("//") && !ABSOLUTE_URL.test(route);

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

// JSON-safe: plain objects, arrays, strings, finite numbers, booleans and null; no functions, undefined or cycles.
export const isJsonSafeInput = (value, ancestors = []) => {
  if (value === null) return true;
  if (typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object") return false;
  if (ancestors.includes(value)) return false;

  const path = [...ancestors, value];
  if (Array.isArray(value)) return value.every((item) => isJsonSafeInput(item, path));
  if (!isPlainObject(value)) return false;

  return Object.values(value).every((item) => isJsonSafeInput(item, path));
};

const refuse = (reason) => ({ opened: false, reason });

const readOpensApps = (manifest) => (Array.isArray(manifest?.opens_apps) ? manifest.opens_apps : []);

const isEntitledAnswer = (response) => {
  const result = response?.result;
  const paged = Array.isArray(result?.items);
  const entries = paged ? result.items : Array.isArray(result) ? result : result ? [result] : [];
  return entries.some((entry) => entry?.enabled !== false);
};

/**
 * Builds `sdk.apps`. Never throws: every refusal resolves with a reason.
 * - fromLaunchMode: launch mode of the origin; with mode 'auto' the host escalates when it is not fullscreen.
 * - manifest: manifest of the origin app (`opens_apps` is the explicit allowlist).
 * - entitlementService: app-entitlement service (`getByParameters({ queryselector: 'app-slug', search })`).
 * - onOpenApp / listApps: host callbacks; without them the namespace refuses with `not_allowed`.
 * - onMountEmbedded: host callback that renders an app in a container in `embedded` mode; returns `{ unmount }`.
 * - emitEvent(name, payload): audit sink (the host sends it as a signal).
 */
export const buildAppsNamespace = ({ fromAppSlug, fromLaunchMode, manifest, entitlementService, onOpenApp, onMountEmbedded, listApps, emitEvent } = {}) => {
  const hasHost = typeof onOpenApp === "function" && typeof listApps === "function";

  const safeList = async () => {
    if (!hasHost) return [];
    try {
      const apps = await listApps();
      return Array.isArray(apps) ? apps : [];
    } catch {
      return [];
    }
  };

  const isEntitled = async (slug) => {
    try {
      return isEntitledAnswer(await entitlementService?.getByParameters({ queryselector: "app-slug", search: slug }));
    } catch {
      return false;
    }
  };

  const resolveRefusal = async (slug) => {
    if (!hasHost) return APP_OPEN_REASONS.notAllowed;
    if (typeof slug !== "string" || !slug) return APP_OPEN_REASONS.notFound;
    if (!readOpensApps(manifest).includes(slug)) return APP_OPEN_REASONS.notAllowed;

    // A host may list only the apps its organization can open, so entitlement is checked before "not found".
    if (!(await isEntitled(slug))) return APP_OPEN_REASONS.notEntitled;

    const apps = await safeList();
    if (!apps.some((app) => app?.slug === slug)) return APP_OPEN_REASONS.notFound;

    return null;
  };

  const audit = async (payload) => {
    try {
      await emitEvent?.(APP_OPENED_EVENT, payload);
    } catch {
      // Audit failure never blocks the navigation.
    }
  };

  const open = async ({ slug, route = "/", input = {}, mode = APP_OPEN_MODES.auto } = {}) => {
    try {
      if (!isValidAppRoute(route)) return refuse(APP_OPEN_REASONS.invalidRoute);
      if (!isPlainObject(input) || !isJsonSafeInput(input)) return refuse(APP_OPEN_REASONS.invalidRoute);
      if (!Object.values(APP_OPEN_MODES).includes(mode)) return refuse(APP_OPEN_REASONS.invalidRoute);

      const refusal = await resolveRefusal(slug);
      if (refusal) return refuse(refusal);

      await onOpenApp({ slug, route, input, mode, fromAppSlug, fromLaunchMode });
      await audit({ from_app: fromAppSlug, to_app: slug, route });
      return { opened: true };
    } catch {
      return refuse(APP_OPEN_REASONS.notAllowed);
    }
  };

  // The host paints an app of the `opens_apps` allowlist inside `container` in `embedded` mode (a whiteboard card).
  // The handle is synchronous so the caller can unmount before the checks end; `onState` receives what the
  // mounted app reports through `sdk.embedded.report`. A refusal leaves the container empty and reports `no_access`.
  const mountEmbedded = ({ slug, route = "/", block, input = {}, container, onState } = {}) => {
    let handle = null;
    let cancelled = false;
    const reportRefusal = () => {
      if (typeof onState === "function") onState({ sync_state: "no_access", snapshot: null });
    };

    const start = async () => {
      if (typeof onMountEmbedded !== "function" || !container) return reportRefusal();
      if (!isValidAppRoute(route) || !isPlainObject(input) || !isJsonSafeInput(input)) return reportRefusal();
      if (await resolveRefusal(slug)) return reportRefusal();
      if (cancelled) return;
      handle = onMountEmbedded({ slug, route, block, input, container, onState, fromAppSlug });
    };

    start().catch(reportRefusal);

    return {
      unmount: () => {
        cancelled = true;
        handle?.unmount?.();
        handle = null;
      },
    };
  };

  const canOpen = async (slug) => (await resolveRefusal(slug)) === null;

  const list = async () => {
    const apps = await safeList();
    const allowed = readOpensApps(manifest);
    const visible = apps.filter((app) => allowed.includes(app?.slug));
    return Promise.all(
      visible.map(async (app) => ({ slug: app.slug, name: app.name, icon: app.icon, entitled: await isEntitled(app.slug) })),
    );
  };

  return { open, canOpen, list, mountEmbedded };
};
