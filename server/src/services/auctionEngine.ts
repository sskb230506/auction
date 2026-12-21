import { AuctionResult, AuctionStatus, BiddingPhase, PlayerStatus, Prisma } from '@prisma/client';
import type { Server as SocketIOServer } from 'socket.io';
import { prisma } from '../db.js';
import type { ActivityItem } from '../types.js';

export class AuctionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

class AuctionEngine {
  private io: SocketIOServer | null = null;
  private timerHandle: NodeJS.Timeout | null = null;
  private lastBroadcastSecond: number | null = null;
  private recentActivity: ActivityItem[] = [];
  private settlingLock = false;
  private mutationChain: Promise<void> = Promise.resolve();
  private inFlightInitialState: Promise<Awaited<ReturnType<AuctionEngine['getFullState']>>> | null =
    null;

  private async withMutationLock<T>(fn: () => Promise<T>): Promise<T> {
    const previous = this.mutationChain;
    let release!: () => void;
    this.mutationChain = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  public getCoalescedState(): Promise<Awaited<ReturnType<AuctionEngine['getFullState']>>> {
    if (!this.inFlightInitialState) {
      this.inFlightInitialState = this.getFullState().finally(() => {
        this.inFlightInitialState = null;
      });
    }
    return this.inFlightInitialState;
  }

  public attachSocketServer(io: SocketIOServer): void {
    this.io = io;
  }

  public addActivity(item: Omit<ActivityItem, 'id' | 'timestamp'>): ActivityItem {
    const full: ActivityItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
    };
    this.recentActivity = [full, ...this.recentActivity].slice(0, 40);
    return full;
  }

  public getRecentActivity(): ActivityItem[] {
    return this.recentActivity;
  }

  public async ensureDefaults(): Promise<void> {
    await prisma.auctionConfig.upsert({
      where: { id: 'singleton' },
      update: {},
      create: {
        id: 'singleton',
        defaultPurse: 1000,
        maxSquadSize: 12,
        bidIncrement: 10,
        countdownSeconds: 10,
      },
    });

    await prisma.auctionState.upsert({
      where: { id: 'singleton' },
      update: {},
      create: {
        id: 'singleton',
        status: AuctionStatus.NOT_STARTED,
        biddingPhase: BiddingPhase.IDLE,
        currentBid: 0,
        timerRemainingMs: 10000,
        sequenceCounter: 0,
      },
    });
  }

  public async initializeOnStartup(): Promise<void> {
    await this.ensureDefaults();
    await this.hydrateRecentActivityFromDb();

    const state = await prisma.auctionState.findUnique({ where: { id: 'singleton' } });
    if (!state) return;

    if (state.status === AuctionStatus.RUNNING && state.biddingPhase === BiddingPhase.LIVE) {
      if (state.timerEndsAt && state.timerEndsAt.getTime() <= Date.now()) {
        // Timer expired while server was restarting — settle immediately
        await this.handleTimerExpired();
      } else if (state.timerEndsAt) {
        this.startTickLoop();
      }
    }
  }

  private async hydrateRecentActivityFromDb(): Promise<void> {
    const history = await prisma.auctionHistory.findMany({
      take: 15,
      orderBy: { sequenceNumber: 'desc' },
      include: { player: true, winningTeam: true },
    });

    this.recentActivity = history.map((h) => ({
      id: `hist-${h.id}`,
      type: h.result === AuctionResult.SOLD ? 'SOLD' : 'UNSOLD',
      message:
        h.result === AuctionResult.SOLD && h.winningTeam
          ? `${h.player.fullName} SOLD to ${h.winningTeam.name} for ${h.finalPrice} pts`
          : `${h.player.fullName} went UNSOLD`,
      teamId: h.winningTeamId,
      teamName: h.winningTeam?.name ?? null,
      teamColor: h.winningTeam?.primaryColor ?? null,
      amount: h.finalPrice,
      timestamp: h.soldAt.toISOString(),
    }));
  }

