import { Router } from 'express';
import { AuctionStatus, PlayerRole, PlayerStatus, UserRole } from '@prisma/client';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { auctionEngine, AuctionError } from '../services/auctionEngine.js';
import type { AuthenticatedRequest } from '../types.js';

export const adminRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

adminRouter.get('/players/template', (_req, res) => {
  const csv = [
    'playerCode,fullName,role,battingStyle,bowlingStyle,basePrice,photoUrl',
    'PLR-101,Rohit Sen,BATSMAN,Right-hand bat,,80,',
    'PLR-102,Karan Gill,BOWLER,Right-hand bat,Right-arm fast,60,',
    'PLR-103,Dev Patel,ALL_ROUNDER,Left-hand bat,Slow left-arm orthodox,70,',
    'PLR-104,Aryan Rao,WICKETKEEPER,Right-hand bat,,50,',
  ].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="players-template.csv"');
  res.send(csv);
});

adminRouter.use(requireAuth, requireRole(UserRole.ADMIN));

const configSchema = z.object({
  defaultPurse: z.number().int().min(100).max(1000000),
  maxSquadSize: z.number().int().min(2).max(30),
  bidIncrement: z.number().int().min(1).max(10000),
  countdownSeconds: z.number().int().min(3).max(120),
});

adminRouter.put('/config', async (req, res, next) => {
  try {
    const parsed = configSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AuctionError(parsed.error.issues[0]?.message || 'Invalid configuration', 400);
    }

    const state = await prisma.auctionState.findUnique({ where: { id: 'singleton' } });
    const data = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const cfg = await tx.auctionConfig.update({
        where: { id: 'singleton' },
        data,
      });

      if (!state || state.status === AuctionStatus.NOT_STARTED) {
        await tx.team.updateMany({
          data: {
            initialPurse: data.defaultPurse,
            remainingPurse: data.defaultPurse,
          },
        });
        await tx.auctionState.update({
          where: { id: 'singleton' },
          data: { timerRemainingMs: data.countdownSeconds * 1000 },
        });
      }

      return cfg;
    });

    await auctionEngine.broadcastFullState();
    res.json({ config: updated });
  } catch (err) {
    next(err);
  }
});

