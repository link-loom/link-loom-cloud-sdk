import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";

import { buildCollabNamespace, COLLAB_EVENTS, decodeUpdate, encodeUpdate } from "../src/features/app-engine/runtime/collab/app-collab.js";

const createFakeSocket = () => {
  const socket = new EventEmitter();
  socket.sent = [];
  socket.connected = false;
  socket.close = () => socket.sent.push({ event: "close" });
  socket.deliver = (event, payload) => EventEmitter.prototype.emit.call(socket, event, payload);
  socket.emit = (event, payload) => {
    socket.sent.push({ event, payload });
    return true;
  };
  return socket;
};

const build = () => {
  const socket = createFakeSocket();
  const collab = buildCollabNamespace({
    appSlug: "stoneos-whiteboard",
    getBaseUrl: () => "http://llc.local/",
    getParams: () => ({ organization_id: "org-1", access_token: "token", app_session_id: "ses-1" }),
    socketFactory: () => socket,
  });
  return { socket, collab };
};

const ROOM = "org-1:stoneos-whiteboard:boards:b1";

test("joins its room on connect and on every reconnect", async () => {
  const { socket, collab } = build();
  await collab.join({ collection: "boards", id: "b1" });
  socket.deliver("connect");
  socket.deliver("connect");
  const joins = socket.sent.filter((item) => item.event === COLLAB_EVENTS.join);
  assert.equal(joins.length, 2);
  assert.equal(joins[0].payload.room, ROOM);
  assert.equal(joins[0].payload.app_slug, "stoneos-whiteboard");
});

test("tracks peers, decodes updates and ignores other rooms", async () => {
  const { socket, collab } = build();
  const room = await collab.join({ collection: "boards", id: "b1" });
  const updates = [];
  room.onUpdate((message) => updates.push(message));

  socket.deliver(COLLAB_EVENTS.joined, { room: ROOM, peer_id: "peer-b", role: "editor", peers: [{ peer_id: "peer-a", role: "editor" }] });
  socket.deliver(COLLAB_EVENTS.update, { room: ROOM, update: encodeUpdate(new Uint8Array([1, 2, 3])), origin: "peer-a" });
  socket.deliver(COLLAB_EVENTS.update, { room: "other", update: encodeUpdate(new Uint8Array([9])), origin: "peer-a" });

  assert.deepEqual(room.self(), { peerId: "peer-b", role: "editor" });
  assert.equal(updates.length, 1);
  assert.deepEqual([...updates[0].update], [1, 2, 3]);
  assert.equal(room.isPersister(), false);

  socket.deliver(COLLAB_EVENTS.peerLeft, { room: ROOM, peer_id: "peer-a" });
  assert.equal(room.isPersister(), true);
});

test("a spectator is never the persister and leaving closes the socket once", async () => {
  const { socket, collab } = build();
  const room = await collab.join({ collection: "boards", id: "b1" });
  socket.deliver(COLLAB_EVENTS.joined, { room: ROOM, peer_id: "peer-a", role: "spectator", peers: [] });
  assert.equal(room.isPersister(), false);
  room.leave();
  room.leave();
  assert.equal(socket.sent.filter((item) => item.event === "close").length, 1);
});

test("encodes bytes to base64 and back", () => {
  const bytes = Uint8Array.from({ length: 70000 }, (_, index) => index % 251);
  assert.deepEqual(decodeUpdate(encodeUpdate(bytes)), bytes);
});

test("join requires a collection and an id", async () => {
  const { collab } = build();
  await assert.rejects(() => collab.join({ collection: "boards" }));
});
