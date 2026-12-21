import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Crown,
  Flame,
  Layers,
  Maximize2,
  Minimize2,
  Share2,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  XCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuction } from '../context/AuctionContext';
import { ActivityFeed } from '../components/ActivityFeed';
import { CountdownTimer } from '../components/CountdownTimer';
import { formatRoleLabel, getRoleBadgeClasses, PlayerAvatar, RoleIcon } from '../components/PlayerAvatar';
import { SoldUnsoldOverlay } from '../components/SoldUnsoldOverlay';
import { TeamPanel } from '../components/TeamPanel';
import type { PlayerStatus } from '../types';

export function PublicDashboard() {
  const {
    snapshot,
    loading,
    remainingMs,
    announcement,
    dismissAnnouncement,
    tvMode,
    enterTvMode,
    exitTvMode,
    muted,
    toggleMute,
  } = useAuction();

  const [playerFilter, setPlayerFilter] = useState<'ALL' | PlayerStatus>('ALL');
  const [mobileTeamTab, setMobileTeamTab] = useState<0 | 1>(0);
  const [copiedShare, setCopiedShare] = useState(false);

  if (loading || !snapshot) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#C8A96B] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-[#A5B3A7] text-sm">Connecting to Live Auction Arena...</p>
        </div>
      </div>
    );
  }

  const { state, config, teams, players, currentBids, recentActivity } = snapshot;
  const soldPlayers = players.filter((p) => p.status === 'SOLD');
  const unsoldPlayers = players.filter((p) => p.status === 'UNSOLD');
  const availablePlayers = players.filter((p) => p.status === 'AVAILABLE');

  const team1 = teams[0];
  const team2 = teams[1];
  const currentPlayer = state.currentPlayer;
  const leadingTeam = state.highestBidderTeam;

  const filteredPlayers =
    playerFilter === 'ALL' ? players : players.filter((p) => p.status === playerFilter);

  const handleSharePublic = async () => {
    const url = window.location.origin + '/';
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Live Cricket Auction',
          text: 'Watch the live cricket player auction:',
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  };

  // =========================================================================
  // TV / FULL-SCREEN BROADCAST MODE
  // =========================================================================
  if (tvMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[#142D24] text-[#F2EFE5] flex flex-col justify-between p-6 lg:p-10 overflow-hidden">
        <SoldUnsoldOverlay announcement={announcement} onDismiss={dismissAnnouncement} />

        {leadingTeam && (
          <div
            className="pointer-events-none absolute inset-0 opacity-15 blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${leadingTeam.primaryColor}, transparent 65%)`,
            }}
          />
        )}

        <div className="relative flex items-center justify-between gap-4 border-b border-[#325A48] pb-4">
          <div className="flex items-center gap-4">
            <span className="rounded-xl bg-[#C8A96B] px-3.5 py-1 font-display text-lg font-bold uppercase tracking-widest text-[#142D24]">
              LIVE ARENA TV
            </span>
            <span className="font-display text-2xl font-bold tracking-wide text-[#F2EFE5]">
              PREMIER CRICKET AUCTION
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl border border-[#325A48] bg-[#244536] px-4 py-1.5 text-sm font-mono text-[#F2EFE5]">
              Sold: <strong className="text-emerald-400">{soldPlayers.length}</strong> /{' '}
              {players.length}
            </span>
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-xl border border-[#325A48] bg-[#244536] p-2.5 text-[#F2EFE5] hover:border-[#C8A96B]"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? (
                <VolumeX className="w-5 h-5 text-red-400" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#C8A96B]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void exitTvMode()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#325A48] bg-[#244536] hover:bg-[#1B372B] px-4 py-2 text-sm font-semibold text-[#F2EFE5]"
            >
              <Minimize2 className="w-4 h-4 text-[#C8A96B]" />
              Exit TV Mode
            </button>
          </div>
        </div>

        <div className="relative flex-1 grid grid-cols-12 gap-8 items-center my-4 min-h-0">
          {currentPlayer ? (
            <>
              <div className="col-span-5 rounded-3xl border border-[#325A48] bg-[#244536] p-7 flex flex-col items-center text-center shadow-2xl">
                <span className="font-mono text-sm font-bold rounded-lg bg-[#142D24] border border-[#325A48] px-3 py-1 text-[#F2EFE5] mb-4">
                  {currentPlayer.playerCode}
                </span>
                <PlayerAvatar
                  fullName={currentPlayer.fullName}
                  photoUrl={currentPlayer.photoUrl}
                  role={currentPlayer.role}
                  size="xl"
                />
                <h1 className="mt-5 font-display text-5xl xl:text-6xl font-bold text-[#F2EFE5] leading-none">
                  {currentPlayer.fullName}
                </h1>
                <div className="mt-3 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-sm font-bold uppercase tracking-wider ${getRoleBadgeClasses(
                      currentPlayer.role,
                    )}`}
                  >
                    <RoleIcon role={currentPlayer.role} className="w-4 h-4" />
                    {formatRoleLabel(currentPlayer.role)}
                  </span>
                </div>
                {(currentPlayer.battingStyle || currentPlayer.bowlingStyle) && (
                  <p className="mt-3 text-base text-[#A5B3A7]">
                    {[currentPlayer.battingStyle, currentPlayer.bowlingStyle]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                <div className="mt-5 rounded-2xl bg-[#142D24] border border-[#325A48] px-6 py-3">
                  <span className="text-xs uppercase tracking-widest text-[#A5B3A7] block">
                    Base Price
                  </span>
                  <span className="font-mono text-3xl font-bold text-[#C8A96B]">
                    {currentPlayer.basePrice} pts
                  </span>
                </div>
              </div>

              <div className="col-span-7 flex flex-col gap-6">
                <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-8 flex items-center justify-between gap-6 shadow-2xl">
                  <div>
                    <span className="text-sm font-bold uppercase tracking-widest text-[#C8A96B]">
                      {state.biddingPhase === 'LIVE'
                        ? 'LIVE BIDDING'
                        : state.biddingPhase.replace('_', ' ')}
                    </span>
                    <p className="mt-2 text-sm uppercase tracking-widest text-[#A5B3A7]">
                      {state.currentBid > 0 ? 'Current Highest Bid' : 'Opening Bid'}
                    </p>
                    <motion.p
                      key={state.currentBid}
                      initial={{ scale: 0.94 }}
                      animate={{ scale: 1 }}
                      className="font-mono text-7xl xl:text-8xl font-bold text-[#C8A96B] leading-none mt-1"
                    >
                      {state.currentBid > 0 ? state.currentBid : currentPlayer.basePrice}
                      <span className="text-2xl font-sans text-[#C8A96B]/80 ml-2">pts</span>
                    </motion.p>
                  </div>

                  <CountdownTimer
                    remainingMs={remainingMs}
                    totalSeconds={config.countdownSeconds}
                    phase={state.biddingPhase}
                    size={164}
                  />
                </div>

                <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-7 shadow-xl">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#A5B3A7]">
                    Leading Team
                  </p>
                  {leadingTeam ? (
                    <div className="mt-3 flex items-center gap-4">
                      <div
                        className="w-16 h-16 rounded-2xl flex items-center justify-center font-display text-2xl font-bold text-white shadow-xl"
                        style={{
                          background: `linear-gradient(135deg, ${leadingTeam.primaryColor}, ${leadingTeam.secondaryColor})`,
                        }}
                      >
                        {leadingTeam.shortName}
                      </div>
                      <div>
                        <p
                          className="font-display text-4xl xl:text-5xl font-bold"
                          style={{ color: leadingTeam.primaryColor }}
                        >
                          {leadingTeam.name}
                        </p>
                        <p className="text-base text-[#A5B3A7]">
                          Captain: {leadingTeam.captainName} · Remaining Purse:{' '}
                          <strong className="text-emerald-400 font-mono">
                            {leadingTeam.remainingPurse} pts
                          </strong>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 font-display text-3xl text-[#A5B3A7]">
                      Awaiting Opening Bid...
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="col-span-12 text-center py-16">
              <h1 className="font-display text-6xl font-bold text-[#F2EFE5]">
                {state.status === 'COMPLETED' ? 'AUCTION COMPLETED' : 'WAITING FOR NEXT PLAYER'}
              </h1>
              <p className="mt-4 text-xl text-[#A5B3A7]">
                Stay tuned — live player bidding will resume shortly.
              </p>
            </div>
          )}
        </div>

        <div className="relative grid grid-cols-2 gap-6 pt-4 border-t border-[#325A48]">
          {teams.map((t) => (
            <div
              key={t.id}
              className={`rounded-2xl border px-6 py-4 flex items-center justify-between ${
                state.highestBidderTeamId === t.id
                  ? 'border-[#C8A96B] bg-[#244536] ring-2 ring-[#C8A96B]/60'
                  : 'border-[#325A48] bg-[#244536]'
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-xl font-bold text-white"
                  style={{
                    background: `linear-gradient(135deg, ${t.primaryColor}, ${t.secondaryColor})`,
                  }}
                >
                  {t.shortName}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#F2EFE5]">{t.name}</h3>
                  <p className="text-sm text-[#A5B3A7]">
                    Squad: <strong className="text-[#F2EFE5]">{t.squadCount}</strong>/
                    {config.maxSquadSize}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs uppercase tracking-wider text-[#A5B3A7] block">
                  Remaining Purse
                </span>
                <span className="font-mono text-3xl font-bold text-emerald-400">
                  {t.remainingPurse} pts
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STANDARD RESPONSIVE PUBLIC DASHBOARD
  // =========================================================================
  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-4 py-4 sm:py-5 space-y-4 sm:space-y-5">
      <SoldUnsoldOverlay announcement={announcement} onDismiss={dismissAnnouncement} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:flex items-center gap-2 sm:gap-3 w-full lg:w-auto">
          <div className="rounded-xl border border-[#325A48] bg-[#244536] px-3 py-2 flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#A5B3A7]">Sold</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#F2EFE5] leading-none">
                {soldPlayers.length}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-[#325A48] bg-[#244536] px-3 py-2 flex items-center gap-2 shadow-sm">
            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#A5B3A7]">Unsold</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#F2EFE5] leading-none">
                {unsoldPlayers.length}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-[#325A48] bg-[#244536] px-3 py-2 flex items-center gap-2 shadow-sm">
            <Layers className="w-4 h-4 text-[#C8A96B] shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#A5B3A7]">Pool</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#F2EFE5] leading-none">
                {availablePlayers.length}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => void handleSharePublic()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#325A48] bg-[#244536] hover:bg-[#1B372B] px-3.5 py-2 text-xs font-semibold text-[#F2EFE5] min-h-[40px]"
          >
            {copiedShare ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Share2 className="w-4 h-4 text-[#C8A96B]" />
            )}
            {copiedShare ? 'Link Copied' : 'Share Dashboard'}
          </button>

          <button
            type="button"
            onClick={() => void enterTvMode()}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-3.5 py-2 text-xs font-bold text-[#142D24] min-h-[40px] shadow-md"
          >
            <Maximize2 className="w-4 h-4" />
            TV Mode
          </button>
        </div>
      </div>

      {/* MOBILE & TABLET PUBLIC EXPERIENCE (< 1024px) */}
      <div className="lg:hidden space-y-4">
        {currentPlayer ? (
          <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-4 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold rounded-lg bg-[#142D24] border border-[#325A48] px-2.5 py-1 text-[#F2EFE5]">
                {currentPlayer.playerCode}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                  state.biddingPhase === 'LIVE'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : state.biddingPhase === 'SOLD_REVEAL'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : state.biddingPhase === 'UNSOLD_REVEAL'
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-[#142D24] text-[#A5B3A7] border border-[#325A48]'
                }`}
              >
                {state.biddingPhase === 'LIVE' && <Flame className="w-3.5 h-3.5 animate-pulse" />}
                {state.biddingPhase.replace('_', ' ')}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <PlayerAvatar
                fullName={currentPlayer.fullName}
                photoUrl={currentPlayer.photoUrl}
                role={currentPlayer.role}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${getRoleBadgeClasses(
                    currentPlayer.role,
                  )}`}
                >
                  {formatRoleLabel(currentPlayer.role)}
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2EFE5] leading-tight mt-1 truncate">
                  {currentPlayer.fullName}
                </h1>
                <p className="text-xs text-[#A5B3A7] mt-0.5">
                  Base Price:{' '}
                  <strong className="font-mono text-[#C8A96B]">{currentPlayer.basePrice} pts</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#142D24] border border-[#325A48] p-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#A5B3A7]">
                  {state.currentBid > 0 ? 'Current Highest Bid' : 'Opening Bid'}
                </p>
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#C8A96B]">
                  {state.currentBid > 0 ? state.currentBid : currentPlayer.basePrice}{' '}
                  <span className="text-sm font-sans text-[#C8A96B]/80">pts</span>
                </p>
                <p className="text-xs mt-1 truncate text-[#A5B3A7]">
                  Leading:{' '}
                  <strong style={{ color: leadingTeam?.primaryColor ?? '#A5B3A7' }}>
                    {leadingTeam?.name ?? 'Awaiting bid'}
                  </strong>
                </p>
              </div>

              <CountdownTimer
                remainingMs={remainingMs}
                totalSeconds={config.countdownSeconds}
                phase={state.biddingPhase}
                size={96}
              />
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-6 text-center shadow-lg">
            <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">
              {state.status === 'COMPLETED' ? 'Auction Completed' : 'Waiting For Next Player'}
            </h2>
            <p className="text-xs text-[#A5B3A7] mt-1">
              Updates automatically in real time when the auctioneer selects a player.
            </p>
          </div>
        )}

        {team1 && team2 && (
          <div className="grid grid-cols-2 gap-3">
            {[team1, team2].map((t) => (
              <div
                key={t.id}
                className={`rounded-2xl border p-3.5 bg-[#244536] shadow-md ${
                  state.highestBidderTeamId === t.id
                    ? 'border-[#C8A96B] ring-1 ring-[#C8A96B]/60'
                    : 'border-[#325A48]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center font-display text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: t.primaryColor }}
                  >
                    {t.shortName}
                  </span>
                  <p className="font-display font-bold text-sm text-[#F2EFE5] truncate">{t.name}</p>
                </div>
                <p className="mt-2 font-mono text-xl font-bold text-emerald-400">
                  {t.remainingPurse}{' '}
                  <span className="text-[11px] font-sans text-[#A5B3A7]">pts</span>
                </p>
                <p className="text-[11px] text-[#A5B3A7]">
                  Squad: {t.squadCount}/{config.maxSquadSize} · Spent {t.totalSpent}
                </p>
              </div>
            ))}
          </div>
        )}

        {team1 && team2 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#1B372B] p-1.5 border border-[#325A48]">
              {[team1, team2].map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMobileTeamTab(idx as 0 | 1)}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold transition-colors min-h-[42px] truncate ${
                    mobileTeamTab === idx
                      ? 'bg-[#244536] text-[#C8A96B] border border-[#C8A96B]/50'
                      : 'text-[#A5B3A7]'
                  }`}
                >
                  {t.name} ({t.squadCount})
                </button>
              ))}
            </div>

            <TeamPanel
              team={mobileTeamTab === 0 ? team1 : team2}
              maxSquadSize={config.maxSquadSize}
              isLeading={state.highestBidderTeamId === (mobileTeamTab === 0 ? team1.id : team2.id)}
            />
          </div>
        )}

        <ActivityFeed items={recentActivity} />
      </div>

      {/* DESKTOP / LAPTOP CONTROL-ROOM LAYOUT (>= 1024px) */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4 rounded-3xl border border-[#325A48] bg-[#244536] p-6 flex flex-col justify-between shadow-2xl">
          {currentPlayer ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#325A48]">
                  <span className="font-mono text-xs font-bold rounded-lg bg-[#142D24] border border-[#325A48] px-2.5 py-1 text-[#F2EFE5]">
                    {currentPlayer.playerCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${getRoleBadgeClasses(
                      currentPlayer.role,
                    )}`}
                  >
                    <RoleIcon role={currentPlayer.role} className="w-3.5 h-3.5" />
                    {formatRoleLabel(currentPlayer.role)}
                  </span>
                </div>

                <div className="mt-6 flex flex-col items-center text-center">
                  <PlayerAvatar
                    fullName={currentPlayer.fullName}
                    photoUrl={currentPlayer.photoUrl}
                    role={currentPlayer.role}
                    size="xl"
                  />
                  <h1 className="mt-4 font-display text-4xl font-bold text-[#F2EFE5] leading-tight">
                    {currentPlayer.fullName}
                  </h1>
                  <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-[#A5B3A7]">
                    {currentPlayer.battingStyle && (
                      <span>
                        Bat: <strong className="text-[#F2EFE5]">{currentPlayer.battingStyle}</strong>
                      </span>
                    )}
                    {currentPlayer.bowlingStyle && (
                      <span>
                        Bowl:{' '}
                        <strong className="text-[#F2EFE5]">{currentPlayer.bowlingStyle}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-[#325A48] bg-[#142D24]/90 p-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A5B3A7]">
                  Base Price
                </span>
                <span className="font-mono text-2xl font-bold text-[#C8A96B]">
                  {currentPlayer.basePrice} pts
                </span>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <Users className="w-12 h-12 text-[#C8A96B] mb-3" />
              <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">
                {state.status === 'COMPLETED' ? 'Auction Completed' : 'Podium Ready'}
              </h2>
              <p className="text-xs text-[#A5B3A7] mt-2 max-w-xs">
                Waiting for the Auctioneer to bring the next player onto the stage.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-3xl border border-[#325A48] bg-[#244536] p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          {leadingTeam && (
            <div
              className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-15 blur-3xl transition-colors duration-500"
              style={{ backgroundColor: leadingTeam.primaryColor }}
            />
          )}

          <div className="relative flex items-center justify-between pb-4 border-b border-[#325A48]">
            <span className="text-xs font-bold uppercase tracking-widest text-[#A5B3A7]">
              Live Bidding Desk
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                state.biddingPhase === 'LIVE'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : state.biddingPhase === 'SOLD_REVEAL'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : state.biddingPhase === 'UNSOLD_REVEAL'
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-[#142D24] text-[#A5B3A7] border border-[#325A48]'
              }`}
            >
              {state.biddingPhase === 'LIVE' && <Flame className="w-3.5 h-3.5 animate-pulse" />}
              {state.biddingPhase.replace('_', ' ')}
            </span>
          </div>

          <div className="relative my-5 flex flex-col items-center text-center">
            <CountdownTimer
              remainingMs={remainingMs}
              totalSeconds={config.countdownSeconds}
              phase={state.biddingPhase}
              size={140}
            />

            <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-[#A5B3A7]">
              {state.currentBid > 0 ? 'Current Highest Bid' : 'Opening Bid Required'}
            </p>
            <motion.p
              key={state.currentBid}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              className="mt-1 font-mono text-5xl xl:text-6xl font-bold text-[#C8A96B] leading-none"
            >
              {currentPlayer ? (state.currentBid > 0 ? state.currentBid : currentPlayer.basePrice) : 0}
              <span className="text-lg font-sans font-semibold text-[#C8A96B]/80 ml-1.5">pts</span>
            </motion.p>
          </div>

          <div className="relative space-y-3">
            <div className="rounded-2xl border border-[#325A48] bg-[#142D24]/90 p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#A5B3A7]">Leading Team</p>
              {leadingTeam ? (
                <div className="mt-1.5 flex items-center gap-3">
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
                    <p className="text-xs text-[#A5B3A7]">Increment: +{config.bidIncrement} pts</p>
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-base font-semibold text-[#A5B3A7]">Awaiting Opening Bid</p>
              )}
            </div>

            {currentBids.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {currentBids.slice(0, 4).map((b, i) => (
                  <span
                    key={b.id}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                      i === 0
                        ? 'border-[#C8A96B]/60 bg-[#C8A96B]/15 text-[#F2EFE5] font-bold'
                        : 'border-[#325A48] bg-[#142D24] text-[#A5B3A7]'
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
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          {teams.map((t) => {
            const pct = t.initialPurse > 0 ? Math.round((t.remainingPurse / t.initialPurse) * 100) : 0;
            return (
              <div
                key={t.id}
                className={`flex-1 rounded-2xl border bg-[#244536] p-4 flex flex-col justify-between shadow-lg ${
                  state.highestBidderTeamId === t.id
                    ? 'border-[#C8A96B] ring-1 ring-[#C8A96B]/70'
                    : 'border-[#325A48]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-bold text-white shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${t.primaryColor}, ${t.secondaryColor})`,
                        }}
                      >
                        {t.shortName}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-bold text-[#F2EFE5] truncate">
                          {t.name}
                        </h3>
                        <p className="text-[11px] text-[#A5B3A7] flex items-center gap-1">
                          <Crown className="w-3 h-3 text-[#C8A96B]" />
                          {t.captainName}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#A5B3A7] flex items-center justify-end gap-1">
                        <Wallet className="w-3 h-3 text-emerald-400" />
                        Purse
                      </p>
                      <p className="font-mono text-xl font-bold text-emerald-400 leading-none">
                        {t.remainingPurse}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#A5B3A7]">
                    <span>
                      Squad: <strong className="text-[#F2EFE5]">{t.squadCount}</strong>/
                      {config.maxSquadSize}
                    </span>
                    <span>
                      Spent:{' '}
                      <strong className="font-mono text-[#F2EFE5]">{t.totalSpent} pts</strong> ({pct}%
                      left)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-[#142D24] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: t.primaryColor }}
                    />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#325A48]">
                  {t.players.length === 0 ? (
                    <p className="text-[11px] text-[#A5B3A7]">No players acquired yet</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {t.players.map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#142D24] border border-[#325A48] px-2 py-1 text-[11px] text-[#F2EFE5]"
                        >
                          <span className="font-medium truncate max-w-[115px]">{p.fullName}</span>
                          <span className="font-mono font-bold text-[#C8A96B]">{p.soldPrice}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="hidden lg:block lg:col-span-4">
          <ActivityFeed items={recentActivity} />
        </div>

        <section className="lg:col-span-8 rounded-2xl border border-[#325A48] bg-[#244536] p-4 sm:p-5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="flex items-center gap-2 font-display text-lg sm:text-xl font-bold text-[#F2EFE5] uppercase tracking-wide">
              <Users className="w-5 h-5 text-[#C8A96B]" />
              Player Pool & Auction Prices
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'SOLD', 'AVAILABLE', 'UNSOLD'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPlayerFilter(tab)}
                  className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors ${
                    playerFilter === tab
                      ? 'bg-[#C8A96B] text-[#142D24]'
                      : 'bg-[#142D24] text-[#A5B3A7] hover:text-[#F2EFE5] border border-[#325A48]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
            {filteredPlayers.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl border p-3 transition-colors ${
                  p.status === 'ON_AUCTION'
                    ? 'border-[#C8A96B] bg-[#1B372B]'
                    : p.status === 'SOLD'
                      ? 'border-emerald-400/35 bg-[#142D24]/90'
                      : p.status === 'UNSOLD'
                        ? 'border-red-400/30 bg-[#142D24]/60 opacity-85'
                        : 'border-[#325A48] bg-[#142D24]/85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-[#A5B3A7]">{p.playerCode}</span>
                    <h4 className="font-semibold text-sm text-[#F2EFE5] truncate">{p.fullName}</h4>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                      p.status === 'SOLD'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : p.status === 'UNSOLD'
                          ? 'bg-red-500/20 text-red-300'
                          : p.status === 'ON_AUCTION'
                            ? 'bg-[#C8A96B]/25 text-[#C8A96B]'
                            : 'bg-[#244536] text-[#A5B3A7]'
                    }`}
                  >
                    {p.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                      p.role,
                    )}`}
                  >
                    {formatRoleLabel(p.role)}
                  </span>
                  <span className="text-[#A5B3A7]">
                    Base: <strong className="font-mono text-[#F2EFE5]">{p.basePrice}</strong>
                  </span>
                </div>

                {p.status === 'SOLD' && p.team && (
                  <div className="mt-2 pt-2 border-t border-[#325A48] flex items-center justify-between text-xs">
                    <span className="font-semibold truncate" style={{ color: p.team.primaryColor }}>
                      {p.team.name}
                    </span>
                    <span className="font-mono font-bold text-emerald-400">{p.soldPrice} pts</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
