// Editable vocabulary on the client. The host hands apps the effective map
// `{ [key]: { forms: { one, other }, gender?: 'm'|'f', locked?, package_forms? } }` and a `revision`.
// Copy carries tokens: `{{term:holder}}` (singular), `{{term:holder|plural}}`, `{{term:holder|article}}`
// (the article of the term, from its gender), `{{term:holder|locked}}` (never renamed: the package value),
// `{{term:holder|lower}}` (first letter in lower case, for mid-sentence use) and `{{term:holder|capitalize}}`.
// Agreement with the gender: one determiner per token (`article` el/la, `of` del/de la, `to` al/a la, `indefinite`
// un/una (en: a/an), `demonstrative` este/esta, `that` ese/esa, `all` todo/toda, `another` otro/otra, `none`
// ningún/ninguna) and, after the term, `adj:<masculine singular>` (`{{term:order|adj:cerrado}}` -> "cerrada").
// An app on an old SDK has no `sdk.terms`; a missing key never throws: the app text (or the key) is used.

const TERM_TOKEN = /\{\{\s*term:([A-Za-z0-9_.-]+)((?:\s*\|\s*[a-z]+(?::[a-zñáéíóú]+)?)*)\s*\}\}/g;

const TERM_MODIFIERS = Object.freeze({
  PLURAL: "plural",
  ARTICLE: "article",
  LOCKED: "locked",
  LOWER: "lower",
  CAPITALIZE: "capitalize",
  OF: "of",
  TO: "to",
  INDEFINITE: "indefinite",
  DEMONSTRATIVE: "demonstrative",
  THAT: "that",
  ALL: "all",
  ANOTHER: "another",
  NONE: "none",
  ADJECTIVE: "adj",
});

// Determiners that agree with the gender of the term. One kind per token; the kind is the modifier name.
// Gender-neutral languages of the table (en) repeat the same word for `m` and `f`.
const neutral = (one, other = one) => ({ m: { one, other }, f: { one, other } });
const DETERMINERS = Object.freeze({
  es: {
    [TERM_MODIFIERS.ARTICLE]: { m: { one: "el", other: "los" }, f: { one: "la", other: "las" } },
    [TERM_MODIFIERS.OF]: { m: { one: "del", other: "de los" }, f: { one: "de la", other: "de las" } },
    [TERM_MODIFIERS.TO]: { m: { one: "al", other: "a los" }, f: { one: "a la", other: "a las" } },
    [TERM_MODIFIERS.INDEFINITE]: { m: { one: "un", other: "unos" }, f: { one: "una", other: "unas" } },
    [TERM_MODIFIERS.DEMONSTRATIVE]: { m: { one: "este", other: "estos" }, f: { one: "esta", other: "estas" } },
    [TERM_MODIFIERS.THAT]: { m: { one: "ese", other: "esos" }, f: { one: "esa", other: "esas" } },
    [TERM_MODIFIERS.ALL]: { m: { one: "todo", other: "todos" }, f: { one: "toda", other: "todas" } },
    [TERM_MODIFIERS.ANOTHER]: { m: { one: "otro", other: "otros" }, f: { one: "otra", other: "otras" } },
    [TERM_MODIFIERS.NONE]: { m: { one: "ningún", other: "ningunos" }, f: { one: "ninguna", other: "ningunas" } },
  },
  en: {
    [TERM_MODIFIERS.ARTICLE]: neutral("the"),
    [TERM_MODIFIERS.OF]: neutral("of the"),
    [TERM_MODIFIERS.TO]: neutral("to the"),
    [TERM_MODIFIERS.DEMONSTRATIVE]: neutral("this", "these"),
    [TERM_MODIFIERS.THAT]: neutral("that", "those"),
    [TERM_MODIFIERS.ALL]: neutral("all"),
    [TERM_MODIFIERS.ANOTHER]: neutral("another", "other"),
    [TERM_MODIFIERS.NONE]: neutral("no"),
  },
});

const DETERMINER_KINDS = Object.freeze(Object.keys(DETERMINERS.es));
const ENGLISH_VOWEL_START = /^[aeiou]/i;
const ENGLISH_CONSONANT_SOUND = /^(uni|use|usu|util|eu|one|ubi)/i;
const ENGLISH_VOWEL_SOUND = /^(hour|honest|heir)/i;

const languageOf = (lang) => String(lang || "").split("-")[0];

const parseModifiers = (rawModifiers) =>
  new Set(
    String(rawModifiers || "")
      .split("|")
      .map((modifier) => modifier.trim())
      .filter(Boolean),
  );

