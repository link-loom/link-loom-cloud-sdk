import React, { createContext, useContext, useMemo } from "react";

import { resolveTerm, resolveTermTokens } from "./terms.resolver";

const EMPTY_TERMS = Object.freeze({ terms: {}, revision: 0, lang: "en" });

const TermsContext = createContext(null);

/**
 * Gives a subtree the effective vocabulary (`{ terms, revision, lang }` as `AppEngineAppTermService.effective`
 * returns it). Without the provider the hooks fall back to the text of the app, never throw.
 */
function TermsProvider({ terms, revision, lang, children }) {
  const value = useMemo(
    () => ({ terms: terms || EMPTY_TERMS.terms, revision: revision ?? EMPTY_TERMS.revision, lang: lang || EMPTY_TERMS.lang }),
    [terms, revision, lang],
  );
  return <TermsContext.Provider value={value}>{children}</TermsContext.Provider>;
}

function useTerms() {
  const current = useContext(TermsContext) || EMPTY_TERMS;
  return useMemo(
    () => ({
      revision: current.revision,
      t: (key, options = {}) => resolveTerm(current.terms, key, { ...options, lang: current.lang }),
      tx: (text, options = {}) => resolveTermTokens(text, current.terms, { ...options, lang: current.lang }),
    }),
    [current],
  );
}

function useTerm(key, { count, article, fallback } = {}) {
  const current = useContext(TermsContext) || EMPTY_TERMS;
  return resolveTerm(current.terms, key, { count, article, fallback, lang: current.lang });
}

export { TermsProvider, useTerm, useTerms };
