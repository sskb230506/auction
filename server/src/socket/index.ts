import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { UserRole } from '@prisma/client';
import { isOriginAllowed } from '../config.js';
import { verifyToken } from '../middleware/auth.js';
import { auctionEngine } from '../services/auctionEngine.js';
import type { AuthPayload } from '../types.js';

export function setupSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token === 'string' && token.length > 0) {
      try {
        const user = verifyToken(token);
        socket.data.user = user;
      } catch {
        // Invalid token falls back to public read-only socket
        socket.data.user = null;
      }
    } else {
      socket.data.user = null;
    }
    next();
  });

  io.on('connection', async (socket) => {
    try {
      const fullState = await auctionEngine.getCoalescedState();
      socket.emit('auction:state', fullState);
    } catch (err) {
      console.error('Failed to send initial socket state:', err);
    }

    socket.on('state:sync', async () => {
      try {
        const fullState = await auctionEngine.getCoalescedState();
        socket.emit('auction:state', fullState);
      } catch (err) {
        console.error('Failed to sync socket state:', err);
      }
    });

    socket.on(
      'bid:place',
      async (
        payload: { amount?: number; expectedCurrentBid?: number } | undefined,
        ack?: (resp: { ok: boolean; error?: string; bidAmount?: number }) => void,
      ) => {
        const user = socket.data.user as AuthPayload | null;
        if (!user || user.role !== UserRole.CAPTAIN || !user.teamId) {
          ack?.({ ok: false, error: 'Only authenticated captains can place bids' });
          return;
        }

        try {
          const result = await auctionEngine.placeBid({
            teamId: user.teamId,
            amount: payload?.amount,
            expectedCurrentBid: payload?.expectedCurrentBid,
          });
          ack?.({ ok: true, bidAmount: result.bidAmount });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to place bid';
          ack?.({ ok: false, error: message });
        }
      },
    );
  });

  auctionEngine.attachSocketServer(io);
  return io;
}
