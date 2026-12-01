import { test } from "node:test";
import assert from "node:assert/strict";

import { APP_STORE_LABELS, LAUNCHPAD_LABELS } from "../src/components/app-engine/defaults/launchpad.defaults.js";
import {
  APP_STORE_LABELS_ES,
  APP_STORE_LABELS_ZH,
  LAUNCHPAD_LABELS_ES,
  LAUNCHPAD_LABELS_ZH,
  appStoreLabels,
  launchpadLabels,
} from "../src/components/app-engine/defaults/launchpad.labels.js";
import { LABEL_LANGUAGES, labelLanguageOf } from "../src/components/app-engine/defaults/label-locale.js";

const shapeOf = (tree, prefix = "") =>
  Object.entries(tree).flatMap(([key, value]) =>
    value && typeof value === "object" && !Array.isArray(value) ? shapeOf(value, `${prefix}${key}.`) : [`${prefix}${key}:${typeof value}`]
  );

test("the Spanish launchpad copy covers every English key with the same kind of value", () => {
  const missing = shapeOf(LAUNCHPAD_LABELS).filter((entry) => !shapeOf(LAUNCHPAD_LABELS_ES).includes(entry));
  assert.deepEqual(missing, []);
});

test("the Spanish App Store copy covers every English key with the same kind of value", () => {
  const missing = shapeOf(APP_STORE_LABELS).filter((entry) => !shapeOf(APP_STORE_LABELS_ES).includes(entry));
  assert.deepEqual(missing, []);
});

test("labels by locale fall back to English", () => {
  assert.equal(launchpadLabels("es"), LAUNCHPAD_LABELS_ES);
  assert.equal(appStoreLabels("fr"), APP_STORE_LABELS);
  assert.equal(launchpadLabels().myApps, "My apps");
});

// Every text of a label tree, with the functions called on sample arguments.
const textsOf = (tree) =>
  Object.values(tree).flatMap((value) => {
    if (typeof value === "function") return [String(value(...Array.from({ length: value.length }, (_, index) => (index === 0 ? 2 : 5))))];
    if (value && typeof value === "object") return textsOf(value);
    return [value];
  });

test("the Simplified Chinese launchpad copy covers every English key with the same kind of value", () => {
  const missing = shapeOf(LAUNCHPAD_LABELS).filter((entry) => !shapeOf(LAUNCHPAD_LABELS_ZH).includes(entry));
  assert.deepEqual(missing, []);
});

test("the Simplified Chinese launchpad copy has the same keys as the Spanish one", () => {
  assert.deepEqual(shapeOf(LAUNCHPAD_LABELS_ZH).sort(), shapeOf(LAUNCHPAD_LABELS_ES).sort());
});

test("the Simplified Chinese App Store copy covers every English key with the same kind of value", () => {
  const missing = shapeOf(APP_STORE_LABELS).filter((entry) => !shapeOf(APP_STORE_LABELS_ZH).includes(entry));
  assert.deepEqual(missing, []);
});

test("the Simplified Chinese copy has no empty text and keeps half-width punctuation out", () => {
  for (const text of [...textsOf(LAUNCHPAD_LABELS_ZH), ...textsOf(APP_STORE_LABELS_ZH)]) {
    assert.ok(typeof text === "string" && text.trim().length > 0, text);
    assert.ok(!/[,?!;:]|\.\s|\.$/.test(text), `half-width punctuation in “${text}”`);
  }
});

test("any zh tag reads the Simplified Chinese copy", () => {
  for (const locale of ["zh", "zh-CN", "zh-Hans", "zh_CN", "ZH-cn"]) {
    assert.equal(launchpadLabels(locale), LAUNCHPAD_LABELS_ZH, locale);
    assert.equal(appStoreLabels(locale), APP_STORE_LABELS_ZH, locale);
  }

  assert.equal(launchpadLabels("zh-CN").myApps, "我的应用");
  assert.equal(launchpadLabels("zh-CN").appStore, "应用商店");
  assert.equal(appStoreLabels("zh").detail.supportLink, "帮助中心");
});

test("a regional tag reads its language, and an unshipped one reads English", () => {
  assert.equal(launchpadLabels("es-CO"), LAUNCHPAD_LABELS_ES);
  assert.equal(appStoreLabels("pt-BR"), APP_STORE_LABELS);
  assert.equal(launchpadLabels(null), LAUNCHPAD_LABELS);
});

test("labelLanguageOf names the shipped language of a tag", () => {
  assert.deepEqual(LABEL_LANGUAGES, ["en", "es", "zh"]);
  assert.equal(labelLanguageOf("zh-Hans-CN"), "zh");
  assert.equal(labelLanguageOf("es_CO"), "es");
  assert.equal(labelLanguageOf("fr"), "en");
  assert.equal(labelLanguageOf(undefined), "en");
});
