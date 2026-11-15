import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { resolveIntegratorBrand } from "../src/components/app-engine/launchpad/integratorBrand.util.js";

const integrator = { slug: "stoneos-industry" };
const brand = { display_name: "Lakeview Supply Co.", logo_url: "https://cdn.test/logo.png", accent: "#1F3A8A" };

describe("resolveIntegratorBrand", () => {
  it("brands the integrator card with name, logo and accent", () => {
    assert.deepEqual(resolveIntegratorBrand(integrator, brand), brand);
  });

  it("gives no accent line when the accent is absent or not a hex", () => {
    assert.equal(resolveIntegratorBrand(integrator, { ...brand, accent: null }).accent, null);
    assert.equal(resolveIntegratorBrand(integrator, { ...brand, accent: "blue" }).accent, null);
  });

  it("leaves other apps and hosts without a brand untouched", () => {
    assert.equal(resolveIntegratorBrand({ slug: "stoneos-notes" }, brand), null);
    assert.equal(resolveIntegratorBrand(integrator, null), null);
  });
});
