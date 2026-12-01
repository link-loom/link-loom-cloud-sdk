import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  BILLING_ACCESS_DEFAULTS,
  BILLING_ACCESS_TRANSLATIONS,
  BILLING_CENTER_DEFAULTS,
  BILLING_CENTER_TRANSLATIONS,
  BILLING_SUMMARY_DEFAULTS,
  BILLING_SUMMARY_TRANSLATIONS,
  localizeDefaults,
} from "../src/monetization/defaults/monetization.defaults.js";

const SETS = {
  BILLING_SUMMARY: [BILLING_SUMMARY_DEFAULTS, BILLING_SUMMARY_TRANSLATIONS],
  BILLING_CENTER: [BILLING_CENTER_DEFAULTS, BILLING_CENTER_TRANSLATIONS],
  BILLING_ACCESS: [BILLING_ACCESS_DEFAULTS, BILLING_ACCESS_TRANSLATIONS],
};

const placeholdersOf = (text) => (text.match(/\{[a-z]+\}/g) || []).sort();

describe("billing copy in Simplified Chinese", () => {
  for (const [name, [defaults, translations]] of Object.entries(SETS)) {
    it(`${name} translates every English key, none of them empty`, () => {
      assert.deepEqual(Object.keys(translations.zh).sort(), Object.keys(defaults).sort());

      for (const [key, text] of Object.entries(translations.zh)) {
        assert.ok(typeof text === "string" && text.trim().length > 0, key);
      }
    });

    it(`${name} keeps the placeholders of the English copy`, () => {
      for (const [key, text] of Object.entries(translations.zh)) {
        assert.deepEqual(placeholdersOf(text), placeholdersOf(defaults[key]), key);
      }
    });

    it(`${name} is read for any zh tag`, () => {
      for (const locale of ["zh", "zh-CN", "zh-Hans"]) {
        assert.deepEqual(localizeDefaults(defaults, translations, locale), { ...defaults, ...translations.zh }, locale);
      }
    });
  }
});
