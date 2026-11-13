import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { fetchEntityCollection } from "../src/services/utils/entityServiceAdapter.js";
import { readFileSync } from "node:fs";
import HelpHint, { helpAdornment, helpHeader } from "../src/monetization/components/management/shared/HelpHint.component.jsx";
import SectionIntro from "../src/monetization/components/management/shared/SectionIntro.component.jsx";

describe("entityServiceAdapter", () => {
  it("passes direct filters through to the service instance", async () => {
    const received = [];
    const service = { getByParameters: async (parameters) => received.push(parameters) };

    await fetchEntityCollection({
      service,
      payload: { queryselector: "summary", search: "user-1", subject_type: "user", product: "prod-1" },
    });

    assert.equal(received[0].queryselector, "summary");
    assert.equal(received[0].search, "user-1");
    assert.equal(received[0].subject_type, "user");
    assert.equal(received[0].product, "prod-1");
    assert.equal(received[0].exclude_status, "deleted");
  });

  it("falls back to the search inside query", async () => {
    const received = [];
    const service = { getByParameters: async (parameters) => received.push(parameters) };

    await fetchEntityCollection({ service, payload: { query: { search: "plan" } } });

    assert.equal(received[0].search, "plan");
    assert.equal(received[0].queryselector, "all");
  });
});

describe("shared management helpers", () => {
  it("are exported from the package root", () => {
    const rootIndex = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
    ["SectionIntro", "HelpHint", "helpAdornment", "helpHeader"].forEach((name) => assert.match(rootIndex, new RegExp(`\\b${name}\\b`)));
    [HelpHint, helpAdornment, helpHeader, SectionIntro].forEach((helper) => assert.equal(typeof helper, "function"));
  });
});
