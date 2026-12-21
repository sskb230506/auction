import { io, type Socket } from 'socket.io-client';
import { getStoredToken } from './api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined;

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      auth: {
        token: getStoredToken() || '',
      },
    });
  }
  return socket;
}

export function reconnectSocketWithToken(): void {
  if (socket) {
    socket.auth = { token: getStoredToken() || '' };
    if (socket.connected) {
      socket.disconnect();
    }
    socket.connect();
  }
}