  public async getFullState() {
    await this.ensureDefaults();

    const [config, state, teams, players, history, sessionAudits, comments] = await Promise.all([
      prisma.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } }),
      prisma.auctionState.findUniqueOrThrow({
        where: { id: 'singleton' },
        include: {
          currentPlayer: true,
          highestBidderTeam: true,
        },
      }),
      prisma.team.findMany({
        orderBy: { createdAt: 'asc' },
        include: {
          players: {
            where: { status: PlayerStatus.SOLD },
            orderBy: { updatedAt: 'asc' },
          },
        },
      }),
      prisma.player.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: {
          team: {
            select: { id: true, name: true, shortName: true, primaryColor: true },
          },
        },
      }),
      prisma.auctionHistory.findMany({
        orderBy: { sequenceNumber: 'desc' },
        include: {
          player: true,
          winningTeam: true,
        },
      }),
      prisma.auctionSessionAudit.findMany({
        orderBy: { sessionNumber: 'desc' },
        take: 25,
      }),
      prisma.audienceComment.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    const currentBids = state.currentPlayerId
      ? await prisma.bid.findMany({
          where: { playerId: state.currentPlayerId },
          orderBy: { createdAt: 'desc' },
          take: 15,
          include: {
            team: {
              select: { id: true, name: true, shortName: true, primaryColor: true },
            },
          },
        })
      : [];

    const remainingMs = this.computeRemainingMs(state);

    const formattedTeams = teams.map((t) => ({
      ...t,
      totalSpent: t.initialPurse - t.remainingPurse,
      squadCount: t.players.length,
    }));

    return {
      config,
      state: {
        ...state,
        remainingMs,
        remainingSeconds: Math.ceil(remainingMs / 1000),
        serverTime: new Date().toISOString(),
      },
      teams: formattedTeams,
      players,
      currentBids,
      history,
      sessionAudits,
      comments: comments.reverse(),
      recentActivity: this.recentActivity,
    };
  }

  private computeRemainingMs(state: {
    biddingPhase: BiddingPhase;
    status: AuctionStatus;
    timerEndsAt: Date | null;
    timerRemainingMs: number;
  }): number {
    if (
      state.status === AuctionStatus.RUNNING &&
      state.biddingPhase === BiddingPhase.LIVE &&
      state.timerEndsAt
    ) {
      return Math.max(0, state.timerEndsAt.getTime() - Date.now());
    }
    return Math.max(0, state.timerRemainingMs);
  }

  private stopTickLoop(): void {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
    this.lastBroadcastSecond = null;
  }

  private startTickLoop(): void {
    this.stopTickLoop();
    this.emitTimerTick();

    this.timerHandle = setInterval(() => {
      void this.tick();
    }, 250);
  }

  private async tick(): Promise<void> {
    if (this.settlingLock) return;

    const state = await prisma.auctionState.findUnique({ where: { id: 'singleton' } });
    if (
      !state ||
      state.status !== AuctionStatus.RUNNING ||
      state.biddingPhase !== BiddingPhase.LIVE ||
      !state.timerEndsAt
    ) {
      this.stopTickLoop();
      return;
    }

    const remainingMs = Math.max(0, state.timerEndsAt.getTime() - Date.now());
    const remainingSeconds = Math.ceil(remainingMs / 1000);

    if (this.lastBroadcastSecond !== remainingSeconds) {
      this.lastBroadcastSecond = remainingSeconds;
      this.io?.emit('timer:updated', {
        remainingMs,
        remainingSeconds,
        biddingPhase: state.biddingPhase,
        timerEndsAt: state.timerEndsAt.toISOString(),
        serverTime: new Date().toISOString(),
      });
    }

    if (remainingMs <= 0) {
      await this.handleTimerExpired();
    }
  }

  private async emitTimerTick(): Promise<void> {
    const state = await prisma.auctionState.findUnique({ where: { id: 'singleton' } });
    if (!state) return;
    const remainingMs = this.computeRemainingMs(state);
    const remainingSeconds = Math.ceil(remainingMs / 1000);
    this.lastBroadcastSecond = remainingSeconds;
    this.io?.emit('timer:updated', {
      remainingMs,
      remainingSeconds,
      biddingPhase: state.biddingPhase,
      timerEndsAt: state.timerEndsAt ? state.timerEndsAt.toISOString() : null,
      serverTime: new Date().toISOString(),
    });
  }

  public async broadcastFullState(): Promise<void> {
    if (!this.io) return;
    const fullState = await this.getFullState();
    this.io.emit('auction:state', fullState);
  }

  public async startAuction(): Promise<void> {
    return this.withMutationLock(async () => {
      const config = await prisma.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } });

      const updated = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.status === AuctionStatus.COMPLETED) {
        throw new AuctionError('Auction is already completed. Undo or reset to continue.');
      }

      let nextPhase = state.biddingPhase;
      let timerEndsAt = state.timerEndsAt;
      let timerRemainingMs = state.timerRemainingMs;

      if (state.currentPlayerId && state.biddingPhase === BiddingPhase.PAUSED) {
        const ms = state.timerRemainingMs > 0 ? state.timerRemainingMs : config.countdownSeconds * 1000;
        nextPhase = BiddingPhase.LIVE;
        timerEndsAt = new Date(Date.now() + ms);
        timerRemainingMs = ms;
      }

      return tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status: AuctionStatus.RUNNING,
          biddingPhase: nextPhase,
          timerEndsAt,
          timerRemainingMs,
        },
        include: { currentPlayer: true, highestBidderTeam: true },
      });
    });

    if (updated.biddingPhase === BiddingPhase.LIVE) {
      this.startTickLoop();
    }

    this.addActivity({
      type: 'AUCTION',
      message: 'Auction started by the Auctioneer',
    });

      this.io?.emit('auction:started', { state: updated });
      await this.broadcastFullState();
    });
  }

  public async pauseAuction(): Promise<void> {
    return this.withMutationLock(async () => {
      this.stopTickLoop();

      const updated = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.status !== AuctionStatus.RUNNING) {
        throw new AuctionError('Auction is not currently running');
      }

      let nextPhase = state.biddingPhase;
      let timerRemainingMs = state.timerRemainingMs;

      if (state.biddingPhase === BiddingPhase.LIVE) {
        nextPhase = BiddingPhase.PAUSED;
        timerRemainingMs = state.timerEndsAt
          ? Math.max(1000, state.timerEndsAt.getTime() - Date.now())
          : state.timerRemainingMs;
      }

      return tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status: AuctionStatus.PAUSED,
          biddingPhase: nextPhase,
          timerEndsAt: null,
          timerRemainingMs,
        },
      });
    });

    this.addActivity({
      type: 'AUCTION',
      message: 'Auction paused by the Auctioneer',
    });

      this.io?.emit('auction:paused', { state: updated });
      await this.broadcastFullState();
    });
  }

  public async completeAuction(): Promise<void> {
    return this.withMutationLock(async () => {
      this.stopTickLoop();

      const updated = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.biddingPhase === BiddingPhase.LIVE) {
        throw new AuctionError('Stop or settle current live bidding before completing the auction');
      }

      if (state.currentPlayerId) {
        const currentPlayer = await tx.player.findUnique({ where: { id: state.currentPlayerId } });
        if (currentPlayer && currentPlayer.status === PlayerStatus.ON_AUCTION) {
          await tx.player.update({
            where: { id: currentPlayer.id },
            data: { status: PlayerStatus.AVAILABLE },
          });
        }
      }

      return tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status: AuctionStatus.COMPLETED,
          biddingPhase: BiddingPhase.IDLE,
          currentPlayerId: null,
          currentBid: 0,
          highestBidderTeamId: null,
          timerEndsAt: null,
          timerRemainingMs: 0,
        },
      });
    });

    this.addActivity({
      type: 'AUCTION',
      message: 'Auction officially marked as COMPLETED',
    });

      this.io?.emit('auction:completed', { state: updated });
      await this.broadcastFullState();
    });
  }

  public async selectNextPlayer(playerId?: string, autoStartBidding = true): Promise<void> {
    return this.withMutationLock(async () => {
      this.stopTickLoop();

      const result = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });
      const config = await tx.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.status === AuctionStatus.COMPLETED) {
        throw new AuctionError('Auction is already completed');
      }

      if (state.biddingPhase === BiddingPhase.LIVE) {
        throw new AuctionError('Settle or stop bidding for the current player before switching');
      }

      // If previous player was ON_AUCTION without being sold/unsold, return them to AVAILABLE
      if (state.currentPlayerId) {
        const prev = await tx.player.findUnique({ where: { id: state.currentPlayerId } });
        if (prev && prev.status === PlayerStatus.ON_AUCTION) {
          await tx.player.update({
            where: { id: prev.id },
            data: { status: PlayerStatus.AVAILABLE },
          });
          await tx.bid.deleteMany({ where: { playerId: prev.id } });
        }
      }

      const nextPlayer = playerId
        ? await tx.player.findFirst({
            where: { id: playerId, status: PlayerStatus.AVAILABLE },
          })
        : await tx.player.findFirst({
            where: { status: PlayerStatus.AVAILABLE },
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          });

      if (!nextPlayer) {
        throw new AuctionError('No available players remaining in the pool', 404);
      }

      await tx.player.update({
        where: { id: nextPlayer.id },
        data: { status: PlayerStatus.ON_AUCTION },
      });

      const shouldStartLive = autoStartBidding;
      const countdownMs = config.countdownSeconds * 1000;
      const nextStatus =
        shouldStartLive && state.status !== AuctionStatus.RUNNING
          ? AuctionStatus.RUNNING
          : state.status;

      const updatedState = await tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status: nextStatus,
          biddingPhase: shouldStartLive ? BiddingPhase.LIVE : BiddingPhase.IDLE,
          currentPlayerId: nextPlayer.id,
          currentBid: 0,
          highestBidderTeamId: null,
          timerEndsAt: shouldStartLive ? new Date(Date.now() + countdownMs) : null,
          timerRemainingMs: countdownMs,
        },
        include: { currentPlayer: true },
      });

      return { nextPlayer, updatedState };
    });

    if (result.updatedState.biddingPhase === BiddingPhase.LIVE) {
      this.startTickLoop();
    }

    this.addActivity({
      type: 'PLAYER',
      message: `${result.nextPlayer.fullName} (${result.nextPlayer.playerCode}) is now on the block — Base Price ${result.nextPlayer.basePrice} pts`,
    });

    this.io?.emit('player:current', {
      player: result.nextPlayer,
      state: result.updatedState,
    });
      await this.broadcastFullState();
    });
  }

  public async startBidding(): Promise<void> {
    return this.withMutationLock(async () => {
      const updated = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });
      const config = await tx.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (!state.currentPlayerId) {
        throw new AuctionError('Select a player first before starting bidding');
      }

      const player = await tx.player.findUnique({ where: { id: state.currentPlayerId } });
      if (!player || player.status !== PlayerStatus.ON_AUCTION) {
        throw new AuctionError('Current player is not available for bidding');
      }

      const ms =
        state.biddingPhase === BiddingPhase.PAUSED && state.timerRemainingMs > 0
          ? state.timerRemainingMs
          : config.countdownSeconds * 1000;

      return tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status: AuctionStatus.RUNNING,
          biddingPhase: BiddingPhase.LIVE,
          timerEndsAt: new Date(Date.now() + ms),
          timerRemainingMs: ms,
        },
        include: { currentPlayer: true },
      });
    });

    this.startTickLoop();
    this.addActivity({
      type: 'AUCTION',
      message: `Bidding opened for ${updated.currentPlayer?.fullName ?? 'player'}`,
    });
      this.io?.emit('auction:started', { state: updated });
      await this.broadcastFullState();
    });
  }

  public async stopBidding(): Promise<void> {
    return this.withMutationLock(async () => {
      this.stopTickLoop();

      const updated = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.biddingPhase !== BiddingPhase.LIVE) {
        throw new AuctionError('Bidding is not currently live');
      }

      const remainingMs = state.timerEndsAt
        ? Math.max(1000, state.timerEndsAt.getTime() - Date.now())
        : state.timerRemainingMs;

      return tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          biddingPhase: BiddingPhase.PAUSED,
          timerEndsAt: null,
          timerRemainingMs: remainingMs,
        },
        include: { currentPlayer: true },
      });
    });

    this.addActivity({
      type: 'AUCTION',
      message: `Bidding stopped for ${updated.currentPlayer?.fullName ?? 'player'}`,
    });
      this.io?.emit('auction:paused', { state: updated });
      await this.broadcastFullState();
    });
  }

  public async placeBid(params: {
    teamId: string;
    amount?: number;
    expectedCurrentBid?: number;
  }): Promise<{ bidAmount: number; teamName: string; playerName: string }> {
    return this.withMutationLock(async () => {
      const result = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({
          where: { id: 'singleton' },
          include: { currentPlayer: true },
        });
        const config = await tx.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } });

        if (state.status !== AuctionStatus.RUNNING || state.biddingPhase !== BiddingPhase.LIVE) {
          throw new AuctionError('Bidding is not live right now', 409);
        }

        if (!state.currentPlayerId || !state.currentPlayer) {
          throw new AuctionError('No player is currently on the block', 400);
        }

        if (state.currentPlayer.status !== PlayerStatus.ON_AUCTION) {
          throw new AuctionError('This player is no longer open for bidding', 409);
        }

        if (state.timerEndsAt && state.timerEndsAt.getTime() <= Date.now()) {
          throw new AuctionError('Countdown has already expired', 409);
        }

        if (
          params.expectedCurrentBid !== undefined &&
          params.expectedCurrentBid !== state.currentBid
        ) {
          throw new AuctionError(
            `Bid conflict: current bid is already ${state.currentBid} pts`,
            409,
          );
        }

        if (state.highestBidderTeamId === params.teamId) {
          throw new AuctionError('Your team already holds the highest bid', 400);
        }

        const team = await tx.team.findUnique({ where: { id: params.teamId } });
        if (!team) {
          throw new AuctionError('Team not found', 404);
        }

        const squadCount = await tx.player.count({
          where: { teamId: team.id, status: PlayerStatus.SOLD },
        });

        if (squadCount >= config.maxSquadSize) {
          throw new AuctionError(
            `Squad limit reached (${squadCount}/${config.maxSquadSize} players)`,
            400,
          );
        }

        const requiredMinBid = state.highestBidderTeamId
          ? state.currentBid + config.bidIncrement
          : state.currentPlayer.basePrice;

        const bidAmount = params.amount ?? requiredMinBid;

        if (!Number.isInteger(bidAmount) || bidAmount < requiredMinBid) {
          throw new AuctionError(`Minimum valid bid is ${requiredMinBid} pts`, 400);
        }

        if (team.remainingPurse < bidAmount) {
          throw new AuctionError(
            `Insufficient purse: ${team.remainingPurse} pts remaining, bid requires ${bidAmount} pts`,
            400,
          );
        }

        const bid = await tx.bid.create({
          data: {
            playerId: state.currentPlayer.id,
            teamId: team.id,
            amount: bidAmount,
          },
        });

        const countdownMs = config.countdownSeconds * 1000;
        const timerEndsAt = new Date(Date.now() + countdownMs);

        const updatedState = await tx.auctionState.update({
          where: { id: 'singleton' },
          data: {
            currentBid: bidAmount,
            highestBidderTeamId: team.id,
            timerEndsAt,
            timerRemainingMs: countdownMs,
          },
          include: {
            currentPlayer: true,
            highestBidderTeam: true,
          },
        });

        return {
          bid,
          team,
          player: state.currentPlayer,
          updatedState,
          countdownMs,
        };
      });

    // Ensure tick loop is running with fresh countdown
    this.startTickLoop();

    const activity = this.addActivity({
      type: 'BID',
      message: `${result.team.name} bid ${result.bid.amount} pts for ${result.player.fullName}`,
      teamId: result.team.id,
      teamName: result.team.name,
      teamColor: result.team.primaryColor,
      amount: result.bid.amount,
    });

    this.io?.emit('bid:placed', {
      bid: result.bid,
      team: result.team,
      playerId: result.player.id,
      amount: result.bid.amount,
      activity,
    });

    this.io?.emit('bid:updated', {
      playerId: result.player.id,
      currentBid: result.updatedState.currentBid,
      highestBidderTeamId: result.team.id,
      highestBidderTeam: result.team,
      timerEndsAt: result.updatedState.timerEndsAt?.toISOString(),
      remainingMs: result.countdownMs,
      remainingSeconds: Math.ceil(result.countdownMs / 1000),
    });

    await this.broadcastFullState();

      return {
        bidAmount: result.bid.amount,
        teamName: result.team.name,
        playerName: result.player.fullName,
      };
    });
  }

  public async handleTimerExpired(): Promise<void> {
    if (this.settlingLock) return;
    this.settlingLock = true;

    try {
      await this.withMutationLock(async () => {
        const outcome = await prisma.$transaction(async (tx) => {
          const state = await tx.auctionState.findUniqueOrThrow({
          where: { id: 'singleton' },
          include: { currentPlayer: true, highestBidderTeam: true },
        });

        if (
          state.status !== AuctionStatus.RUNNING ||
          state.biddingPhase !== BiddingPhase.LIVE ||
          !state.currentPlayerId ||
          !state.currentPlayer
        ) {
          return null;
        }

        // Verify inside lock that a late bid didn't extend the timer
        if (state.timerEndsAt && state.timerEndsAt.getTime() > Date.now()) {
          return { extended: true as const };
        }

        if (state.highestBidderTeamId && state.currentBid > 0) {
          return this.settleSoldTx(tx, state.id);
        } else {
          return this.settleUnsoldTx(tx, state.id);
        }
      });

      if (!outcome || 'extended' in outcome) {
        return;
      }

        this.stopTickLoop();
        await this.emitSettlementEvents(outcome);
      });
    } finally {
      this.settlingLock = false;
    }
  }

  public async declareSold(): Promise<void> {
    if (this.settlingLock) {
      throw new AuctionError('Settlement already in progress', 409);
    }
    this.settlingLock = true;

    try {
      await this.withMutationLock(async () => {
        const outcome = await prisma.$transaction(async (tx) => {
          return this.settleSoldTx(tx, 'singleton');
        });

        this.stopTickLoop();
        await this.emitSettlementEvents(outcome);
      });
    } finally {
      this.settlingLock = false;
    }
  }

  public async declareUnsold(): Promise<void> {
    if (this.settlingLock) {
      throw new AuctionError('Settlement already in progress', 409);
    }
    this.settlingLock = true;

    try {
      await this.withMutationLock(async () => {
        const outcome = await prisma.$transaction(async (tx) => {
          return this.settleUnsoldTx(tx, 'singleton');
        });

        this.stopTickLoop();
        await this.emitSettlementEvents(outcome);
      });
    } finally {
      this.settlingLock = false;
    }
  }

  private async settleSoldTx(tx: Prisma.TransactionClient, stateId: string) {
    const state = await tx.auctionState.findUniqueOrThrow({
      where: { id: stateId },
      include: { currentPlayer: true },
    });
    const config = await tx.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } });

    if (!state.currentPlayerId || !state.currentPlayer) {
      throw new AuctionError('No player currently selected');
    }

    if (state.currentPlayer.status !== PlayerStatus.ON_AUCTION) {
      throw new AuctionError('Current player is already settled');
    }

    if (!state.highestBidderTeamId || state.currentBid <= 0) {
      throw new AuctionError('Cannot declare SOLD without any valid bid. Mark UNSOLD instead.');
    }

    const team = await tx.team.findUniqueOrThrow({ where: { id: state.highestBidderTeamId } });

    const squadCount = await tx.player.count({
      where: { teamId: team.id, status: PlayerStatus.SOLD },
    });

    if (squadCount >= config.maxSquadSize) {
      throw new AuctionError('Winning team has already reached squad limit');
    }

    if (team.remainingPurse < state.currentBid) {
      throw new AuctionError('Winning team has insufficient remaining purse');
    }

    const updatedTeam = await tx.team.update({
      where: { id: team.id },
      data: {
        remainingPurse: { decrement: state.currentBid },
      },
    });

    const updatedPlayer = await tx.player.update({
      where: { id: state.currentPlayer.id },
      data: {
        status: PlayerStatus.SOLD,
        soldPrice: state.currentBid,
        teamId: team.id,
      },
    });

    const nextSeq = state.sequenceCounter + 1;

    const history = await tx.auctionHistory.create({
      data: {
        sequenceNumber: nextSeq,
        playerId: updatedPlayer.id,
        winningTeamId: team.id,
        finalPrice: state.currentBid,
        basePrice: updatedPlayer.basePrice,
        result: AuctionResult.SOLD,
      },
    });

    const updatedState = await tx.auctionState.update({
      where: { id: stateId },
      data: {
        biddingPhase: BiddingPhase.SOLD_REVEAL,
        timerEndsAt: null,
        timerRemainingMs: 0,
        sequenceCounter: nextSeq,
      },
    });

    return {
      result: 'SOLD' as const,
      player: updatedPlayer,
      team: updatedTeam,
      price: state.currentBid,
      history,
      state: updatedState,
    };
  }

  private async settleUnsoldTx(tx: Prisma.TransactionClient, stateId: string) {
    const state = await tx.auctionState.findUniqueOrThrow({
      where: { id: stateId },
      include: { currentPlayer: true },
    });

    if (!state.currentPlayerId || !state.currentPlayer) {
      throw new AuctionError('No player currently selected');
    }

    if (state.currentPlayer.status !== PlayerStatus.ON_AUCTION) {
      throw new AuctionError('Current player is already settled');
    }

    const updatedPlayer = await tx.player.update({
      where: { id: state.currentPlayer.id },
      data: {
        status: PlayerStatus.UNSOLD,
        soldPrice: null,
        teamId: null,
      },
    });

    const nextSeq = state.sequenceCounter + 1;

    const history = await tx.auctionHistory.create({
      data: {
        sequenceNumber: nextSeq,
        playerId: updatedPlayer.id,
        winningTeamId: null,
        finalPrice: 0,
        basePrice: updatedPlayer.basePrice,
        result: AuctionResult.UNSOLD,
      },
    });

    const updatedState = await tx.auctionState.update({
      where: { id: stateId },
      data: {
        biddingPhase: BiddingPhase.UNSOLD_REVEAL,
        currentBid: 0,
        highestBidderTeamId: null,
        timerEndsAt: null,
        timerRemainingMs: 0,
        sequenceCounter: nextSeq,
      },
    });

    return {
      result: 'UNSOLD' as const,
      player: updatedPlayer,
      team: null,
      price: 0,
      history,
      state: updatedState,
    };
  }

  private async emitSettlementEvents(outcome: {
    result: 'SOLD' | 'UNSOLD';
    player: unknown;
    team: { id: string; name: string; primaryColor: string } | null;
    price: number;
    history: unknown;
    state: unknown;
  }): Promise<void> {
    const playerObj = outcome.player as { id: string; fullName: string };
    if (outcome.result === 'SOLD' && outcome.team) {
      this.addActivity({
        type: 'SOLD',
        message: `${playerObj.fullName} SOLD to ${outcome.team.name} for ${outcome.price} pts`,
        teamId: outcome.team.id,
        teamName: outcome.team.name,
        teamColor: outcome.team.primaryColor,
        amount: outcome.price,
      });

      this.io?.emit('player:sold', {
        player: outcome.player,
        team: outcome.team,
        finalPrice: outcome.price,
        history: outcome.history,
      });

      this.io?.emit('team:updated', { team: outcome.team });
    } else {
      this.addActivity({
        type: 'UNSOLD',
        message: `${playerObj.fullName} went UNSOLD`,
      });

      this.io?.emit('player:unsold', {
        player: outcome.player,
        history: outcome.history,
      });
    }

    await this.broadcastFullState();
  }

  public async undoLastResult(): Promise<{ undonePlayerName: string; result: AuctionResult }> {
    return this.withMutationLock(async () => {
      this.stopTickLoop();

      const undone = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.biddingPhase === BiddingPhase.LIVE) {
        throw new AuctionError('Stop live bidding before undoing the last result');
      }

      const lastHistory = await tx.auctionHistory.findFirst({
        orderBy: { sequenceNumber: 'desc' },
        include: { player: true, winningTeam: true },
      });

      if (!lastHistory) {
        throw new AuctionError('No auction history available to undo');
      }

      if (lastHistory.result === AuctionResult.SOLD && lastHistory.winningTeamId) {
        await tx.team.update({
          where: { id: lastHistory.winningTeamId },
          data: { remainingPurse: { increment: lastHistory.finalPrice } },
        });
      }

      await tx.auctionHistory.delete({ where: { id: lastHistory.id } });
      await tx.bid.deleteMany({ where: { playerId: lastHistory.playerId } });

      await tx.player.update({
        where: { id: lastHistory.playerId },
        data: {
          status: PlayerStatus.AVAILABLE,
          soldPrice: null,
          teamId: null,
        },
      });

      const isCurrentSamePlayer = state.currentPlayerId === lastHistory.playerId;

      await tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status:
            state.status === AuctionStatus.COMPLETED ? AuctionStatus.PAUSED : state.status,
          biddingPhase: isCurrentSamePlayer ? BiddingPhase.IDLE : state.biddingPhase,
          currentPlayerId: isCurrentSamePlayer ? null : state.currentPlayerId,
          currentBid: isCurrentSamePlayer ? 0 : state.currentBid,
          highestBidderTeamId: isCurrentSamePlayer ? null : state.highestBidderTeamId,
          timerEndsAt: null,
          timerRemainingMs: 0,
        },
      });

      return lastHistory;
    });

    this.addActivity({
      type: 'AUCTION',
      message: `UNDO: Reverted ${undone.result} result for ${undone.player.fullName} (player returned to pool)`,
    });

    await this.broadcastFullState();

      return {
        undonePlayerName: undone.player.fullName,
        result: undone.result,
      };
    });
  }

  public async requeueUnsoldPlayers(playerId?: string): Promise<number> {
    return this.withMutationLock(async () => {
      const count = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });

      if (state.biddingPhase === BiddingPhase.LIVE) {
        throw new AuctionError('Stop live bidding before re-queueing unsold players');
      }

      const targets = await tx.player.findMany({
        where: {
          status: PlayerStatus.UNSOLD,
          ...(playerId ? { id: playerId } : {}),
        },
      });

      if (targets.length === 0) {
        throw new AuctionError('No unsold players to re-queue');
      }

      const ids = targets.map((p) => p.id);

      await tx.auctionHistory.deleteMany({
        where: { playerId: { in: ids }, result: AuctionResult.UNSOLD },
      });
      await tx.bid.deleteMany({ where: { playerId: { in: ids } } });
      await tx.player.updateMany({
        where: { id: { in: ids } },
        data: { status: PlayerStatus.AVAILABLE, soldPrice: null, teamId: null },
      });

      if (state.currentPlayerId && ids.includes(state.currentPlayerId)) {
        await tx.auctionState.update({
          where: { id: 'singleton' },
          data: {
            biddingPhase: BiddingPhase.IDLE,
            currentPlayerId: null,
            currentBid: 0,
            highestBidderTeamId: null,
          },
        });
      }

      if (state.status === AuctionStatus.COMPLETED) {
        await tx.auctionState.update({
          where: { id: 'singleton' },
          data: { status: AuctionStatus.PAUSED },
        });
      }

      return targets.length;
    });

    this.addActivity({
      type: 'PLAYER',
      message: `Re-queued ${count} unsold player(s) back into the auction pool`,
    });

      await this.broadcastFullState();
      return count;
    });
  }

  public async resetAuction(resetBy = 'admin'): Promise<{ archivedSessionNumber: number | null }> {
    return this.withMutationLock(async () => {
      this.stopTickLoop();

      const archivedSessionNumber = await prisma.$transaction(async (tx) => {
        const state = await tx.auctionState.findUniqueOrThrow({ where: { id: 'singleton' } });
      const config = await tx.auctionConfig.findUniqueOrThrow({ where: { id: 'singleton' } });

      const [history, teams] = await Promise.all([
        tx.auctionHistory.findMany({
          orderBy: { sequenceNumber: 'asc' },
          include: { player: true, winningTeam: true },
        }),
        tx.team.findMany({
          orderBy: { createdAt: 'asc' },
          include: {
            players: {
              where: { status: PlayerStatus.SOLD },
            },
          },
        }),
      ]);

      let createdSessionNumber: number | null = null;
      if (history.length > 0 || state.status !== AuctionStatus.NOT_STARTED) {
        const agg = await tx.auctionSessionAudit.aggregate({ _max: { sessionNumber: true } });
        createdSessionNumber = (agg._max.sessionNumber ?? 0) + 1;

        const soldRecords = history.filter((h) => h.result === AuctionResult.SOLD);
        const unsoldRecords = history.filter((h) => h.result === AuctionResult.UNSOLD);
        const totalSpent = soldRecords.reduce((acc, r) => acc + r.finalPrice, 0);
        const topSale = soldRecords.reduce<(typeof soldRecords)[number] | null>(
          (best, cur) => (!best || cur.finalPrice > best.finalPrice ? cur : best),
          null,
        );

        await tx.auctionSessionAudit.create({
          data: {
            sessionNumber: createdSessionNumber,
            resetBy,
            totalSold: soldRecords.length,
            totalUnsold: unsoldRecords.length,
            totalSpent,
            mostExpensiveSummary: topSale
              ? `${topSale.player.fullName} (${topSale.finalPrice} pts — ${topSale.winningTeam?.name ?? 'Team'})`
              : null,
            summaryJson: {
              previousStatus: state.status,
              teams: teams.map((t) => ({
                name: t.name,
                shortName: t.shortName,
                initialPurse: t.initialPurse,
                remainingPurse: t.remainingPurse,
                spent: t.initialPurse - t.remainingPurse,
                squadCount: t.players.length,
              })),
              results: history.map((h) => ({
                seq: h.sequenceNumber,
                playerCode: h.player.playerCode,
                playerName: h.player.fullName,
                result: h.result,
                teamName: h.winningTeam?.name ?? null,
                finalPrice: h.finalPrice,
              })),
            },
          },
        });
      }

      await tx.auctionHistory.deleteMany({});
      await tx.bid.deleteMany({});
      await tx.player.updateMany({
        data: {
          status: PlayerStatus.AVAILABLE,
          soldPrice: null,
          teamId: null,
        },
      });
      await tx.team.updateMany({
        data: {
          initialPurse: config.defaultPurse,
          remainingPurse: config.defaultPurse,
        },
      });
      await tx.auctionState.update({
        where: { id: 'singleton' },
        data: {
          status: AuctionStatus.NOT_STARTED,
          biddingPhase: BiddingPhase.IDLE,
          currentPlayerId: null,
          currentBid: 0,
          highestBidderTeamId: null,
          timerEndsAt: null,
          timerRemainingMs: config.countdownSeconds * 1000,
          sequenceCounter: 0,
        },
      });

      return createdSessionNumber;
    });

    this.recentActivity = [];
    this.addActivity({
      type: 'AUCTION',
      message: archivedSessionNumber
        ? `Session #${archivedSessionNumber} archived to Audit Log. Auction reset for new session.`
        : 'Auction has been reset to initial state',
    });

      await this.broadcastFullState();
      return { archivedSessionNumber };
    });
  }

  public async clearAuditLogs(): Promise<number> {
    return this.withMutationLock(async () => {
      const deleted = await prisma.auctionSessionAudit.deleteMany({});
      await this.broadcastFullState();
      return deleted.count;
    });
  }

  public async addAudienceComment(input: {
    authorName: string;
    message: string;
    roleLabel?: string;
    teamTag?: string | null;
  }) {
    const comment = await prisma.audienceComment.create({
      data: {
        authorName: input.authorName,
        message: input.message,
        roleLabel: input.roleLabel || 'AUDIENCE',
        teamTag: input.teamTag || null,
      },
    });
    this.io?.emit('comment:added', { comment });
    return comment;
  }

  public async deleteAudienceComment(commentId: string): Promise<void> {
    await prisma.audienceComment.deleteMany({ where: { id: commentId } });
    this.io?.emit('comment:deleted', { commentId });
  }
}

export const auctionEngine = new AuctionEngine();
