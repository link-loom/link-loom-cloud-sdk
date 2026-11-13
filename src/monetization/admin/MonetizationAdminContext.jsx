import React, { createContext, useContext, useMemo } from "react";

import { MONETIZATION_ADMIN_THEME } from "./monetization-admin.theme";
import { resolveAdminLabels } from "./monetization-admin.labels";

const DEFAULT_LOCALE = "en-US";

const goTo = (href) => {
  if (!href) {
    return;
  }

  window.location.assign(href);
};

const MonetizationAdminContext = createContext(null);

/**
 * Where the management screens go next. The host owns its route tree: it answers `getHref(target)` with
 * a link and `onNavigate(href, target)` with the navigation itself.
 *
 * Targets: `{ type: "overview" | "products" | "subscriptions" | "features" }`,
 * `{ type: "product", id, tab }` and `{ type: "plan", id, tab }`.
 */
const buildNavigation = ({ getHref, onNavigate }) => {
  const hrefFor = (target) => (typeof getHref === "function" ? getHref(target) || "" : "");
  const navigateTo = (target) => {
    const href = hrefFor(target);
    return typeof onNavigate === "function" ? onNavigate(href, target) : goTo(href);
  };

  const absoluteHrefFor = (target) => new URL(hrefFor(target), window.location.origin).href;

  return { hrefFor, navigateTo, absoluteHrefFor };
};

/**
 * Provides the services, copy, colors and formats the management screens need. Properties left out
 * are inherited from an enclosing provider, so a screen that embeds another passes nothing twice.
 */
export function MonetizationAdminProvider({
  services,
  labels,
  theme,
  locale,
  language,
  currency,
  minorUnits,
  getHref,
  onNavigate,
  actor,
  children,
}) {
  const parent = useContext(MonetizationAdminContext);

  const value = useMemo(() => {
    const resolvedLocale = locale || parent?.locale || DEFAULT_LOCALE;
    // The language of the copy is not the locale of the formats: a host may format with the region of its
    // organization while the reader asked for another language.
    const resolvedLanguage = String(language || parent?.language || resolvedLocale).slice(0, 2).toLowerCase();
    const resolvedGetHref = getHref || parent?.getHref;
    const resolvedOnNavigate = onNavigate || parent?.onNavigate;

    return {
      services: { ...(parent?.services || {}), ...(services || {}) },
      labels: labels || !parent ? resolveAdminLabels(resolvedLanguage, labels) : parent.labels,
      theme: { ...(parent?.theme || MONETIZATION_ADMIN_THEME), ...(theme || {}) },
      locale: resolvedLocale,
      language: resolvedLanguage,
      currency: currency || parent?.currency || "",
      minorUnits: Number.isFinite(minorUnits) ? minorUnits : parent?.minorUnits,
      actor: actor || parent?.actor || null,
      getHref: resolvedGetHref,
      onNavigate: resolvedOnNavigate,
      ...buildNavigation({ getHref: resolvedGetHref, onNavigate: resolvedOnNavigate }),
    };
  }, [services, labels, theme, locale, language, currency, minorUnits, getHref, onNavigate, actor, parent]);

  return <MonetizationAdminContext.Provider value={value}>{children}</MonetizationAdminContext.Provider>;
}

export function useMonetizationAdmin() {
  const context = useContext(MonetizationAdminContext);

  if (!context) {
    throw new Error("Monetization management components need the properties (services, labels, theme...) of their top-level component.");
  }

  return context;
}

/**
 * Turns a management component into one that takes the shared properties directly:
 * `services`, `labels`, `theme`, `locale`, `language`, `currency`, `minorUnits`, `getHref`, `onNavigate` and `actor`.
 */
export function withMonetizationAdmin(Component) {
  const shared = ["services", "labels", "theme", "locale", "currency", "minorUnits", "getHref", "onNavigate", "actor"];

  function WithMonetizationAdmin(props) {
    const providerProps = {};
    const componentProps = {};

    Object.keys(props).forEach((key) => {
      const target = shared.includes(key) ? providerProps : componentProps;
      target[key] = props[key];
    });

    return (
      <MonetizationAdminProvider {...providerProps}>
        <Component {...componentProps} />
      </MonetizationAdminProvider>
    );
  }

  WithMonetizationAdmin.displayName = `WithMonetizationAdmin(${Component.displayName || Component.name})`;
  return WithMonetizationAdmin;
}
