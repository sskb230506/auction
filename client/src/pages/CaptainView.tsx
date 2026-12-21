import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Crown,
  Flame,
  Gavel,
  Lock,
  LogOut,
  Shield,
  ShieldAlert,
  TrendingUp,
  Tv,
  User,
  Users,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuction } from '../context/AuctionContext';
import { apiRequest } from '../lib/api';
import { ActivityFeed } from '../components/ActivityFeed';
import { AudienceComments } from '../components/AudienceComments';
import { CountdownTimer } from '../components/CountdownTimer';
import { formatRoleLabel, getRoleBadgeClasses, PlayerAvatar } from '../components/PlayerAvatar';
import { PlayerStageCard } from '../components/PlayerStageCard';
import { SoldUnsoldOverlay } from '../components/SoldUnsoldOverlay';

export function CaptainView() {
  const { user, loading: authLoading, logout } = useAuth();
  const {
    snapshot,
    loading,
    remainingMs,
    announcement,
    dismissAnnouncement,
    muted,
    toggleMute,
  } = useAuction();

  const [searchParams] = useSearchParams();
  const mobileTab = (searchParams.get('tab') as 'auction' | 'team' | 'profile') || 'auction';
  const [desktopSection, setDesktopSection] = useState<'auction' | 'squad' | 'opponent'>('auction');

  const [bidding, setBidding] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null,
  );

  if (authLoading || loading || !snapshot) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#C8A96B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-[#325A48] bg-[#244536] p-8 text-center shadow-xl">
          <Lock className="w-10 h-10 text-[#C8A96B] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">Captain Login Required</h2>
          <p className="text-sm text-[#A5B3A7] mt-2">
            Sign in with your assigned team captain credentials to place live bids.
          </p>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-5 py-2.5 text-sm font-bold text-[#142D24]"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (user.role !== 'CAPTAIN' || !user.teamId) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-[#325A48] bg-[#244536] p-8 text-center shadow-xl">
          <ShieldAlert className="w-10 h-10 text-[#C8A96B] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">Captain Access Only</h2>
          <p className="text-sm text-[#A5B3A7] mt-2">
            You are signed in as {user.role}. Only team captains can access the bidding console.
          </p>
          <Link
            to={user.role === 'ADMIN' ? '/admin' : '/'}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#142D24] hover:bg-[#1B372B] border border-[#325A48] px-5 py-2.5 text-sm font-semibold text-[#F2EFE5]"
          >
            {user.role === 'ADMIN' ? 'Open Auctioneer Panel' : 'Back to Public Arena'}
          </Link>
        </div>
      </div>
    );
  }

  const { state, config, teams, currentBids, recentActivity, comments } = snapshot;
  const myTeam = teams.find((t) => t.id === user.teamId);
  const opponentTeam = teams.find((t) => t.id !== user.teamId);

  if (!myTeam) {
    return (
      <div className="p-8 text-center text-red-300">
        Assigned team could not be loaded. Please contact the Auctioneer.
      </div>
    );
  }

  const currentPlayer = state.currentPlayer;
  const isLive = state.status === 'RUNNING' && state.biddingPhase === 'LIVE' && !!currentPlayer;
  const isHighestBidder = state.highestBidderTeamId === myTeam.id;
  const opponentIsHighest =
    opponentTeam !== undefined && state.highestBidderTeamId === opponentTeam.id;

  const minNextBid = currentPlayer
    ? state.highestBidderTeamId
      ? state.currentBid + config.bidIncrement
      : currentPlayer.basePrice
    : 0;

  const squadFull = myTeam.squadCount >= config.maxSquadSize;
  const insufficientFunds = currentPlayer ? myTeam.remainingPurse < minNextBid : false;

  let disabledReason: string | null = null;
  if (!currentPlayer) disabledReason = 'Waiting for Auctioneer to select a player';
  else if (!isLive) disabledReason = 'Bidding is currently not live';
  else if (isHighestBidder) disabledReason = 'You currently hold the highest bid';
  else if (squadFull) disabledReason = `Maximum squad size (${config.maxSquadSize}) reached`;
  else if (insufficientFunds)
    disabledReason = `Insufficient purse (${myTeam.remainingPurse} pts left, need ${minNextBid} pts)`;

  const placeBid = async (amount: number) => {
    setBidding(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ bidAmount: number; playerName: string }>(
        '/api/captain/bid',
        {
          method: 'POST',
          body: JSON.stringify({
            amount,
            expectedCurrentBid: state.currentBid,
          }),
        },
      );
      setFeedback({
        type: 'success',
        text: `Bid placed: ${res.bidAmount} pts for ${res.playerName}`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Bid rejected',
      });
    } finally {
      setBidding(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-4 py-4 sm:py-6">
      <SoldUnsoldOverlay announcement={announcement} onDismiss={dismissAnnouncement} />

      {/* =================================================================== */}
      {/* MOBILE-FIRST CAPTAIN EXPERIENCE (320px–1023px)                      */}
      {/* =================================================================== */}
      <div className="lg:hidden space-y-4">
        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-3.5 shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A5B3A7]">
                Your Remaining Purse
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-400 leading-tight">
                {myTeam.remainingPurse}{' '}
                <span className="text-xs font-sans text-[#A5B3A7]">pts</span>
              </p>
              <p className="text-[11px] text-[#A5B3A7] mt-0.5">
                {myTeam.shortName} · Squad {myTeam.squadCount}/{config.maxSquadSize} · Spent{' '}
                {myTeam.totalSpent}
              </p>
            </div>

            {opponentTeam && (
              <div className="text-right rounded-xl bg-[#142D24] border border-[#325A48] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#A5B3A7]">
                  Opponent ({opponentTeam.shortName})
                </p>
                <p
                  className="font-mono text-base font-bold"
                  style={{ color: opponentTeam.primaryColor }}
                >
                  {opponentTeam.remainingPurse} pts
                </p>
                <p className="text-[10px] text-[#A5B3A7]">
                  Squad {opponentTeam.squadCount}/{config.maxSquadSize}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* TAB: AUCTION */}
        {mobileTab === 'auction' && (
          <div className="space-y-4">
            {currentPlayer ? (
              <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-4 shadow-xl space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs rounded-lg bg-[#142D24] border border-[#325A48] px-2.5 py-1 text-[#F2EFE5]">
                    {currentPlayer.playerCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                      isLive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-[#142D24] text-[#A5B3A7] border border-[#325A48]'
                    }`}
                  >
                    {isLive && <Flame className="w-3.5 h-3.5 animate-pulse" />}
                    {state.biddingPhase.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <PlayerAvatar
                    fullName={currentPlayer.fullName}
                    photoUrl={currentPlayer.photoUrl}
                    role={currentPlayer.role}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${getRoleBadgeClasses(
                        currentPlayer.role,
                      )}`}
                    >
                      {formatRoleLabel(currentPlayer.role)}
                    </span>
                    <h2 className="font-display text-2xl font-bold text-[#F2EFE5] leading-tight mt-1 truncate">
                      {currentPlayer.fullName}
                    </h2>
                    <p className="text-xs text-[#A5B3A7] mt-0.5">
                      Base:{' '}
                      <strong className="font-mono text-[#C8A96B]">
                        {currentPlayer.basePrice} pts
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#142D24] border border-[#325A48] p-3.5">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-[#A5B3A7]">
                      {state.currentBid > 0 ? 'Current Highest Bid' : 'Opening Bid'}
                    </p>
                    <p className="font-mono text-3xl font-bold text-[#C8A96B]">
                      {state.currentBid > 0 ? state.currentBid : currentPlayer.basePrice}{' '}
                      <span className="text-xs font-sans text-[#C8A96B]/80">pts</span>
                    </p>
                    <p className="text-xs mt-1 truncate text-[#A5B3A7]">
                      Leading:{' '}
                      <strong
                        style={{
                          color: state.highestBidderTeam?.primaryColor ?? '#A5B3A7',
                        }}
                      >
                        {state.highestBidderTeam?.name ?? 'No bids yet'}
                      </strong>
                    </p>
                  </div>

                  <CountdownTimer
                    remainingMs={remainingMs}
                    totalSeconds={config.countdownSeconds}
                    phase={state.biddingPhase}
                    size={88}
                  />
                </div>

                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                    isHighestBidder
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                      : opponentIsHighest
                        ? 'border-[#C8A96B]/60 bg-[#C8A96B]/15 text-[#F2EFE5]'
                        : 'border-[#325A48] bg-[#142D24] text-[#F2EFE5]'
                  }`}
                >
                  {isHighestBidder ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>YOU ARE THE HIGHEST BIDDER</span>
                    </>
                  ) : opponentIsHighest && opponentTeam ? (
                    <>
                      <Gavel className="w-4 h-4 shrink-0 text-[#C8A96B]" />
                      <span>{opponentTeam.name} leads — Tap BID to outbid!</span>
                    </>
                  ) : (
                    <>
                      <Gavel className="w-4 h-4 shrink-0 text-[#C8A96B]" />
                      <span>Next Bid: {minNextBid} pts</span>
                    </>
                  )}
                </div>

                {feedback && (
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                      feedback.type === 'success'
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-red-400/50 bg-red-950/50 text-red-200'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {disabledReason && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-xs text-[#C8A96B]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{disabledReason}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!!disabledReason || bidding}
                  onClick={() => void placeBid(minNextBid)}
                  className="w-full min-h-[58px] rounded-2xl bg-[#C8A96B] hover:bg-[#D8BC82] active:scale-[0.99] disabled:bg-[#1B372B] disabled:text-[#A5B3A7]/50 disabled:cursor-not-allowed py-4 px-5 font-display text-2xl font-bold text-[#142D24] shadow-lg transition-all flex items-center justify-center gap-2.5"
                >
                  <Gavel className="w-6 h-6" />
                  {bidding ? 'PLACING BID...' : `BID ${minNextBid} PTS`}
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  {[2, 5].map((mult) => {
                    const jumpAmount = minNextBid + config.bidIncrement * (mult - 1);
                    const canAfford = myTeam.remainingPurse >= jumpAmount;
                    return (
                      <button
                        key={mult}
                        type="button"
                        disabled={!!disabledReason || !canAfford || bidding}
                        onClick={() => void placeBid(jumpAmount)}
                        className="min-h-[48px] rounded-xl border border-[#C8A96B]/45 bg-[#142D24] hover:bg-[#1B372B] disabled:border-[#325A48] disabled:text-[#A5B3A7]/40 py-2 px-3 text-xs font-bold text-[#F2EFE5]"
                      >
                        Jump +{config.bidIncrement * mult} ({jumpAmount} pts)
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-8 text-center shadow-lg">
                <Gavel className="w-10 h-10 text-[#C8A96B] mx-auto mb-3" />
                <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">
                  {state.status === 'COMPLETED' ? 'Auction Completed' : 'Waiting For Next Player'}
                </h2>
                <p className="text-xs text-[#A5B3A7] mt-1">
                  Your bid controls will activate as soon as the auctioneer opens bidding.
                </p>
              </div>
            )}

            <ActivityFeed items={recentActivity} />
            <AudienceComments comments={comments} teams={teams} />
          </div>
        )}

        {/* TAB: MY TEAM */}
        {mobileTab === 'team' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 grid grid-cols-3 gap-2 text-center shadow-md">
              <div>
                <p className="text-[10px] uppercase text-[#A5B3A7]">Remaining</p>
                <p className="font-mono text-lg font-bold text-emerald-400">
                  {myTeam.remainingPurse}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#A5B3A7]">Total Spent</p>
                <p className="font-mono text-lg font-bold text-[#F2EFE5]">{myTeam.totalSpent}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#A5B3A7]">Squad</p>
                <p className="font-mono text-lg font-bold text-[#C8A96B]">
                  {myTeam.squadCount}/{config.maxSquadSize}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-lg font-bold text-[#F2EFE5] uppercase tracking-wide">
                Purchased Players ({myTeam.players.length})
              </h3>
              {myTeam.players.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#325A48] p-8 text-center text-sm text-[#A5B3A7]">
                  You have not purchased any players yet.
                </div>
              ) : (
                myTeam.players.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#325A48] bg-[#244536] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar
                        fullName={p.fullName}
                        photoUrl={p.photoUrl}
                        role={p.role}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F2EFE5] truncate">{p.fullName}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                              p.role,
                            )}`}
                          >
                            {formatRoleLabel(p.role)}
                          </span>
                          <span className="font-mono text-[10px] text-[#A5B3A7]">
                            {p.playerCode}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-base font-bold text-[#C8A96B] shrink-0">
                      {p.soldPrice ?? 0} pts
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: PROFILE */}
        {mobileTab === 'profile' && (
          <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-5 space-y-5 shadow-lg">
            <div className="flex items-center gap-3.5">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center font-display text-xl font-bold text-white"
                style={{
                  background: `linear-gradient(135deg, ${myTeam.primaryColor}, ${myTeam.secondaryColor})`,
                }}
              >
                {myTeam.shortName}
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">{myTeam.name}</h2>
                <p className="text-xs text-[#A5B3A7] flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-[#C8A96B]" />
                  Captain: {myTeam.captainName} ({user.username})
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#325A48]">
              <button
                type="button"
                onClick={toggleMute}
                className="w-full min-h-[48px] rounded-xl border border-[#325A48] bg-[#142D24] px-4 py-3 flex items-center justify-between text-sm font-semibold text-[#F2EFE5]"
              >
                <span>Auction Sound Effects</span>
                {muted ? (
                  <span className="inline-flex items-center gap-1.5 text-red-400">
                    <VolumeX className="w-4 h-4" /> Muted
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    <Volume2 className="w-4 h-4" /> Enabled
                  </span>
                )}
              </button>

              <Link
                to="/"
                className="w-full min-h-[48px] rounded-xl border border-[#325A48] bg-[#142D24] px-4 py-3 flex items-center justify-between text-sm font-semibold text-[#F2EFE5]"
              >
                <span>Open Public Arena View</span>
                <Tv className="w-4 h-4 text-[#C8A96B]" />
              </Link>

              <button
                type="button"
                onClick={logout}
                className="w-full min-h-[48px] rounded-xl border border-red-400/40 bg-red-950/40 px-4 py-3 flex items-center justify-center gap-2 text-sm font-bold text-red-200"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* DESKTOP / LAPTOP CAPTAIN DASHBOARD (>= 1024px) WITH SIDEBAR NAV     */}
      {/* =================================================================== */}
      <div className="hidden lg:flex gap-6 items-start">
        <aside className="w-64 shrink-0 rounded-3xl border border-[#325A48] bg-[#244536] p-5 sticky top-20 space-y-5 shadow-xl">
          <div className="flex items-center gap-3 pb-4 border-b border-[#325A48]">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-display text-base font-bold text-white shadow-md shrink-0"
              style={{
                background: `linear-gradient(135deg, ${myTeam.primaryColor}, ${myTeam.secondaryColor})`,
              }}
            >
              {myTeam.shortName}
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-[#F2EFE5] truncate">
                {myTeam.name}
              </p>
              <p className="text-[11px] text-[#A5B3A7] flex items-center gap-1 truncate">
                <Crown className="w-3 h-3 text-[#C8A96B] shrink-0" />
                {myTeam.captainName}
              </p>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="Captain Desktop Sidebar">
            {[
              { id: 'auction' as const, label: 'Live Bidding Desk', icon: Gavel },
              { id: 'squad' as const, label: `My Squad (${myTeam.squadCount})`, icon: Users },
              { id: 'opponent' as const, label: 'Opponent Intel', icon: Shield },
            ].map((item) => {
              const Icon = item.icon;
              const active = desktopSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDesktopSection(item.id)}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#142D24] text-[#C8A96B] border border-[#C8A96B]/50'
                      : 'text-[#A5B3A7] hover:bg-[#1B372B] hover:text-[#F2EFE5] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <Link
              to="/history"
              className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#A5B3A7] hover:bg-[#1B372B] hover:text-[#F2EFE5]"
            >
              <BarChart3 className="w-4 h-4" />
              <span>History & Stats</span>
            </Link>

            <Link
              to="/"
              className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#A5B3A7] hover:bg-[#1B372B] hover:text-[#F2EFE5]"
            >
              <Tv className="w-4 h-4" />
              <span>Public Arena</span>
            </Link>
          </nav>

          <div className="space-y-2.5 pt-4 border-t border-[#325A48]">
            <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-[#A5B3A7]">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                Remaining Purse
              </div>
              <p className="font-mono text-2xl font-bold text-emerald-400 mt-0.5">
                {myTeam.remainingPurse} pts
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-2.5">
                <p className="text-[10px] text-[#A5B3A7]">Spent</p>
                <p className="font-mono text-base font-bold text-[#F2EFE5]">{myTeam.totalSpent}</p>
              </div>
              <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-2.5">
                <p className="text-[10px] text-[#A5B3A7]">Squad</p>
                <p className="font-mono text-base font-bold text-[#F2EFE5]">
                  {myTeam.squadCount}/{config.maxSquadSize}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#325A48] flex items-center justify-between text-xs text-[#A5B3A7]">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              {user.username}
            </span>
            <button
              type="button"
              onClick={logout}
              className="text-red-300 hover:text-red-200 font-semibold"
            >
              Logout
            </button>
          </div>
        </aside>

        <div className="flex-1 min-w-0 space-y-6">
          {desktopSection === 'auction' && (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8 space-y-5">
                  <PlayerStageCard
                    state={state}
                    config={config}
                    remainingMs={remainingMs}
                    currentBids={currentBids}
                  />

                  <div className="rounded-3xl border border-[#325A48] bg-[#244536] p-6 shadow-xl space-y-4">
                    {currentPlayer && (
                      <div
                        className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                          isHighestBidder
                            ? 'border-emerald-400/60 bg-emerald-500/15'
                            : opponentIsHighest
                              ? 'border-[#C8A96B]/60 bg-[#C8A96B]/15'
                              : 'border-[#325A48] bg-[#142D24]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {isHighestBidder ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                          ) : (
                            <Gavel className="w-6 h-6 text-[#C8A96B] shrink-0" />
                          )}
                          <div>
                            <p className="font-display text-xl font-bold text-[#F2EFE5]">
                              {isHighestBidder
                                ? 'YOU HOLD THE HIGHEST BID!'
                                : opponentIsHighest && opponentTeam
                                  ? `${opponentTeam.name} holds the highest bid (${state.currentBid} pts)`
                                  : `Opening bid starts at ${currentPlayer.basePrice} pts`}
                            </p>
                            <p className="text-xs text-[#A5B3A7]">
                              {isHighestBidder
                                ? 'Hold steady — countdown is running in your favor.'
                                : opponentTeam
                                  ? `Opponent purse remaining: ${opponentTeam.remainingPurse} pts (${opponentTeam.squadCount}/${config.maxSquadSize} players)`
                                  : 'Place the opening bid to start the race.'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {feedback && (
                      <div
                        className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                          feedback.type === 'success'
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                            : 'border-red-400/50 bg-red-950/50 text-red-200'
                        }`}
                      >
                        {feedback.text}
                      </div>
                    )}

                    {disabledReason && (
                      <div className="flex items-center gap-2 rounded-xl border border-[#325A48] bg-[#142D24] px-4 py-2.5 text-xs text-[#C8A96B]">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{disabledReason}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3">
                      <button
                        type="button"
                        disabled={!!disabledReason || bidding}
                        onClick={() => void placeBid(minNextBid)}
                        className="col-span-2 rounded-2xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:bg-[#1B372B] disabled:text-[#A5B3A7]/40 disabled:cursor-not-allowed py-4 px-6 font-display text-2xl font-bold text-[#142D24] shadow-lg transition-all flex items-center justify-center gap-2.5"
                      >
                        <Gavel className="w-6 h-6" />
                        {bidding
                          ? 'Placing Bid...'
                          : currentPlayer
                            ? `PLACE BID — ${minNextBid} PTS`
                            : 'NO PLAYER ACTIVE'}
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        {[2, 5].map((mult) => {
                          const jumpAmount = minNextBid + config.bidIncrement * (mult - 1);
                          const canAffordJump = myTeam.remainingPurse >= jumpAmount;
                          return (
                            <button
                              key={mult}
                              type="button"
                              disabled={!!disabledReason || !canAffordJump || bidding}
                              onClick={() => void placeBid(jumpAmount)}
                              className="rounded-2xl border border-[#C8A96B]/45 bg-[#142D24] hover:bg-[#1B372B] disabled:border-[#325A48] disabled:text-[#A5B3A7]/40 disabled:cursor-not-allowed px-3 py-3 text-center transition-colors"
                            >
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#C8A96B]">
                                +{config.bidIncrement * mult}
                              </span>
                              <span className="font-mono text-base font-bold text-[#F2EFE5]">
                                {currentPlayer ? jumpAmount : '--'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="xl:col-span-4 space-y-5">
                  {opponentTeam && (
                    <div
                      className={`rounded-2xl border bg-[#244536] p-5 space-y-3 shadow-lg ${
                        opponentIsHighest
                          ? 'border-[#C8A96B] ring-1 ring-[#C8A96B]/60'
                          : 'border-[#325A48]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#A5B3A7]">
                          Opponent Team Status
                        </span>
                        {opponentIsHighest && (
                          <span className="rounded-full bg-[#C8A96B]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#C8A96B]">
                            LEADING
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-white"
                          style={{
                            background: `linear-gradient(135deg, ${opponentTeam.primaryColor}, ${opponentTeam.secondaryColor})`,
                          }}
                        >
                          {opponentTeam.shortName}
                        </div>
                        <div>
                          <h3 className="font-display text-xl font-bold text-[#F2EFE5]">
                            {opponentTeam.name}
                          </h3>
                          <p className="text-xs text-[#A5B3A7]">
                            Captain: {opponentTeam.captainName}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-2.5">
                          <p className="text-[10px] text-[#A5B3A7]">Purse</p>
                          <p className="font-mono text-base font-bold text-emerald-400">
                            {opponentTeam.remainingPurse}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-2.5">
                          <p className="text-[10px] text-[#A5B3A7]">Spent</p>
                          <p className="font-mono text-base font-bold text-[#F2EFE5]">
                            {opponentTeam.totalSpent}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-2.5">
                          <p className="text-[10px] text-[#A5B3A7]">Squad</p>
                          <p className="font-mono text-base font-bold text-[#F2EFE5]">
                            {opponentTeam.squadCount}/{config.maxSquadSize}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <ActivityFeed items={recentActivity} />
                  <AudienceComments comments={comments} teams={teams} />
                </div>
              </div>

              <section className="rounded-3xl border border-[#325A48] bg-[#244536] p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold text-[#F2EFE5] uppercase tracking-wide flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#C8A96B]" />
                    Purchased Players Grid ({myTeam.players.length}/{config.maxSquadSize})
                  </h2>
                  <span className="text-xs text-[#A5B3A7] font-mono">
                    Total Spending: {myTeam.totalSpent} pts
                  </span>
                </div>

                {myTeam.players.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#325A48] py-8 text-center text-sm text-[#A5B3A7]">
                    No players purchased yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {myTeam.players.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-[#325A48] bg-[#142D24] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            fullName={p.fullName}
                            photoUrl={p.photoUrl}
                            role={p.role}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#F2EFE5] truncate">{p.fullName}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                                  p.role,
                                )}`}
                              >
                                {formatRoleLabel(p.role)}
                              </span>
                              <span className="font-mono text-[10px] text-[#A5B3A7]">
                                {p.playerCode}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-lg font-bold text-[#C8A96B] shrink-0">
                          {p.soldPrice ?? 0} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {desktopSection === 'squad' && (
            <section className="rounded-3xl border border-[#325A48] bg-[#244536] p-6 space-y-5 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">
                    {myTeam.name} — Full Squad
                  </h2>
                  <p className="text-xs text-[#A5B3A7]">
                    {myTeam.squadCount}/{config.maxSquadSize} players · {myTeam.remainingPurse} pts
                    remaining
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDesktopSection('auction')}
                  className="rounded-xl bg-[#C8A96B] px-4 py-2 text-xs font-bold text-[#142D24]"
                >
                  Back to Bidding Desk
                </button>
              </div>
              {myTeam.players.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#325A48] py-12 text-center text-sm text-[#A5B3A7]">
                  No players purchased yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {myTeam.players.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-[#325A48] bg-[#142D24] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar
                          fullName={p.fullName}
                          photoUrl={p.photoUrl}
                          role={p.role}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F2EFE5] truncate">{p.fullName}</p>
                          <span
                            className={`inline-block mt-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                              p.role,
                            )}`}
                          >
                            {formatRoleLabel(p.role)}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-lg font-bold text-[#C8A96B] shrink-0">
                        {p.soldPrice ?? 0} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {desktopSection === 'opponent' && opponentTeam && (
            <section className="rounded-3xl border border-[#325A48] bg-[#244536] p-6 space-y-5 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">
                    {opponentTeam.name} — Opponent Scouting
                  </h2>
                  <p className="text-xs text-[#A5B3A7]">
                    Captain: {opponentTeam.captainName} · Remaining Purse:{' '}
                    <strong className="text-emerald-400 font-mono">
                      {opponentTeam.remainingPurse} pts
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDesktopSection('auction')}
                  className="rounded-xl bg-[#C8A96B] px-4 py-2 text-xs font-bold text-[#142D24]"
                >
                  Back to Bidding Desk
                </button>
              </div>
              {opponentTeam.players.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#325A48] py-12 text-center text-sm text-[#A5B3A7]">
                  Opponent has not purchased any players yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {opponentTeam.players.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-[#325A48] bg-[#142D24] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F2EFE5] truncate">{p.fullName}</p>
                        <span
                          className={`inline-block mt-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                            p.role,
                          )}`}
                        >
                          {formatRoleLabel(p.role)}
                        </span>
                      </div>
                      <span className="font-mono text-lg font-bold text-[#C8A96B] shrink-0">
                        {p.soldPrice ?? 0} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
