
import { io, type Socket } from 'socket.io-client';
import { BACKEND_ORIGIN, normalizeUrl } from './api';

let socket: Socket | null = null;

const SOCKET_URL =
  normalizeUrl(import.meta.env.VITE_SOCKET_URL as string | undefined) ||
  BACKEND_ORIGIN ||
  window.location.origin;

export function connectSocket(token: string) {
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 12,
    reconnectionDelay: 1200,
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
