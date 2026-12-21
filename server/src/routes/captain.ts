import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { auctionEngine, AuctionError } from '../services/auctionEngine.js';
import type { AuthenticatedRequest } from '../types.js';

export const captainRouter = Router();

captainRouter.use(requireAuth, requireRole(UserRole.CAPTAIN));

captainRouter.get('/team', async (req: AuthenticatedRequest, res) => {
  if (!req.user?.teamId) {
    res.status(404).json({ error: 'No team assigned to this captain account' });
    return;
  }

  const team = await prisma.team.findUnique({
    where: { id: req.user.teamId },
    include: {
      players: {
        where: { status: 'SOLD' },
        orderBy: { updatedAt: 'asc' },
      },
    },
  });

  if (!team) {
    res.status(404).json({ error: 'Team not found' });
    return;
  }

  res.json({
    team: {
      ...team,
      totalSpent: team.initialPurse - team.remainingPurse,
      squadCount: team.players.length,
    },
  });
});

const bidSchema = z.object({
  amount: z.number().int().positive().optional(),
  expectedCurrentBid: z.number().int().nonnegative().optional(),
});

captainRouter.post('/bid', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.user?.teamId) {
      throw new AuctionError('Captain account is not linked to any team', 403);
    }

    const parsed = bidSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AuctionError('Invalid bid payload', 400);
    }

    const result = await auctionEngine.placeBid({
      teamId: req.user.teamId,
      amount: parsed.data.amount,
      expectedCurrentBid: parsed.data.expectedCurrentBid,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});
