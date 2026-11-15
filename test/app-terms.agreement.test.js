import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { resolveTermTokens, listTermKeys } from "../src/features/app-engine/terms/terms.resolver.js";

const terms = {
  order: { forms: { one: "pedido", other: "pedidos" }, gender: "m" },
  stay: { forms: { one: "estadía", other: "estadías" }, gender: "f" },
  unit: { forms: { one: "unit", other: "units" } },
  apple: { forms: { one: "apple", other: "apples" } },
  loose: { forms: { one: "cosa", other: "cosas" } },
};
const es = (text, options = {}) => resolveTermTokens(text, terms, { lang: "es", ...options });
const en = (text, options = {}) => resolveTermTokens(text, terms, { lang: "en", ...options });

describe("term agreement: Spanish determiners", () => {
  it("gives the determiner of the gender, singular and plural", () => {
    assert.equal(es("{{term:order|indefinite}}"), "un pedido");
    assert.equal(es("{{term:stay|indefinite}}"), "una estadía");
    assert.equal(es("{{term:stay|plural|indefinite}}"), "unas estadías");
    assert.equal(es("{{term:order|demonstrative}}"), "este pedido");
    assert.equal(es("{{term:stay|that}}"), "esa estadía");
    assert.equal(es("{{term:order|plural|that}}"), "esos pedidos");
    assert.equal(es("{{term:order|all}}"), "todo pedido");
    assert.equal(es("{{term:stay|plural|all}}"), "todas estadías");
    assert.equal(es("{{term:order|another}}"), "otro pedido");
    assert.equal(es("{{term:stay|another}}"), "otra estadía");
    assert.equal(es("{{term:order|none}}"), "ningún pedido");
    assert.equal(es("{{term:stay|none}}"), "ninguna estadía");
  });

  it("contracts de and a before the masculine article only", () => {
    assert.equal(es("{{term:order|of}}"), "del pedido");
    assert.equal(es("{{term:stay|of}}"), "de la estadía");
    assert.equal(es("{{term:order|to}}"), "al pedido");
    assert.equal(es("{{term:stay|plural|to}}"), "a las estadías");
    assert.equal(es("{{term:order|plural|of}}"), "de los pedidos");
  });

  it("changes the word when the owner renames the term to the other gender", () => {
    const renamed = { order: { forms: { one: "comanda", other: "comandas" }, gender: "f" } };
    assert.equal(resolveTermTokens("{{term:order|indefinite|adj:cerrado}}", renamed, { lang: "es" }), "una comanda cerrada");
  });

  it("adds no determiner when the gender is unknown", () => {
    assert.equal(es("{{term:loose|indefinite}}"), "cosa");
  });

  it("uses the gender of the fallback of the app when the host sends no term", () => {
    const fallbacks = { ghost: { one: "casa", other: "casas", gender: "f" } };
    assert.equal(resolveTermTokens("{{term:ghost|indefinite}}", null, { lang: "es", fallbacks }), "una casa");
  });
});

describe("term agreement: adjectives and participles", () => {
  it("agrees in gender and number", () => {
    assert.equal(es("{{term:order|adj:nuevo}}"), "pedido nuevo");
    assert.equal(es("{{term:stay|adj:nuevo}}"), "estadía nueva");
    assert.equal(es("{{term:stay|plural|adj:cerrado}}"), "estadías cerradas");
    assert.equal(es("{{term:order|plural|adj:cerrado}}"), "pedidos cerrados");
  });

  it("keeps invariant endings and pluralizes them", () => {
    assert.equal(es("{{term:stay|adj:azul}}"), "estadía azul");
    assert.equal(es("{{term:stay|plural|adj:azul}}"), "estadías azules");
    assert.equal(es("{{term:order|plural|adj:capaz}}"), "pedidos capaces");
    assert.equal(es("{{term:order|plural|adj:grande}}"), "pedidos grandes");
  });

  it("composes with a determiner", () => {
    assert.equal(es("{{term:stay|indefinite|adj:nuevo}}"), "una estadía nueva");
  });

  it("leaves the adjective unchanged in English", () => {
    assert.equal(en("{{term:unit|adj:closed}}"), "unit closed");
  });

  it("lists the key of a token with an adjective", () => {
    assert.deepEqual(listTermKeys("{{term:stay|adj:nuevo}} y {{term:order|plural|of}}"), ["stay", "order"]);
  });
});

describe("term agreement: English", () => {
  it("chooses a or an before the word", () => {
    assert.equal(en("{{term:unit|indefinite}}"), "a unit");
    assert.equal(en("{{term:apple|indefinite}}"), "an apple");
    assert.equal(en("{{term:apple|plural|indefinite}}"), "apples");
  });

  it("gives the neutral determiners", () => {
    assert.equal(en("{{term:unit|of}}"), "of the unit");
    assert.equal(en("{{term:unit|demonstrative}}"), "this unit");
    assert.equal(en("{{term:unit|plural|that}}"), "those units");
    assert.equal(en("{{term:unit|another}}"), "another unit");
    assert.equal(en("{{term:unit|none}}"), "no unit");
  });
});

describe("term agreement: case", () => {
  it("capitalizes the determiner and lowers the term at the start of a sentence", () => {
    assert.equal(es("{{term:stay|demonstrative|capitalize}} cambió."), "Esta estadía cambió.");
    assert.equal(es("{{term:order|article|capitalize}} cambió."), "El pedido cambió.");
    assert.equal(en("{{term:apple|indefinite|capitalize}}"), "An apple");
  });

  it("lowers the term in the middle of a sentence", () => {
    assert.equal(es("Crear {{term:stay|indefinite|lower}}"), "Crear una estadía");
  });

  it("capitalizes the term when there is no determiner", () => {
    assert.equal(es("{{term:stay|capitalize}}"), "Estadía");
  });
});
