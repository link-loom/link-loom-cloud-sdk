import { io } from "socket.io-client";

export const COLLAB_NAMESPACE = "/collab";

export const COLLAB_EVENTS = {
  join: "collab::join",
  joined: "collab::joined",
  update: "collab::update",
  awareness: "collab::awareness",
  sync: "collab::sync",
  leave: "collab::leave",
  error: "collab::error",
  peerJoined: "collab::peer-joined",
  peerLeft: "collab::peer-left",
};

export const BOARD_NAMESPACE = "/board";

export const COLLAB_ROLES = { editor: "editor", spectator: "spectator" };

const BINARY_CHUNK = 0x8000;

// Yjs updates travel as base64; these helpers keep callers working with Uint8Array.
export const encodeUpdate = (bytes) => {
  let binary = "";
  for (let index = 0; index < bytes.length; index += BINARY_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(index, index + BINARY_CHUNK));
  }
  return btoa(binary);
};

export const decodeUpdate = (encoded) => Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));

export const buildRoomId = ({ organizationId, appSlug, collection, id }) => `${organizationId}:${appSlug}:${collection}:${id}`;

const defaultSocketFactory = (url, options) => io(url, options);

/**
 * `sdk.collab` — collaborative relay client (plataforma.md, Pieza 5).
 *
 * `join({ collection, id })` opens a room for one record over the `/collab` socket.io namespace and
 * returns `{ send, sendAwareness, requestSync, onUpdate, onAwareness, onSync, onPeers, onError, peers,
 * self, isPersister, leave }`. It re-joins on every reconnect (the relay replays its buffer and the app
 * completes the rest with `requestSync(stateVector)`). The relay does not understand Yjs: updates are
 * `Uint8Array` here and base64 on the wire. Persistence (incremental log and compaction into Storage)
 * belongs to the app; `isPersister()` is true for the editor with the smallest peer id.
 */
export const buildCollabNamespace = ({ appSlug, getBaseUrl, getParams, socketFactory = defaultSocketFactory }) => ({
  // `/board` relay of the whiteboard (plan section 6.5): hands the app a socket.io socket already
  // authorized with the app session. The relay protocol (sync, awareness, summon) belongs to the app;
  // reconnection with exponential backoff is configured here.
  openBoard: ({ recordId }) => {
    if (!recordId) {
      throw new Error("collab.openBoard requires a recordId");
    }

    return socketFactory(`${getBaseUrl().replace(/\/$/, "")}${BOARD_NAMESPACE}`, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
      auth: (deliver) => {
        const current = getParams();
        deliver({
          access_token: current.access_token,
          app_session_id: current.app_session_id,
          organization_id: current.organization_id,
          record_id: recordId,
        });
      },
    });
  },

  join: async ({ collection, id }) => {
    if (!collection || !id) {
      throw new Error("collab.join requires a collection and an id");
    }

    const params = getParams();
    const room = buildRoomId({ organizationId: params.organization_id, appSlug, collection, id });
    const listeners = { update: new Set(), awareness: new Set(), sync: new Set(), peers: new Set(), error: new Set() };
    const peers = new Map();
    const state = { peerId: null, role: null, left: false };

    const socket = socketFactory(`${getBaseUrl().replace(/\/$/, "")}${COLLAB_NAMESPACE}`, {
      transports: ["websocket"],
      reconnection: true,
    });

    const emitToAll = (kind, payload) => listeners[kind].forEach((callback) => callback(payload));
    const listPeers = () => [...peers.entries()].map(([peerId, role]) => ({ peer_id: peerId, role }));
    const notifyPeers = () => emitToAll("peers", listPeers());
    const forThisRoom = (handler) => (message) => {
      if (message?.room !== room) return;
      handler(message);
    };

    const sendJoin = () => {
      const current = getParams();
      socket.emit(COLLAB_EVENTS.join, {
        room,
        app_slug: appSlug,
        access_token: current.access_token,
        organization_id: current.organization_id,
        app_session_id: current.app_session_id,
      });
    };

    socket.on("connect", sendJoin);
    socket.on(
      COLLAB_EVENTS.joined,
      forThisRoom((message) => {
        state.peerId = message.peer_id;
        state.role = message.role;
        peers.clear();
        message.peers.forEach((peer) => peers.set(peer.peer_id, peer.role));
        notifyPeers();
      }),
    );
    socket.on(
      COLLAB_EVENTS.update,
      forThisRoom((message) => emitToAll("update", { update: decodeUpdate(message.update), origin: message.origin })),
    );
    socket.on(
      COLLAB_EVENTS.awareness,
      forThisRoom((message) => emitToAll("awareness", { peerId: message.peer_id, state: message.state })),
    );
    socket.on(
      COLLAB_EVENTS.sync,
      forThisRoom((message) => emitToAll("sync", { peerId: message.peer_id, stateVector: message.state_vector })),
    );
    socket.on(
      COLLAB_EVENTS.peerJoined,
      forThisRoom((message) => {
        peers.set(message.peer_id, message.role);
        notifyPeers();
      }),
    );
    socket.on(
      COLLAB_EVENTS.peerLeft,
      forThisRoom((message) => {
        peers.delete(message.peer_id);
        emitToAll("awareness", { peerId: message.peer_id, state: null });
        notifyPeers();
      }),
    );
    socket.on(
      COLLAB_EVENTS.error,
      forThisRoom((message) => emitToAll("error", { errorCode: message.error_code })),
    );

    if (socket.connected) sendJoin();

    const subscribe = (kind) => (callback) => {
      listeners[kind].add(callback);
      return () => listeners[kind].delete(callback);
    };

    return {
      room,
      send: (update) => socket.emit(COLLAB_EVENTS.update, { room, update: encodeUpdate(update) }),
      sendAwareness: (awarenessState) => socket.emit(COLLAB_EVENTS.awareness, { room, state: awarenessState }),
      requestSync: (stateVector) => socket.emit(COLLAB_EVENTS.sync, { room, state_vector: stateVector }),
      onUpdate: subscribe("update"),
      onAwareness: subscribe("awareness"),
      onSync: subscribe("sync"),
      onPeers: subscribe("peers"),
      onError: subscribe("error"),
      peers: listPeers,
      self: () => ({ peerId: state.peerId, role: state.role }),
      isPersister: () => {
        if (state.role !== COLLAB_ROLES.editor) return false;
        const editors = [state.peerId, ...[...peers.entries()].filter(([, role]) => role === COLLAB_ROLES.editor).map(([peerId]) => peerId)];
        return editors.sort()[0] === state.peerId;
      },
      leave: () => {
        if (state.left) return;
        state.left = true;
        socket.emit(COLLAB_EVENTS.leave, { room });
        socket.close();
      },
    };
  },
});
