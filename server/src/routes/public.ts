import { Router } from 'express';
import { prisma } from '../db.js';
import { auctionEngine } from '../services/auctionEngine.js';
import {
  generateAuctionCsv,
  generateAuctionPdfBuffer,
  getAuctionStats,
} from '../services/exportService.js';

export const publicRouter = Router();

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
