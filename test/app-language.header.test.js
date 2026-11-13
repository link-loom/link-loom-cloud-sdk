import { test } from "node:test";
import assert from "node:assert/strict";

import { createLanguageHeaders } from "../src/features/app-engine/context/app-language.header.js";

test("sends the language the host page shows as Accept-Language", () => {
  globalThis.document = { documentElement: { lang: "es" } };

  assert.deepEqual(createLanguageHeaders(), { "Accept-Language": "es" });
});

test("sends nothing when no language is known", () => {
  globalThis.document = { documentElement: { lang: "" } };
  const navigatorBefore = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { value: undefined, configurable: true });

  assert.deepEqual(createLanguageHeaders(), {});

  if (navigatorBefore) Object.defineProperty(globalThis, "navigator", navigatorBefore);
});
