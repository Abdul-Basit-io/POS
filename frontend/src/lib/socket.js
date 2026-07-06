import { io } from "socket.io-client";
import { getAccessToken } from "./axios";

let socket = null;

export function connectSocket() {
  if (socket?.connected) return socket;

  socket = io(import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_BASE_URL, {
    withCredentials: true,
    auth: (cb) => cb({ token: getAccessToken() }), // re-evaluated on every (re)connect
    reconnection: true,
    reconnectionDelay: 1000,
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket() {
  return socket;
}