import { test } from "node:test";
import assert from "node:assert/strict";

import { BUSINESS_UNIT_HEADER, buildBusinessUnitHeaders } from "../src/features/app-engine/runtime/shared/business-unit.header.js";
import RuntimeHttpClient from "../src/features/app-engine/runtime/shared/runtime-http.client.js";
import { buildIdentityHeaders } from "../src/features/app-engine/runtime/identity/identity-session.js";

test("sends the active business unit id as header", () => {
  assert.equal(BUSINESS_UNIT_HEADER, "x-stoneos-business-unit");
  assert.deepEqual(buildBusinessUnitHeaders({ id: "bu-1", name: "Retail", brand: { name: "Lakeview" } }), { "x-stoneos-business-unit": "bu-1" });
});

test("sends nothing without an active business unit", () => {
  assert.deepEqual(buildBusinessUnitHeaders(undefined), {});
  assert.deepEqual(buildBusinessUnitHeaders(null), {});
  assert.deepEqual(buildBusinessUnitHeaders({ name: "No id" }), {});
  assert.deepEqual(buildBusinessUnitHeaders({ id: "  " }), {});
});

const requestWith = async (businessUnit) => {
  let sentHeaders;
  const client = new RuntimeHttpClient({
    baseUrl: "http://x",
    getHeaders: () => ({ ...buildIdentityHeaders({ token: "t" }), ...buildBusinessUnitHeaders(businessUnit.current) }),
    fetchImpl: async (_url, init) => {
      sentHeaders = init.headers;
      return { ok: true, status: 200, text: async () => "{}" };
    },
  });
  await client.request({ path: "/ping" });
  return sentHeaders;
};

test("requests carry the unit and follow a change of the unit", async () => {
  const businessUnit = { current: { id: "bu-1" } };
  assert.equal((await requestWith(businessUnit))[BUSINESS_UNIT_HEADER], "bu-1");
  businessUnit.current = { id: "bu-2" };
  assert.equal((await requestWith(businessUnit))[BUSINESS_UNIT_HEADER], "bu-2");
});

test("no regression without a unit: identity headers stay and no unit header is sent", async () => {
  const headers = await requestWith({ current: null });
  assert.equal(headers.Authorization, "Bearer t");
  assert.equal(BUSINESS_UNIT_HEADER in headers, false);
});
