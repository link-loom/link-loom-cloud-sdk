import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  NO_ANSWER,
  OPEN_DEADLINE_MS,
  isGatewayAnswer,
  isUnreachableAnswer,
  waitForOpenAnswer,
} from "../src/features/app-engine/runtime/offline/session-open.js";

describe("session open (what counts as no network when an app opens)", () => {
  it("waits 8 seconds for the open call before falling back", () => {
    assert.equal(OPEN_DEADLINE_MS, 8000);
  });

  it("treats a gateway 502, 503 or 504 as no network", () => {
    for (const status of [502, 503, 504]) {
      assert.equal(isUnreachableAnswer({ status, message: "Bad gateway" }), true);
    }
  });

  it("treats the page of a gateway, which is not an App Engine envelope, as no network", () => {
    assert.equal(isGatewayAnswer("<html><body>502 Bad Gateway</body></html>"), true);
    assert.equal(isUnreachableAnswer("<html>503</html>"), true);
  });

  it("treats a call that never reached the server as no network", () => {
    assert.equal(isUnreachableAnswer(undefined), true);
    assert.equal(isUnreachableAnswer(null), true);
  });

  it("keeps a real server answer as an answer", () => {
    assert.equal(isUnreachableAnswer({ status: 200, result: { session: { id: "ses-1" } } }), false);
    assert.equal(isUnreachableAnswer({ status: 403, error_code: "app_not_entitled" }), false);
    assert.equal(isUnreachableAnswer({ status: 500, message: "Failed" }), false);
  });

  it("returns the answer of a call that finishes inside the deadline", async () => {
    const response = await waitForOpenAnswer(Promise.resolve({ result: {} }), 50);
    assert.deepEqual(response, { result: {} });
  });

  it("gives up on a call with no answer after the deadline and leaves it running", async () => {
    let finishCall;
    const slowCall = new Promise((resolve) => {
      finishCall = resolve;
    });

    assert.equal(await waitForOpenAnswer(slowCall, 20), NO_ANSWER);

    finishCall({ result: { session: { id: "late" } } });
    assert.equal((await slowCall).result.session.id, "late");
  });

  it("passes on the failure of a call that rejects inside the deadline", async () => {
    await assert.rejects(waitForOpenAnswer(Promise.reject(new Error("boom")), 50), /boom/);
  });
});
