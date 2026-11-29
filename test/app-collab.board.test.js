import { test } from "node:test";
import assert from "node:assert/strict";

import { BOARD_NAMESPACE, buildCollabNamespace } from "../src/features/app-engine/runtime/collab/app-collab.js";

test("openBoard opens the /board namespace authorized with the app session and reconnects", () => {
  const calls = [];
  const collab = buildCollabNamespace({
    appSlug: "stoneos-whiteboard",
    getBaseUrl: () => "http://localhost:3191/",
    getParams: () => ({ access_token: "token", app_session_id: "session", organization_id: "org-1" }),
    socketFactory: (...args) => {
      calls.push(args);
      return { id: "socket" };
    },
  });

  collab.openBoard({ recordId: "board-1" });

  const [url, options] = calls[0];
  assert.equal(url, `http://localhost:3191${BOARD_NAMESPACE}`);
  assert.equal(options.reconnection, true);
  assert.deepEqual(options.transports, ["websocket"]);

  const delivered = [];
  options.auth((payload) => delivered.push(payload));
  assert.deepEqual(delivered[0], { access_token: "token", app_session_id: "session", organization_id: "org-1", record_id: "board-1" });
});

test("openBoard requires a record", () => {
  const collab = buildCollabNamespace({ appSlug: "a", getBaseUrl: () => "", getParams: () => ({}), socketFactory: () => ({}) });
  assert.throws(() => collab.openBoard({}), /recordId/);
});
