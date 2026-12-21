import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Layers,
  Maximize2,
  Minimize2,
  QrCode,
  Share2,
  Users,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { ActivityFeed } from '../components/ActivityFeed';
import { AudienceComments } from '../components/AudienceComments';
import { AuctionCircleArena } from '../components/AuctionCircleArena';
import { formatRoleLabel, getRoleBadgeClasses } from '../components/PlayerAvatar';
import { QrJoinCard } from '../components/QrJoinCard';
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
  const [showQrModal, setShowQrModal] = useState(false);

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

  const { state, config, teams, players, currentBids, recentActivity, comments } = snapshot;
  const latestComment = comments[comments.length - 1];
  const soldPlayers = players.filter((p) => p.status === 'SOLD');
  const unsoldPlayers = players.filter((p) => p.status === 'UNSOLD');
  const availablePlayers = players.filter((p) => p.status === 'AVAILABLE');

  const team1 = teams[0];
  const team2 = teams[1];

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
  // TV / FULL-SCREEN BROADCAST MODE (Tablet/Desktop/TV only)
  // =========================================================================
  if (tvMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[#142D24] text-[#F2EFE5] flex flex-col justify-between p-6 lg:p-8 overflow-y-auto">
        <SoldUnsoldOverlay announcement={announcement} onDismiss={dismissAnnouncement} />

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

        <div className="my-auto py-4">
          <AuctionCircleArena
            state={state}
            config={config}
            teams={teams}
            remainingMs={remainingMs}
            currentBids={currentBids}
            tvSize
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#A5B3A7] border-t border-[#325A48] pt-3">
          <span>
            {latestComment ? (
              <>
                <strong className="text-[#C8A96B]">Fan Comment:</strong>{' '}
                <strong className="text-[#F2EFE5]">{latestComment.authorName}:</strong>{' '}
                &ldquo;{latestComment.message}&rdquo;
              </>
            ) : (
              'Live synchronized scoreboard · Scan QR to watch and comment'
            )}
          </span>
          <span>Press Esc or click Exit TV Mode to return</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STANDARD RESPONSIVE PUBLIC DASHBOARD (CIRCULAR ARENA + FLANKING TEAMS)
  // =========================================================================
  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-4 py-4 sm:py-5 space-y-5">
      <SoldUnsoldOverlay announcement={announcement} onDismiss={dismissAnnouncement} />

      {/* Top Bar: KPIs + Scanner / Share / TV Mode */}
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
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#325A48] bg-[#244536] hover:bg-[#1B372B] px-3.5 py-2 text-xs font-semibold text-[#F2EFE5] min-h-[40px]"
          >
            <QrCode className="w-4 h-4 text-[#C8A96B]" />
            Scan QR
          </button>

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
            {copiedShare ? 'Link Copied' : 'Share'}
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

      {/* HERO CIRCULAR AUCTION STAGE (LEFT TEAM | CENTER ROUND CIRCLE | RIGHT TEAM) */}
      <AuctionCircleArena
        state={state}
        config={config}
        teams={teams}
        remainingMs={remainingMs}
        currentBids={currentBids}
      />

      {/* MOBILE & TABLET SWITCHABLE FULL SQUAD VIEW (< 1024px) */}
      {team1 && team2 && (
        <div className="lg:hidden space-y-3">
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

      {/* BOTTOM SECTION: Activity Feed | Player Pool | Side Audience Comments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-3 order-2 lg:order-1">
          <ActivityFeed items={recentActivity} />
        </div>

        <section className="lg:col-span-5 order-3 lg:order-2 rounded-2xl border border-[#325A48] bg-[#244536] p-4 sm:p-5 shadow-lg">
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

        <div className="lg:col-span-4 order-1 lg:order-3">
          <AudienceComments comments={comments} teams={teams} />
        </div>
      </div>

      {/* QR Scanner Modal on Public Arena */}
      {showQrModal && (
        <div
          onClick={() => setShowQrModal(false)}
          className="fixed inset-0 z-50 bg-[#0C1C16]/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-lg">
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-[#244536] border border-[#325A48] text-[#F2EFE5] flex items-center justify-center hover:border-[#C8A96B]"
              aria-label="Close QR Modal"
            >
              <X className="w-4 h-4" />
            </button>
            <QrJoinCard />
          </div>
        </div>
      )}
    </div>
  );
}
