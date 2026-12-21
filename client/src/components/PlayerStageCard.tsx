import { motion } from 'framer-motion';
import { Award, CheckCircle2, Clock, Flame, Gavel, Sparkles, XCircle } from 'lucide-react';
import type { AuctionConfig, AuctionState, BidRecord } from '../types';
import { CountdownTimer } from './CountdownTimer';
import { formatRoleLabel, getRoleBadgeClasses, PlayerAvatar, RoleIcon } from './PlayerAvatar';

export function PlayerStageCard({
  state,
  config,
  remainingMs,
  currentBids,
}: {
  state: AuctionState;
  config: AuctionConfig;
  remainingMs: number;
  currentBids: BidRecord[];
}) {
  const player = state.currentPlayer;
  const leadingTeam = state.highestBidderTeam;

  if (!player) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-b from-[#131C34] to-[#0B1120] p-8 sm:p-12 text-center shadow-2xl">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-4">
          {state.status === 'COMPLETED' ? (
            <Award className="w-8 h-8 text-amber-400" />
          ) : (
            <Gavel className="w-8 h-8 text-amber-400" />
          )}
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wide">
          {state.status === 'COMPLETED'
            ? 'Auction Completed'
            : state.status === 'NOT_STARTED'
              ? 'Auction Arena Ready'
              : 'Waiting For Next Player'}
        </h2>
        <p className="mt-2 text-slate-400 max-w-md mx-auto text-sm sm:text-base">
          {state.status === 'COMPLETED'
            ? 'All rounds have concluded. Check team squads and complete auction statistics below.'
            : 'The Auctioneer will bring the next player onto the podium shortly.'}
        </p>
        <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
          <span className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5">
            Default Purse: <strong className="text-amber-400">{config.defaultPurse} pts</strong>
          </span>
          <span className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5">
            Bid Increment: <strong className="text-amber-400">+{config.bidIncrement} pts</strong>
          </span>
          <span className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5">
            Squad Limit: <strong className="text-amber-400">{config.maxSquadSize} players</strong>
          </span>
        </div>
      </div>
    );
  }

  const phaseBadge =
    state.biddingPhase === 'SOLD_REVEAL' ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300">
        <CheckCircle2 className="w-4 h-4" />
        SOLD
      </span>
    ) : state.biddingPhase === 'UNSOLD_REVEAL' ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 border border-red-400/50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-300">
        <XCircle className="w-4 h-4" />
        UNSOLD
      </span>
    ) : state.biddingPhase === 'LIVE' ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300">
        <Flame className="w-4 h-4 animate-pulse" />
        Bidding Live
      </span>
    ) : state.biddingPhase === 'PAUSED' ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
        <Clock className="w-4 h-4" />
        Bidding Paused
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 border border-sky-400/40 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-sky-300">
        <Sparkles className="w-4 h-4" />
        On The Block
      </span>
    );

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-gradient-to-b from-[#16213E] via-[#10182E] to-[#0B1120] p-5 sm:p-7 shadow-2xl">
      {/* Subtle dynamic team glow */}
      {leadingTeam && (
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20 blur-3xl transition-colors duration-500"
          style={{ backgroundColor: leadingTeam.primaryColor }}
        />
      )}

      {/* Top Bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-semibold rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-1 text-slate-300">
            {player.playerCode}
          </span>
          {phaseBadge}
        </div>
        <div className="text-xs text-slate-400">
          Increment: <span className="font-mono font-bold text-amber-400">+{config.bidIncrement} pts</span>
        </div>
      </div>

      {/* Player Spotlight + Timer */}
      <div className="relative mt-6 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <PlayerAvatar
            fullName={player.fullName}
            photoUrl={player.photoUrl}
            role={player.role}
            size="xl"
          />
          <div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${getRoleBadgeClasses(
                  player.role,
                )}`}
              >
                <RoleIcon role={player.role} className="w-3.5 h-3.5" />
                {formatRoleLabel(player.role)}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight leading-none">
              {player.fullName}
            </h1>

            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-300">
              {player.battingStyle && (
                <span>
                  Bat: <strong className="text-white">{player.battingStyle}</strong>
                </span>
              )}
              {player.bowlingStyle && (
                <span>
                  Bowl: <strong className="text-white">{player.bowlingStyle}</strong>
                </span>
              )}
            </div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2">
              <span className="text-xs uppercase tracking-wider text-slate-400">Base Price</span>
              <span className="font-mono text-lg font-bold text-amber-300">
                {player.basePrice} pts
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <CountdownTimer
            remainingMs={remainingMs}
            totalSeconds={config.countdownSeconds}
            phase={state.biddingPhase}
            size={120}
          />
        </div>
      </div>

      {/* Prominent Current Bid & Leading Team */}
      <div className="relative mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <motion.div
          key={state.currentBid}
          initial={{ scale: 0.97 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-amber-500/30 bg-slate-950/70 p-4 sm:p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            {state.currentBid > 0 ? 'Current Highest Bid' : 'Opening Bid Required'}
          </p>
          <p className="mt-1 font-mono text-4xl sm:text-5xl font-bold text-amber-400 leading-none">
            {state.currentBid > 0 ? state.currentBid : player.basePrice}{' '}
            <span className="text-lg font-sans font-semibold text-amber-500/80">pts</span>
          </p>
        </motion.div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5 flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            {state.biddingPhase === 'SOLD_REVEAL' ? 'Sold To' : 'Highest Bidding Team'}
          </p>
          {leadingTeam ? (
            <div className="mt-2 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-bold text-white shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${leadingTeam.primaryColor}, ${leadingTeam.secondaryColor})`,
                }}
              >
                {leadingTeam.shortName}
              </div>
              <div className="min-w-0">
                <p
                  className="font-display text-2xl font-bold truncate"
                  style={{ color: leadingTeam.primaryColor }}
                >
                  {leadingTeam.name}
                </p>
                <p className="text-xs text-slate-400">Captain: {leadingTeam.captainName}</p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-lg font-semibold text-slate-500">
              {state.biddingPhase === 'UNSOLD_REVEAL' ? 'No Bids Received' : 'Awaiting Opening Bid'}
            </p>
          )}
        </div>
      </div>

      {/* Current Player Bid Sequence */}
      {currentBids.length > 0 && (
        <div className="relative mt-5 pt-4 border-t border-slate-800/80">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Recent Bids on {player.fullName}
          </p>
          <div className="flex flex-wrap gap-2">
            {currentBids.slice(0, 6).map((b, idx) => (
              <div
                key={b.id}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                  idx === 0
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 font-semibold'
                    : 'border-slate-800 bg-slate-900/80 text-slate-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: b.team.primaryColor }}
                />
                <span>{b.team.shortName}</span>
                <span className="font-mono font-bold">{b.amount} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
