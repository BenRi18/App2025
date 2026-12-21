// FrontEnd/services/socket.js
// Socket.io client singleton — one connection for the whole app lifetime.
//
// Usage:
//   import { connectSocket, getSocket, disconnectSocket } from "../services/socket";
//   connectSocket();                           // call after login / on restore
//   const socket = getSocket();
//   socket.emit("join_match", matchId);
//   socket.on("message", handler);
//   disconnectSocket();                        // call on logout

import { io } from "socket.io-client";
import { API_URL } from "./api";
import { getSecure } from "./secureStore";

let _socket = null;

/**
 * @param fallbackToken optional — used only if secure storage has no token
 *                      yet. Callers no longer need to pass anything; the
 *                      socket reads the live token itself.
 */
export function connectSocket(fallbackToken = null) {
  if (_socket?.connected) return _socket;

  // Disconnect stale socket before reconnecting
  if (_socket) {
    _socket.disconnect();
    _socket = null;
  }

  _socket = io(API_URL, {
    // A FUNCTION, not an object. socket.io invokes this before every
    // connection attempt, including every automatic reconnect.
    //
    // This matters because access tokens live 15 minutes. A socket handed a
    // token at birth keeps presenting that same token forever, so the first
    // reconnect after the token expires is rejected with
    // "Invalid or expired token" — and reconnection is automatic, so this
    // shows up on its own in any session that runs past the quarter hour.
    //
    // Reading storage on each attempt means the handshake always presents
    // whatever api.js most recently refreshed.
    auth: (cb) => {
      getSecure("token")
        .then((token) => cb({ token: token ?? fallbackToken }))
        .catch(() => cb({ token: fallbackToken }));
    },
    transports:           ["websocket"],
    reconnection:         true,
    reconnectionAttempts: 5,
    reconnectionDelay:    1500,
    timeout:              10000,
  });

  _socket.on("connect",    () => console.log("🔌 Socket connected:", _socket.id));
  _socket.on("disconnect", (r) => console.log("🔌 Socket disconnected:", r));
  _socket.on("connect_error", (e) => {
    // An auth rejection here is usually a genuinely dead session rather than a
    // stale token, since the handshake re-reads storage every attempt.
    const isAuth = /token|auth/i.test(e.message ?? "");
    console.warn(
      `🔌 Socket error: ${e.message}` +
      (isAuth ? " (session may need a fresh login)" : "")
    );
  });

  return _socket;
}

export function disconnectSocket() {
  if (_socket) {
    _socket.disconnect();
    _socket = null;
  }
}

export function getSocket() {
  return _socket;
}