const teamUpdateSchema = z.object({
  name: z.string().trim().min(2).max(50),
  shortName: z.string().trim().min(1).max(6),
  captainName: z.string().trim().min(2).max(50),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

adminRouter.put('/teams/:id', async (req, res, next) => {
  try {
    const parsed = teamUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AuctionError(parsed.error.issues[0]?.message || 'Invalid team data', 400);
    }

    const team = await prisma.team.update({
      where: { id: String(req.params.id) },
      data: parsed.data,
    });

    await auctionEngine.broadcastFullState();
    res.json({ team });
  } catch (err) {
    next(err);
  }
});

const playerSchema = z.object({
  playerCode: z.string().trim().min(2).max(30),
  fullName: z.string().trim().min(2).max(80),
  role: z.nativeEnum(PlayerRole),
  battingStyle: z.string().trim().max(60).optional().nullable(),
  bowlingStyle: z.string().trim().max(60).optional().nullable(),
  photoUrl: z.string().trim().max(500).optional().nullable(),
  basePrice: z.number().int().min(1).max(100000),
});

async function assertCanEditPlayers(playerId?: string): Promise<void> {
  const state = await prisma.auctionState.findUnique({ where: { id: 'singleton' } });
  if (state && state.status !== AuctionStatus.NOT_STARTED) {
    if (!playerId) {
      throw new AuctionError('Players can only be added before the auction starts', 400);
    }
    const existing = await prisma.player.findUnique({ where: { id: playerId } });
    if (!existing) throw new AuctionError('Player not found', 404);
    if (existing.status !== PlayerStatus.AVAILABLE) {
      throw new AuctionError('Cannot modify a player who is already on auction or settled', 400);
    }
    throw new AuctionError('Players can only be modified before the auction starts', 400);
  }
}

adminRouter.post('/players', async (req, res, next) => {
  try {
    await assertCanEditPlayers();
    const parsed = playerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AuctionError(parsed.error.issues[0]?.message || 'Invalid player payload', 400);
    }

    const maxOrder = await prisma.player.aggregate({ _max: { sortOrder: true } });
    const player = await prisma.player.create({
      data: {
        ...parsed.data,
        battingStyle: parsed.data.battingStyle || null,
        bowlingStyle: parsed.data.bowlingStyle || null,
        photoUrl: parsed.data.photoUrl || null,
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    await auctionEngine.broadcastFullState();
    res.status(201).json({ player });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/players/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await assertCanEditPlayers(id);
    const parsed = playerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AuctionError(parsed.error.issues[0]?.message || 'Invalid player payload', 400);
    }

    const player = await prisma.player.update({
      where: { id },
      data: {
        ...parsed.data,
        battingStyle: parsed.data.battingStyle || null,
        bowlingStyle: parsed.data.bowlingStyle || null,
        photoUrl: parsed.data.photoUrl || null,
      },
    });

    await auctionEngine.broadcastFullState();
    res.json({ player });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/players/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await assertCanEditPlayers(id);
    await prisma.player.delete({ where: { id } });
    await auctionEngine.broadcastFullState();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

function normalizeRole(raw: unknown): PlayerRole {
  const value = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (value === 'BATSMAN' || value === 'BATTER') return PlayerRole.BATSMAN;
  if (value === 'BOWLER') return PlayerRole.BOWLER;
  if (value === 'ALL_ROUNDER' || value === 'ALLROUNDER') return PlayerRole.ALL_ROUNDER;
  if (value === 'WICKETKEEPER' || value === 'WICKET_KEEPER' || value === 'WK') {
    return PlayerRole.WICKETKEEPER;
  }
  throw new AuctionError(`Invalid playing role: "${String(raw)}"`, 400);
}

adminRouter.post('/players/bulk', upload.single('file'), async (req, res, next) => {
  try {
    await assertCanEditPlayers();
    if (!req.file) {
      throw new AuctionError('Please upload a CSV or Excel (.xlsx/.xls) file', 400);
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new AuctionError('Uploaded spreadsheet has no sheets', 400);
    }

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName], {
      defval: '',
    });

    if (rawRows.length === 0) {
      throw new AuctionError('Uploaded file contains no player rows', 400);
    }

    const maxOrder = await prisma.player.aggregate({ _max: { sortOrder: true } });
    let nextOrder = (maxOrder._max.sortOrder ?? 0) + 1;

    const prepared = rawRows.map((row, index) => {
      const lookup = new Map<string, unknown>();
      for (const [k, v] of Object.entries(row)) {
        lookup.set(k.trim().toLowerCase().replace(/[\s_-]+/g, ''), v);
      }

      const fullName = String(
        lookup.get('fullname') ?? lookup.get('name') ?? lookup.get('playername') ?? '',
      ).trim();
      if (!fullName) {
        throw new AuctionError(`Row ${index + 2}: missing fullName`, 400);
      }

      const playerCode =
        String(
          lookup.get('playercode') ?? lookup.get('playerid') ?? lookup.get('code') ?? '',
        ).trim() || `PLR-${Date.now().toString().slice(-4)}-${index + 1}`;

      const role = normalizeRole(lookup.get('role') ?? lookup.get('playingrole'));
      const basePriceNum = Number(lookup.get('baseprice') ?? lookup.get('price') ?? 50);
      if (!Number.isFinite(basePriceNum) || basePriceNum < 1) {
        throw new AuctionError(`Row ${index + 2}: invalid basePrice`, 400);
      }

      const battingStyle = String(lookup.get('battingstyle') ?? '').trim() || null;
      const bowlingStyle = String(lookup.get('bowlingstyle') ?? '').trim() || null;
      const photoUrl = String(lookup.get('photourl') ?? lookup.get('photo') ?? '').trim() || null;

      return {
        playerCode,
        fullName,
        role,
        battingStyle,
        bowlingStyle,
        basePrice: Math.round(basePriceNum),
        photoUrl,
        sortOrder: nextOrder++,
      };
    });

    const created = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const p of prepared) {
        const upserted = await tx.player.upsert({
          where: { playerCode: p.playerCode },
          update: {
            fullName: p.fullName,
            role: p.role,
            battingStyle: p.battingStyle,
            bowlingStyle: p.bowlingStyle,
            basePrice: p.basePrice,
            photoUrl: p.photoUrl,
          },
          create: p,
        });
        results.push(upserted);
      }
      return results;
    });

    await auctionEngine.broadcastFullState();
    res.status(201).json({ count: created.length, players: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/start', async (_req, res, next) => {
  try {
    await auctionEngine.startAuction();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/pause', async (_req, res, next) => {
  try {
    await auctionEngine.pauseAuction();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/complete', async (_req, res, next) => {
  try {
    await auctionEngine.completeAuction();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

const nextPlayerSchema = z.object({
  playerId: z.string().optional(),
  autoStart: z.boolean().optional(),
});

adminRouter.post('/auction/next-player', async (req, res, next) => {
  try {
    const parsed = nextPlayerSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AuctionError('Invalid next-player request', 400);
    }
    await auctionEngine.selectNextPlayer(
      parsed.data.playerId,
      parsed.data.autoStart ?? true,
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/start-bidding', async (_req, res, next) => {
  try {
    await auctionEngine.startBidding();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/stop-bidding', async (_req, res, next) => {
  try {
    await auctionEngine.stopBidding();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/sold', async (_req, res, next) => {
  try {
    await auctionEngine.declareSold();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/unsold', async (_req, res, next) => {
  try {
    await auctionEngine.declareUnsold();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/undo', async (_req, res, next) => {
  try {
    const result = await auctionEngine.undoLastResult();
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/requeue-unsold', async (req, res, next) => {
  try {
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : undefined;
    const count = await auctionEngine.requeueUnsoldPlayers(playerId);
    res.json({ success: true, count });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auction/reset', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await auctionEngine.resetAuction(req.user?.username ?? 'admin');
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/audit-logs', async (req, res, next) => {
  try {
    if (req.body?.confirmText !== 'DELETE') {
      throw new AuctionError('Confirmation text "DELETE" is required to permanently clear audit logs', 400);
    }
    const deletedCount = await auctionEngine.clearAuditLogs();
    res.json({ success: true, deletedCount });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/comments/:id', async (req, res, next) => {
  try {
    await auctionEngine.deleteAudienceComment(String(req.params.id));
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});
