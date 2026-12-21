import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { verifyToken } from '../middleware/auth.js';
import { auctionEngine, AuctionError } from '../services/auctionEngine.js';
import {
  generateAuctionCsv,
  generateAuctionPdfBuffer,
  getAuctionStats,
} from '../services/exportService.js';

export const publicRouter = Router();

const lastCommentBySender = new Map<string, number>();

publicRouter.get('/auction/state', async (_req, res) => {
  const fullState = await auctionEngine.getFullState();
  res.json(fullState);
});

publicRouter.get('/teams', async (_req, res) => {
  const teams = await prisma.team.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      players: {
        where: { status: 'SOLD' },
        orderBy: { updatedAt: 'asc' },
      },
    },
  });
  res.json({
    teams: teams.map((t) => ({
      ...t,
      totalSpent: t.initialPurse - t.remainingPurse,
      squadCount: t.players.length,
    })),
  });
});

publicRouter.get('/players', async (_req, res) => {
  const players = await prisma.player.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      team: { select: { id: true, name: true, shortName: true, primaryColor: true } },
    },
  });
  res.json({ players });
});

publicRouter.get('/history', async (_req, res) => {
  const history = await prisma.auctionHistory.findMany({
    orderBy: { sequenceNumber: 'desc' },
    include: { player: true, winningTeam: true },
  });
  res.json({ history });
});

publicRouter.get('/stats', async (_req, res) => {
  const stats = await getAuctionStats();
  res.json({ stats });
});

const commentSchema = z.object({
  authorName: z.string().trim().min(2, 'Enter your name (at least 2 characters)').max(30),
  message: z.string().trim().min(1, 'Comment cannot be empty').max(200),
  teamTag: z.string().trim().max(10).optional().nullable(),
});

publicRouter.post('/comments', async (req, res, next) => {
  try {
    const parsed = commentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AuctionError(parsed.error.issues[0]?.message || 'Invalid comment', 400);
    }

    const senderKey = `${req.ip || 'anon'}:${parsed.data.authorName.toLowerCase()}`;
    const lastTs = lastCommentBySender.get(senderKey) ?? 0;
    const now = Date.now();
    if (now - lastTs < 1500) {
      throw new AuctionError('Please wait a moment before sending another comment', 429);
    }
    lastCommentBySender.set(senderKey, now);

    let roleLabel = 'AUDIENCE';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const user = verifyToken(authHeader.slice(7));
        roleLabel = user.role === 'ADMIN' ? 'AUCTIONEER' : 'CAPTAIN';
      } catch {
        // Fallback to AUDIENCE if token invalid/expired
      }
    }

    const comment = await auctionEngine.addAudienceComment({
      authorName: parsed.data.authorName,
      message: parsed.data.message,
      roleLabel,
      teamTag: parsed.data.teamTag || null,
    });

    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/export/csv', async (_req, res) => {
  const csv = await generateAuctionCsv();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="cricket-auction-results.csv"');
  res.send(csv);
});

publicRouter.get('/export/pdf', async (_req, res) => {
  const pdfBuffer = await generateAuctionPdfBuffer();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="cricket-auction-results.pdf"');
  res.send(pdfBuffer);
});
