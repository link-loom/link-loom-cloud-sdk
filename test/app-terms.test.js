import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  resolveTerm,
  resolveTermTokens,
  listTermKeys,
  buildTermsNamespace,
  createTx,
} from "../src/features/app-engine/terms/terms.resolver.js";
import AppEngineAppTermService from "../src/services/app-engine/app-term/app-term.service.js";

const hostSource = readFileSync(
  new URL("../src/components/app-engine/runtime/AppRuntimeHost.component.jsx", import.meta.url),
  "utf8",
);

const terms = {
  holder: { forms: { one: "parcero", other: "parceros" }, gender: "m" },
  stay: { forms: { one: "estadía", other: "estadías" }, gender: "f" },
  invoice_party: { forms: { one: "parcero", other: "parceros" }, locked: true, package_forms: { one: "Cliente", other: "Clientes" } },
};

describe("term tokens", () => {
  it("resolves singular, plural and count", () => {
    assert.equal(resolveTermTokens("Nuevo {{term:holder}}", terms), "Nuevo parcero");
    assert.equal(resolveTermTokens("Lista de {{term:holder|plural}}", terms), "Lista de parceros");
    assert.equal(resolveTermTokens("{{term:holder}}", terms, { count: 3 }), "parceros");
    assert.equal(resolveTermTokens("{{term:holder}}", terms, { count: 1 }), "parcero");
  });

  it("adds only the article of the gender", () => {
    assert.equal(resolveTermTokens("{{term:holder|article}}", terms, { lang: "es" }), "el parcero");
    assert.equal(resolveTermTokens("{{term:stay|plural|article}}", terms, { lang: "es" }), "las estadías");
    assert.equal(resolveTermTokens("{{term:stay|article}}", terms, { lang: "xx" }), "estadía");
  });

  it("keeps locked terms on the package value", () => {
    assert.equal(resolveTermTokens("{{term:invoice_party}}", terms), "Cliente");
    assert.equal(resolveTermTokens("{{term:holder|locked}}", terms), "parcero");
  });

  it("falls back to the app text without error", () => {
    assert.equal(resolveTermTokens("{{term:unknown}}", terms, { fallbacks: { unknown: "guest" } }), "guest");
    assert.equal(resolveTermTokens("{{term:unknown|plural}}", terms, { fallbacks: { unknown: { one: "guest", other: "guests" } } }), "guests");
    assert.equal(resolveTermTokens("{{term:unknown}}", null), "unknown");
    assert.equal(resolveTerm(undefined, "holder"), "holder");
    assert.equal(resolveTermTokens("plain text", terms), "plain text");
    assert.deepEqual(listTermKeys("{{term:a}} y {{term:b|plural}} {{term:a}}"), ["a", "b"]);
  });

  it("createTx works without sdk.terms (old SDK)", () => {
    assert.equal(createTx(undefined)("Hola {{term:holder}}", { fallbacks: { holder: "guest" } }), "Hola guest");
    assert.equal(createTx(undefined)("Hola"), "Hola");
  });
});

describe("sdk.terms namespace", () => {
  const buildChannel = () => {
    const state = { terms, revision: 1, lang: "es" };
    const listeners = new Set();
    const namespace = buildTermsNamespace({
      read: () => state,
      subscribe: (callback) => {
        listeners.add(callback);
        return () => listeners.delete(callback);
      },
    });
    const bump = (next) => {
      Object.assign(state, next, { revision: state.revision + 1 });
      for (const listener of Array.from(listeners)) listener(state);
    };
    return { namespace, bump, listeners };
  };

  it("t, tx and revision read the latest map", () => {
    const { namespace, bump } = buildChannel();
    assert.equal(namespace.t("holder", { count: 2 }), "parceros");
    assert.equal(namespace.revision, 1);
    bump({ terms: { holder: { forms: { one: "socio", other: "socios" } } } });
    assert.equal(namespace.t("holder"), "socio");
    assert.equal(namespace.revision, 2);
  });

  it("onChange fires on a bump and the unsubscribe stops it", () => {
    const { namespace, bump, listeners } = buildChannel();
    const seen = [];
    const unsubscribe = namespace.onChange((host) => seen.push(host.revision));
    bump({});
    unsubscribe();
    bump({});
    assert.deepEqual(seen, [2]);
    assert.equal(listeners.size, 0);
    assert.equal(typeof namespace.onChange("nope"), "function");
  });
});

describe("AppRuntimeHost terms wiring", () => {
  it("injects sdk.terms and fires on a new revision", () => {
    assert.match(hostSource, /terms: buildTermsNamespace\(\{/);
    assert.match(hostSource, /previous\.revision === hostRevision/);
    assert.match(hostSource, /\[hostLocale, hostTimeZone, hostBusinessUnitId, hostRevision\]/);
  });

  it("freezes the host context including terms and revision", async () => {
    const match = hostSource.match(/const freezeHostContext = [\s\S]*?\n};\n/);
    const freezeHostContext = new Function(`${match[0]}; return freezeHostContext;`)();
    const frozen = freezeHostContext({ locale: "es", revision: 4, terms: { holder: { forms: { one: "parcero" } } }, capabilities: ["x"] });
    assert.equal(frozen.revision, 4);
    assert.equal(Object.isFrozen(frozen), true);
    assert.equal(Object.isFrozen(frozen.capabilities), true);
    assert.throws(() => {
      frozen.revision = 9;
    }, TypeError);
    assert.equal(frozen.revision, 4);
  });
});

describe("AppEngineAppTermService", () => {
  it("targets the term routes", () => {
    const service = new AppEngineAppTermService({ baseUrl: "http://x" });
    assert.equal(service.serviceEndpoints.effective, "/app-engine/term/effective");
    assert.equal(service.serviceEndpoints.override, "/app-engine/term/override");
    assert.equal(service.serviceEndpoints.undo, "/app-engine/term/undo");
    assert.equal(service.serviceEndpoints.usage, "/app-engine/term/usage");
    for (const method of ["effective", "override", "restore", "undo", "usage"]) assert.equal(typeof service[method], "function");
  });
});

describe("term case modifiers", () => {
  it("lowers or capitalizes the first letter, with fallbacks too", () => {
    const owner = { holder: { forms: { one: "Parcero", other: "Parceros" }, gender: "m" } };
    assert.equal(resolveTermTokens("el {{term:holder|lower}}", owner), "el parcero");
    assert.equal(resolveTermTokens("{{term:holder|plural|lower}}", owner), "parceros");
    assert.equal(resolveTermTokens("{{term:holder|capitalize}}", terms), "Parcero");
    assert.equal(resolveTermTokens("{{term:holder|article|lower}}", owner, { lang: "es" }), "el parcero");
    assert.equal(
      resolveTermTokens("{{term:order|lower}}", null, { fallbacks: { order: { one: "Order", other: "Orders" } } }),
      "order",
    );
  });
});
