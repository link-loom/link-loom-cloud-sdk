// Editable vocabulary on the client. The host hands apps the effective map
// `{ [key]: { forms: { one, other }, gender?: 'm'|'f', locked?, package_forms? } }` and a `revision`.
// Copy carries tokens: `{{term:holder}}` (singular), `{{term:holder|plural}}`, `{{term:holder|article}}`
// (the article of the term, from its gender), `{{term:holder|locked}}` (never renamed: the package value),
// `{{term:holder|lower}}` (first letter in lower case, for mid-sentence use) and `{{term:holder|capitalize}}`.
// An app on an old SDK has no `sdk.terms`; a missing key never throws: the app text (or the key) is used.

const TERM_TOKEN = /\{\{\s*term:([A-Za-z0-9_.-]+)((?:\s*\|\s*[a-z]+)*)\s*\}\}/g;

const TERM_MODIFIERS = Object.freeze({ PLURAL: "plural", ARTICLE: "article", LOCKED: "locked", LOWER: "lower", CAPITALIZE: "capitalize" });

const ARTICLES = Object.freeze({
  es: { m: { one: "el", other: "los" }, f: { one: "la", other: "las" } },
  en: { m: { one: "the", other: "the" }, f: { one: "the", other: "the" } },
});

const parseModifiers = (rawModifiers) =>
  new Set(
    String(rawModifiers || "")
      .split("|")
      .map((modifier) => modifier.trim())
      .filter(Boolean),
  );

const pickForm = (forms, isPlural) => {
  if (!forms || typeof forms !== "object") return "";
  const wanted = isPlural ? forms.other : forms.one;
  if (typeof wanted === "string" && wanted) return wanted;
  const alternative = isPlural ? forms.one : forms.other;
  return typeof alternative === "string" ? alternative : "";
};

const applyCase = (word, { lower, capitalize }) => {
  if (!word) return word;
  if (lower) return word.charAt(0).toLowerCase() + word.slice(1);
  if (capitalize) return word.charAt(0).toUpperCase() + word.slice(1);
  return word;
};

const resolveArticle = ({ entry, lang, isPlural }) => {
  const table = ARTICLES[String(lang || "").split("-")[0]];
  const byGender = table?.[entry?.gender];
  if (!byGender) return "";
  return isPlural ? byGender.other : byGender.one;
};

/**
 * Resolves one term. `count` other than 1 selects the plural form; `article` prefixes the article of the
 * gender. A locked term (flag on the entry or `locked`) uses the package value, never the owner's rename.
 */
const resolveTerm = (terms, key, { count, plural, article, locked, lower, capitalize, lang, fallback } = {}) => {
  const entry = terms && typeof terms === "object" ? terms[key] : null;
  const isPlural = plural === true || (typeof count === "number" && count !== 1);
  const forms = entry && (locked || entry.locked) ? entry.package_forms || entry.forms : entry?.forms;
  const word = pickForm(forms, isPlural);

  if (!word) {
    const fallbackForms = fallback && typeof fallback === "object" ? fallback : null;
    const fallbackWord = fallbackForms ? pickForm(fallbackForms, isPlural) : typeof fallback === "string" ? fallback : "";
    return applyCase(fallbackWord || key, { lower, capitalize });
  }

  const cased = applyCase(word, { lower, capitalize });
  if (!article) return cased;
  const articleText = resolveArticle({ entry, lang, isPlural });
  return articleText ? `${articleText} ${cased}` : cased;
};

/**
 * Replaces every `{{term:key|modifier}}` of a text. `fallbacks` (`{ key: 'text' | { one, other } }`) are the
 * words of the app itself, used when the key is not in the map (no provider, old host, unknown key).
 */
const resolveTermTokens = (text, terms, { count, lang, fallbacks } = {}) => {
  if (typeof text !== "string" || !text.includes("{{term:")) return text;
  return text.replace(TERM_TOKEN, (_match, key, rawModifiers) => {
    const modifiers = parseModifiers(rawModifiers);
    return resolveTerm(terms, key, {
      count,
      lang,
      plural: modifiers.has(TERM_MODIFIERS.PLURAL),
      article: modifiers.has(TERM_MODIFIERS.ARTICLE),
      locked: modifiers.has(TERM_MODIFIERS.LOCKED),
      lower: modifiers.has(TERM_MODIFIERS.LOWER),
      capitalize: modifiers.has(TERM_MODIFIERS.CAPITALIZE),
      fallback: fallbacks?.[key],
    });
  });
};

const listTermKeys = (text) => {
  if (typeof text !== "string") return [];
  return Array.from(new Set(Array.from(text.matchAll(TERM_TOKEN), (match) => match[1])));
};

/**
 * `sdk.terms` for an app: `t(key, { count, article, fallback })`, `tx(text, { count, fallbacks })`,
 * `revision` and `onChange(cb)`. `read()` returns `{ terms, revision, lang }` (always the latest);
 * `subscribe(cb)` returns the unsubscribe.
 */
const buildTermsNamespace = ({ read, subscribe }) => ({
  t: (key, { count, article, fallback } = {}) => {
    const { terms, lang } = read();
    return resolveTerm(terms, key, { count, article, lang, fallback });
  },
  tx: (text, { count, fallbacks } = {}) => {
    const { terms, lang } = read();
    return resolveTermTokens(text, terms, { count, lang, fallbacks });
  },
  get revision() {
    return read().revision;
  },
  onChange: (callback) => {
    if (typeof callback !== "function") return () => {};
    return subscribe(callback);
  },
});

/** A `tx()` that an app's i18n wraps: `createTx(sdk.terms)` -> `(text, options) => string` (identity on old hosts). */
const createTx = (termsNamespace) => (text, options) =>
  typeof termsNamespace?.tx === "function" ? termsNamespace.tx(text, options) : resolveTermTokens(text, null, options);

export { TERM_MODIFIERS, resolveTerm, resolveTermTokens, listTermKeys, buildTermsNamespace, createTx };
