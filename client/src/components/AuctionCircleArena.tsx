import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gavel,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { AuctionConfig, AuctionState, BidRecord, Team } from '../types';
import { formatRoleLabel, getRoleBadgeClasses, PlayerAvatar, RoleIcon } from './PlayerAvatar';

function TeamSideCard({
  team,
  maxSquadSize,
  isLeading,
  side,
}: {
  team: Team;
  maxSquadSize: number;
  isLeading: boolean;
  side: 'left' | 'right';
}) {
  const pursePercent =
    team.initialPurse > 0
      ? Math.max(0, Math.min(100, (team.remainingPurse / team.initialPurse) * 100))
      : 0;

  return (
    <motion.div
      animate={isLeading ? { y: -2 } : { y: 0 }}
      transition={{ duration: 0.2 }}
      className={`relative rounded-3xl border bg-[#244536] p-4 sm:p-5 transition-all duration-300 shadow-xl ${
        isLeading
          ? 'border-[#C8A96B] ring-2 ring-[#C8A96B]/70'
          : 'border-[#325A48]'
      }`}
    >
      {/* Side Bidding Paddle Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#325A48]">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#A5B3A7]">
          {side === 'left' ? 'Left Corner · Bidder' : 'Right Corner · Bidder'}
        </span>
        {isLeading ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 animate-pulse">
            <Gavel className="w-3 h-3" />
            Leading Bid
          </span>
        ) : (
          <span className="rounded-full bg-[#142D24] border border-[#325A48] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A5B3A7]">
            Ready
          </span>
        )}
      </div>

      {/* Team Identity */}
      <div className="mt-3 flex items-center gap-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center font-display text-lg font-bold text-white shadow-md shrink-0"
          style={{
            background: `linear-gradient(135deg, ${team.primaryColor}, ${team.secondaryColor})`,
          }}
        >
          {team.shortName}
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-xl font-bold text-[#F2EFE5] truncate leading-tight">
            {team.name}
          </h3>
          <p className="text-xs text-[#A5B3A7] flex items-center gap-1 mt-0.5">
            <Crown className="w-3.5 h-3.5 text-[#C8A96B] shrink-0" />
            Captain: <strong className="text-[#F2EFE5] truncate">{team.captainName}</strong>
          </p>
        </div>
      </div>

      {/* Budget & Squad Stats */}
      <div className="grid grid-cols-3 gap-2 mt-4">
        <div className="rounded-xl bg-[#142D24]/90 border border-[#325A48] p-2.5">
          <div className="flex items-center gap-1 text-[10px] text-[#A5B3A7]">
            <Wallet className="w-3 h-3 text-emerald-400" />
            Budget
          </div>
          <div className="font-mono text-base sm:text-lg font-bold text-emerald-400 mt-0.5">
            {team.remainingPurse}
          </div>
        </div>
        <div className="rounded-xl bg-[#142D24]/90 border border-[#325A48] p-2.5">
          <div className="text-[10px] text-[#A5B3A7]">Spent</div>
          <div className="font-mono text-base sm:text-lg font-bold text-[#F2EFE5] mt-0.5">
            {team.totalSpent}
          </div>
        </div>
        <div className="rounded-xl bg-[#142D24]/90 border border-[#325A48] p-2.5">
          <div className="flex items-center gap-1 text-[10px] text-[#A5B3A7]">
            <Users className="w-3 h-3 text-[#C8A96B]" />
            Squad
          </div>
          <div className="font-mono text-base sm:text-lg font-bold text-[#F2EFE5] mt-0.5">
            {team.squadCount}
            <span className="text-[11px] text-[#A5B3A7] font-normal">/{maxSquadSize}</span>
          </div>
        </div>
      </div>

      {/* Purse Bar */}
      <div className="mt-3">
        <div className="flex justify-between text-[11px] text-[#A5B3A7] mb-1">
          <span>Purse ({team.initialPurse} pts)</span>
          <span>{Math.round(pursePercent)}% left</span>
        </div>
        <div className="h-2 rounded-full bg-[#142D24] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pursePercent}%`,
              backgroundColor: team.primaryColor,
            }}
          />
        </div>
      </div>

      {/* Purchased Players */}
      <div className="mt-4">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#A5B3A7] mb-2">
          Acquired Players ({team.players.length})
        </h4>
        {team.players.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#325A48] py-4 text-center text-xs text-[#A5B3A7]">
            No players yet
          </div>
        ) : (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {team.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#142D24]/85 border border-[#325A48]/80 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F2EFE5] truncate">{p.fullName}</p>
                  <span className="text-[10px] text-[#A5B3A7]">{formatRoleLabel(p.role)}</span>
                </div>
                <span className="font-mono text-xs font-bold text-[#C8A96B] shrink-0">
                  {p.soldPrice ?? 0} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function CenterAuctionCircle({
  state,
  config,
  remainingMs,
  tvSize = false,
}: {
  state: AuctionState;
  config: AuctionConfig;
  remainingMs: number;
  tvSize?: boolean;
}) {
  const player = state.currentPlayer;
  const leadingTeam = state.highestBidderTeam;

  const totalMs = Math.max(1000, config.countdownSeconds * 1000);
  const progress = Math.min(1, Math.max(0, remainingMs / totalMs));
  const seconds = Math.ceil(remainingMs / 1000);

  const svgSize = 400;
  const strokeWidth = 10;
  const radius = (svgSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const isUrgent = state.biddingPhase === 'LIVE' && seconds <= 3 && seconds > 0;
  const ringColor =
    state.biddingPhase === 'SOLD_REVEAL'
      ? '#34D399'
      : state.biddingPhase === 'UNSOLD_REVEAL'
        ? '#EF4444'
        : state.biddingPhase !== 'LIVE'
          ? '#325A48'
          : isUrgent
            ? '#EF4444'
            : seconds <= 5
              ? '#C8A96B'
              : '#34D399';

  const containerSize = tvSize
    ? 'w-[430px] h-[430px] xl:w-[500px] xl:h-[500px]'
    : 'w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] lg:w-[390px] lg:h-[390px] xl:w-[440px] xl:h-[440px]';

  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Subtle outer stadium halo when leading team bids */}
      {leadingTeam && (
        <div
          className="pointer-events-none absolute inset-0 rounded-full opacity-20 blur-2xl transition-colors duration-500"
          style={{ backgroundColor: leadingTeam.primaryColor }}
        />
      )}

      {/* The Round Circle Stage */}
      <div
        className={`relative ${containerSize} rounded-full bg-[#244536] border border-[#325A48] shadow-2xl flex items-center justify-center`}
      >
        {/* Inner decorative cricket pitch ring */}
        <div className="pointer-events-none absolute inset-5 rounded-full border border-dashed border-[#C8A96B]/25" />

        {/* Live Countdown Progress Ring SVG */}
        <svg
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
        >
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(20, 45, 36, 0.9)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="transparent"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 100ms linear, stroke 200ms ease' }}
          />
        </svg>

        {/* Center Pop-Up Content */}
        <div className="relative z-10 w-[78%] h-[78%] rounded-full bg-[#142D24]/95 border border-[#325A48] flex flex-col items-center justify-center text-center p-4 sm:p-6 shadow-inner overflow-hidden">
          <AnimatePresence mode="wait">
            {player ? (
              <motion.div
                key={player.id}
                initial={{ scale: 0.65, opacity: 0, y: 14 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                className="flex flex-col items-center justify-center w-full"
              >
                {/* Live Timer + Phase Badge */}
                <div className="flex items-center gap-1.5 mb-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      state.biddingPhase === 'LIVE'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : state.biddingPhase === 'SOLD_REVEAL'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : state.biddingPhase === 'UNSOLD_REVEAL'
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-[#244536] text-[#C8A96B] border border-[#325A48]'
                    }`}
                  >
                    {state.biddingPhase === 'LIVE' ? (
                      <>
                        <Flame className="w-3 h-3 animate-pulse" />
                        LIVE · {seconds}s
                      </>
                    ) : state.biddingPhase === 'SOLD_REVEAL' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        SOLD
                      </>
                    ) : state.biddingPhase === 'UNSOLD_REVEAL' ? (
                      <>
                        <XCircle className="w-3 h-3" />
                        UNSOLD
                      </>
                    ) : (
                      state.biddingPhase.replace('_', ' ')
                    )}
                  </span>
                </div>

                {/* Player Avatar Pops Up */}
                <motion.div
                  initial={{ scale: 0.75 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.05, type: 'spring', stiffness: 300, damping: 18 }}
                >
                  <PlayerAvatar
                    fullName={player.fullName}
                    photoUrl={player.photoUrl}
                    role={player.role}
                    size={tvSize ? 'lg' : 'md'}
                  />
                </motion.div>

                {/* Player Name & Role */}
                <h2
                  className={`mt-2 font-display font-bold text-[#F2EFE5] leading-tight truncate max-w-full ${
                    tvSize ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl xl:text-3xl'
                  }`}
                >
                  {player.fullName}
                </h2>

                <div className="mt-1 flex items-center justify-center gap-1.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${getRoleBadgeClasses(
                      player.role,
                    )}`}
                  >
                    <RoleIcon role={player.role} className="w-3 h-3" />
                    {formatRoleLabel(player.role)}
                  </span>
                  <span className="font-mono text-[10px] text-[#A5B3A7]">
                    Base {player.basePrice} pts
                  </span>
                </div>

                {/* Current Bid */}
                <motion.div
                  key={state.currentBid}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: 1 }}
                  className="mt-2.5 sm:mt-3 rounded-2xl bg-[#244536] border border-[#C8A96B]/50 px-4 py-1.5 sm:py-2 w-full max-w-[230px]"
                >
                  <p className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#A5B3A7]">
                    {state.currentBid > 0 ? 'Current Bid' : 'Opening Bid'}
                  </p>
                  <p
                    className={`font-mono font-bold text-[#C8A96B] leading-none mt-0.5 ${
                      tvSize ? 'text-4xl' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {state.currentBid > 0 ? state.currentBid : player.basePrice}{' '}
                    <span className="text-xs font-sans">pts</span>
                  </p>
                </motion.div>

                {/* Leading Team */}
                <p className="mt-2 text-[11px] sm:text-xs font-semibold truncate max-w-full">
                  {leadingTeam ? (
                    <span style={{ color: leadingTeam.primaryColor }}>
                      Leading: {leadingTeam.name}
                    </span>
                  ) : (
                    <span className="text-[#A5B3A7]">Awaiting Opening Bid</span>
                  )}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="empty-stage"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center justify-center px-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#244536] border border-[#C8A96B]/45 flex items-center justify-center mb-3">
                  {state.status === 'COMPLETED' ? (
                    <Award className="w-6 h-6 text-[#C8A96B]" />
                  ) : (
                    <Gavel className="w-6 h-6 text-[#C8A96B]" />
                  )}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F2EFE5] leading-tight">
                  {state.status === 'COMPLETED'
                    ? 'Auction Completed'
                    : state.status === 'RUNNING'
                      ? 'Next Player Soon'
                      : 'Arena Circle Ready'}
                </h2>
                <p className="mt-1.5 text-xs text-[#A5B3A7]">
                  {state.status === 'COMPLETED'
                    ? 'All rounds complete'
                    : 'Player pops up here when bidding begins'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export function AuctionCircleArena({
  state,
  config,
  teams,
  remainingMs,
  currentBids,
  tvSize = false,
}: {
  state: AuctionState;
  config: AuctionConfig;
  teams: Team[];
  remainingMs: number;
  currentBids: BidRecord[];
  tvSize?: boolean;
}) {
  const teamLeft = teams[0];
  const teamRight = teams[1];

  return (
    <div className="space-y-4">
      {/* DESKTOP / TABLET: LEFT TEAM + CENTER ROUND CIRCLE + RIGHT TEAM */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left Team (Desktop Left Side) */}
        <div className="hidden lg:block lg:col-span-3">
          {teamLeft && (
            <TeamSideCard
              team={teamLeft}
              maxSquadSize={config.maxSquadSize}
              isLeading={state.highestBidderTeamId === teamLeft.id}
              side="left"
            />
          )}
        </div>

        {/* Center Circle */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          <CenterAuctionCircle
            state={state}
            config={config}
            remainingMs={remainingMs}
            tvSize={tvSize}
          />

          {/* Recent Bid Chips under the circle */}
          {currentBids.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {currentBids.slice(0, 5).map((b, i) => (
                <span
                  key={b.id}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${
                    i === 0
                      ? 'border-[#C8A96B]/60 bg-[#244536] text-[#F2EFE5] font-bold'
                      : 'border-[#325A48] bg-[#142D24]/80 text-[#A5B3A7]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: b.team.primaryColor }}
                  />
                  {b.team.shortName} {b.amount}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Team (Desktop Right Side) */}
        <div className="hidden lg:block lg:col-span-3">
          {teamRight && (
            <TeamSideCard
              team={teamRight}
              maxSquadSize={config.maxSquadSize}
              isLeading={state.highestBidderTeamId === teamRight.id}
              side="right"
            />
          )}
        </div>
      </div>

      {/* MOBILE & TABLET (< 1024px): LEFT & RIGHT TEAMS SIDE-BY-SIDE BELOW CIRCLE */}
      {teamLeft && teamRight && (
        <div className="lg:hidden grid grid-cols-2 gap-2.5 sm:gap-4">
          {[teamLeft, teamRight].map((t, idx) => {
            const isLeading = state.highestBidderTeamId === t.id;
            return (
              <div
                key={t.id}
                className={`rounded-2xl border p-3 sm:p-4 bg-[#244536] shadow-md transition-all ${
                  isLeading ? 'border-[#C8A96B] ring-1 ring-[#C8A96B]/70' : 'border-[#325A48]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="text-[9px] uppercase tracking-wider text-[#A5B3A7]">
                    {idx === 0 ? 'Left Bidder' : 'Right Bidder'}
                  </span>
                  {isLeading && (
                    <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      LEADING
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: t.primaryColor }}
                  >
                    {t.shortName}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm sm:text-base text-[#F2EFE5] truncate leading-tight">
                      {t.name}
                    </p>
                    <p className="text-[10px] text-[#A5B3A7] truncate">Capt: {t.captainName}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-lg sm:text-xl font-bold text-emerald-400">
                    {t.remainingPurse}
                    <span className="text-[10px] font-sans text-[#A5B3A7] ml-0.5">pts</span>
                  </span>
                  <span className="text-[10px] sm:text-xs text-[#A5B3A7] font-mono">
                    {t.squadCount}/{config.maxSquadSize}
                  </span>
                </div>
                <p className="text-[10px] text-[#A5B3A7] mt-0.5">Spent: {t.totalSpent} pts</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