const adjectiveOf = (modifiers) => {
  const prefix = `${TERM_MODIFIERS.ADJECTIVE}:`;
  const found = Array.from(modifiers).find((modifier) => modifier.startsWith(prefix));
  return found ? found.slice(prefix.length) : "";
};

const pickForm = (forms, isPlural) => {
  if (!forms || typeof forms !== "object") return "";
  const wanted = isPlural ? forms.other : forms.one;
  if (typeof wanted === "string" && wanted) return wanted;
  const alternative = isPlural ? forms.one : forms.other;
  return typeof alternative === "string" ? alternative : "";
};

const upperFirst = (word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word);
const lowerFirst = (word) => (word ? word.charAt(0).toLowerCase() + word.slice(1) : word);

const applyCase = (word, { lower, capitalize }) => {
  if (lower) return lowerFirst(word);
  if (capitalize) return upperFirst(word);
  return word;
};

// Spanish adjectives and participles are given in the masculine singular (nuevo, cerrado, azul, grande).
const agreeSpanishAdjective = (adjective, { gender, isPlural }) => {
  const isOEnding = adjective.endsWith("o");
  const base = isOEnding && gender === "f" ? `${adjective.slice(0, -1)}a` : adjective;
  if (!isPlural) return base;
  if (/[aeiou]$/i.test(base)) return `${base}s`;
  return base.endsWith("z") ? `${base.slice(0, -1)}ces` : `${base}es`;
};

const resolveDeterminer = ({ kind, gender, lang, isPlural, word }) => {
  if (!kind) return "";
  const language = languageOf(lang);
  if (kind === TERM_MODIFIERS.INDEFINITE && language === "en") {
    if (isPlural) return "";
    if (ENGLISH_VOWEL_SOUND.test(word)) return "an";
    if (ENGLISH_CONSONANT_SOUND.test(word)) return "a";
    return ENGLISH_VOWEL_START.test(word) ? "an" : "a";
  }
  const byGender = DETERMINERS[language]?.[kind]?.[language === "en" ? "m" : gender];
  if (!byGender) return "";
  return isPlural ? byGender.other : byGender.one;
};

const resolveAdjective = ({ adjective, gender, lang, isPlural }) => {
  if (!adjective) return "";
  if (languageOf(lang) !== "es" || !gender) return adjective;
  return agreeSpanishAdjective(adjective, { gender, isPlural });
};

/**
 * Resolves one term. `count` other than 1 selects the plural form. `determiner` (one of the determiner kinds:
 * article, of, to, indefinite, demonstrative, that, all, another, none) prefixes the word that agrees with the
 * gender; `article: true` is the short way to ask for the article. `adjective` (masculine singular) follows the
 * term in agreement. A locked term (flag on the entry or `locked`) uses the package value, never the owner's rename.
 * With a determiner, `capitalize` capitalizes the determiner (the term is lowered); without one it capitalizes the term.
 */
const resolveTerm = (terms, key, { count, plural, article, determiner, adjective, locked, lower, capitalize, lang, fallback } = {}) => {
  const entry = terms && typeof terms === "object" ? terms[key] : null;
  const isPlural = plural === true || (typeof count === "number" && count !== 1);
  const forms = entry && (locked || entry.locked) ? entry.package_forms || entry.forms : entry?.forms;
  const word = pickForm(forms, isPlural);
  const fallbackForms = fallback && typeof fallback === "object" ? fallback : null;
  const gender = entry?.gender || fallbackForms?.gender;
  const kind = determiner || (article ? TERM_MODIFIERS.ARTICLE : "");

  const baseWord = word || (fallbackForms ? pickForm(fallbackForms, isPlural) : typeof fallback === "string" ? fallback : "") || key;
  const determinerText = resolveDeterminer({ kind, gender, lang, isPlural, word: baseWord });
  const adjectiveText = resolveAdjective({ adjective, gender, lang, isPlural });
  const tail = adjectiveText ? ` ${adjectiveText}` : "";

  if (!determinerText) return `${applyCase(baseWord, { lower, capitalize })}${tail}`;
  if (capitalize) return `${upperFirst(determinerText)} ${lowerFirst(baseWord)}${tail}`;
  return `${determinerText} ${applyCase(baseWord, { lower, capitalize })}${tail}`;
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
      determiner: DETERMINER_KINDS.find((kind) => modifiers.has(kind)),
      adjective: adjectiveOf(modifiers),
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

export { TERM_MODIFIERS, DETERMINER_KINDS, resolveTerm, resolveTermTokens, listTermKeys, buildTermsNamespace, createTx };
