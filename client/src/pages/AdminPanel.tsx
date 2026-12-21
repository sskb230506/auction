import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Flag,
  Lock,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Settings,
  ShieldAlert,
  SkipForward,
  Trash2,
  Undo2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuction } from '../context/AuctionContext';
import { apiRequest, getExportUrl } from '../lib/api';
import { CountdownTimer } from '../components/CountdownTimer';
import { formatRoleLabel, getRoleBadgeClasses } from '../components/PlayerAvatar';
import { QrJoinCard } from '../components/QrJoinCard';
import type { Player, PlayerRole, Team } from '../types';

export function AdminPanel() {
  const { user, loading: authLoading } = useAuth();
  const { snapshot, loading, remainingMs } = useAuction();

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedNextPlayerId, setSelectedNextPlayerId] = useState<string>('');

  const [defaultPurse, setDefaultPurse] = useState(1000);
  const [maxSquadSize, setMaxSquadSize] = useState(12);
  const [bidIncrement, setBidIncrement] = useState(10);
  const [countdownSeconds, setCountdownSeconds] = useState(10);

  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [playerCode, setPlayerCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<PlayerRole>('BATSMAN');
  const [battingStyle, setBattingStyle] = useState('');
  const [bowlingStyle, setBowlingStyle] = useState('');
  const [basePrice, setBasePrice] = useState(50);
  const [photoUrl, setPhotoUrl] = useState('');

  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDeleteAuditModal, setShowDeleteAuditModal] = useState(false);
  const [deleteAuditInput, setDeleteAuditInput] = useState('');
  const [showScannerModal, setShowScannerModal] = useState(false);

  useEffect(() => {
    if (snapshot?.config) {
      setDefaultPurse(snapshot.config.defaultPurse);
      setMaxSquadSize(snapshot.config.maxSquadSize);
      setBidIncrement(snapshot.config.bidIncrement);
      setCountdownSeconds(snapshot.config.countdownSeconds);
    }
  }, [snapshot?.config]);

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
          <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">Admin Login Required</h2>
          <p className="text-sm text-[#A5B3A7] mt-2">
            Sign in with Auctioneer Admin credentials to manage the live auction.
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

  if (user.role !== 'ADMIN') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-[#325A48] bg-[#244536] p-8 text-center shadow-xl">
          <ShieldAlert className="w-10 h-10 text-[#C8A96B] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-bold text-[#F2EFE5]">Auctioneer Access Only</h2>
          <p className="text-sm text-[#A5B3A7] mt-2">
            Captains cannot access auctioneer controls or modify player/budget settings.
          </p>
          <Link
            to="/captain"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#142D24] hover:bg-[#1B372B] border border-[#325A48] px-5 py-2.5 text-sm font-semibold text-[#F2EFE5]"
          >
            Return to Captain Console
          </Link>
        </div>
      </div>
    );
  }

  const { state, config, teams, players, history, sessionAudits } = snapshot;
  const availablePlayers = players.filter((p) => p.status === 'AVAILABLE');
  const unsoldPlayers = players.filter((p) => p.status === 'UNSOLD');
  const canEditPlayers = state.status === 'NOT_STARTED';

  const runAction = async (
    key: string,
    fn: () => Promise<unknown>,
    successMsg?: string,
  ) => {
    setBusyAction(key);
    setNotice(null);
    try {
      await fn();
      if (successMsg) setNotice({ type: 'success', text: successMsg });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Operation failed',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(
      'config',
      () =>
        apiRequest('/api/admin/config', {
          method: 'PUT',
          body: JSON.stringify({
            defaultPurse: Number(defaultPurse),
            maxSquadSize: Number(maxSquadSize),
            bidIncrement: Number(bidIncrement),
            countdownSeconds: Number(countdownSeconds),
          }),
        }),
      'Auction configuration updated',
    );
  };

  const resetPlayerForm = () => {
    setEditingPlayerId(null);
    setPlayerCode('');
    setFullName('');
    setRole('BATSMAN');
    setBattingStyle('');
    setBowlingStyle('');
    setBasePrice(50);
    setPhotoUrl('');
  };

  const startEditPlayer = (p: Player) => {
    setEditingPlayerId(p.id);
    setPlayerCode(p.playerCode);
    setFullName(p.fullName);
    setRole(p.role);
    setBattingStyle(p.battingStyle ?? '');
    setBowlingStyle(p.bowlingStyle ?? '');
    setBasePrice(p.basePrice);
    setPhotoUrl(p.photoUrl ?? '');
  };

  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      playerCode: playerCode.trim(),
      fullName: fullName.trim(),
      role,
      battingStyle: battingStyle.trim() || null,
      bowlingStyle: bowlingStyle.trim() || null,
      basePrice: Number(basePrice),
      photoUrl: photoUrl.trim() || null,
    };

    if (editingPlayerId) {
      await runAction(
        'save-player',
        () =>
          apiRequest(`/api/admin/players/${editingPlayerId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          }),
        'Player updated',
      );
      resetPlayerForm();
    } else {
      await runAction(
        'save-player',
        () =>
          apiRequest('/api/admin/players', {
            method: 'POST',
            body: JSON.stringify(payload),
          }),
        'Player added to pool',
      );
      resetPlayerForm();
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    await runAction(
      'bulk',
      () => apiRequest('/api/admin/players/bulk', { method: 'POST', body: formData }),
      `Uploaded players from ${file.name}`,
    );
    e.target.value = '';
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    await runAction(
      'save-team',
      () =>
        apiRequest(`/api/admin/teams/${editingTeam.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: editingTeam.name,
            shortName: editingTeam.shortName,
            captainName: editingTeam.captainName,
            primaryColor: editingTeam.primaryColor,
            secondaryColor: editingTeam.secondaryColor,
          }),
        }),
      `Updated ${editingTeam.name}`,
    );
    setEditingTeam(null);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-4 py-5 sm:py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F2EFE5]">
            Auctioneer Control Panel
          </h1>
          <p className="text-sm text-[#A5B3A7]">
            Manage live bidding rounds, player pool, team profiles, and auction rules
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowScannerModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-4 py-2 text-xs font-bold text-[#142D24] shadow-md"
          >
            <QrCode className="w-4 h-4" />
            Live Scanner QR
          </button>

          <button
            type="button"
            disabled={!!busyAction}
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A96B]/50 bg-[#244536] hover:bg-[#1B372B] px-4 py-2 text-xs font-bold text-[#C8A96B]"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Auction Session
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.type === 'success'
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
              : 'border-red-400/50 bg-red-950/50 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Top Grid: Live Controls + Stage Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#325A48] bg-[#244536] p-5 space-y-5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#F2EFE5] uppercase tracking-wide">
              Live Round Controls
            </h2>
            <span className="text-xs text-[#A5B3A7]">
              Pool: <strong className="text-[#F2EFE5]">{availablePlayers.length}</strong> available ·{' '}
              <strong className="text-red-300">{unsoldPlayers.length}</strong> unsold
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              disabled={state.status === 'RUNNING' || state.status === 'COMPLETED' || !!busyAction}
              onClick={() => {
                const wasNotStarted = state.status === 'NOT_STARTED';
                void runAction(
                  'start',
                  async () => {
                    await apiRequest('/api/admin/auction/start', { method: 'POST' });
                    if (wasNotStarted) setShowScannerModal(true);
                  },
                  'Auction started — Live Scanner QR generated!',
                );
              }}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#142D24] disabled:text-[#A5B3A7]/40 py-2.5 px-3 text-xs font-bold text-[#142D24] flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4" />
              Start Auction
            </button>

            <button
              type="button"
              disabled={state.status !== 'RUNNING' || !!busyAction}
              onClick={() =>
                void runAction(
                  'pause',
                  () => apiRequest('/api/admin/auction/pause', { method: 'POST' }),
                  'Auction paused',
                )
              }
              className="rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:bg-[#142D24] disabled:text-[#A5B3A7]/40 py-2.5 px-3 text-xs font-bold text-[#142D24] flex items-center justify-center gap-1.5"
            >
              <Pause className="w-4 h-4" />
              Pause Auction
            </button>

            <button
              type="button"
              disabled={history.length === 0 || state.biddingPhase === 'LIVE' || !!busyAction}
              onClick={() =>
                void runAction(
                  'undo',
                  () => apiRequest('/api/admin/auction/undo', { method: 'POST' }),
                  'Undid last auction result',
                )
              }
              className="rounded-xl border border-[#325A48] bg-[#142D24] hover:bg-[#1B372B] disabled:opacity-40 py-2.5 px-3 text-xs font-bold text-[#F2EFE5] flex items-center justify-center gap-1.5"
            >
              <Undo2 className="w-4 h-4 text-[#C8A96B]" />
              Undo Last Result
            </button>

            <button
              type="button"
              disabled={
                state.status === 'COMPLETED' || state.biddingPhase === 'LIVE' || !!busyAction
              }
              onClick={() =>
                void runAction(
                  'complete',
                  () => apiRequest('/api/admin/auction/complete', { method: 'POST' }),
                  'Auction marked as completed',
                )
              }
              className="rounded-xl border border-[#C8A96B]/45 bg-[#142D24] hover:bg-[#1B372B] disabled:opacity-40 py-2.5 px-3 text-xs font-bold text-[#C8A96B] flex items-center justify-center gap-1.5"
            >
              <Flag className="w-4 h-4" />
              Complete Auction
            </button>
          </div>

          <div className="rounded-xl border border-[#325A48] bg-[#142D24]/90 p-4 space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A5B3A7]">
              Select Next Player ({availablePlayers.length} available)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                value={selectedNextPlayerId}
                onChange={(e) => setSelectedNextPlayerId(e.target.value)}
                className="flex-1 rounded-xl border border-[#325A48] bg-[#1B372B] px-3 py-2.5 text-sm text-[#F2EFE5] focus:border-[#C8A96B] focus:outline-none"
              >
                <option value="">Auto-pick next in queue</option>
                {availablePlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.playerCode} — {p.fullName} ({formatRoleLabel(p.role)}, Base: {p.basePrice}{' '}
                    pts)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={
                  availablePlayers.length === 0 ||
                  state.biddingPhase === 'LIVE' ||
                  state.status === 'COMPLETED' ||
                  !!busyAction
                }
                onClick={() => {
                  const wasNotStarted = state.status === 'NOT_STARTED';
                  void runAction(
                    'next',
                    async () => {
                      await apiRequest('/api/admin/auction/next-player', {
                        method: 'POST',
                        body: JSON.stringify({
                          playerId: selectedNextPlayerId || undefined,
                          autoStart: true,
                        }),
                      });
                      if (wasNotStarted) setShowScannerModal(true);
                    },
                    'Loaded next player and opened live bidding',
                  );
                }}
                className="rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:bg-[#244536] disabled:text-[#A5B3A7]/40 px-4 py-2.5 text-xs font-bold text-[#142D24] flex items-center justify-center gap-1.5 shrink-0"
              >
                <SkipForward className="w-4 h-4" />
                Bring On Block & Start
              </button>
            </div>
            {unsoldPlayers.length > 0 && (
              <button
                type="button"
                disabled={state.biddingPhase === 'LIVE' || !!busyAction}
                onClick={() =>
                  void runAction(
                    'requeue',
                    () => apiRequest('/api/admin/auction/requeue-unsold', { method: 'POST' }),
                    'Unsold players returned to available pool',
                  )
                }
                className="text-xs font-semibold text-[#C8A96B] hover:text-[#D8BC82] disabled:opacity-40"
              >
                + Re-queue {unsoldPlayers.length} Unsold Player(s) for Accelerated Round
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              disabled={
                !state.currentPlayerId ||
                state.biddingPhase === 'LIVE' ||
                state.currentPlayer?.status !== 'ON_AUCTION' ||
                !!busyAction
              }
              onClick={() =>
                void runAction(
                  'start-bid',
                  () => apiRequest('/api/admin/auction/start-bidding', { method: 'POST' }),
                  'Bidding timer started',
                )
              }
              className="rounded-xl border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 py-2.5 px-3 text-xs font-bold text-emerald-300"
            >
              Start Bidding
            </button>

            <button
              type="button"
              disabled={state.biddingPhase !== 'LIVE' || !!busyAction}
              onClick={() =>
                void runAction(
                  'stop-bid',
                  () => apiRequest('/api/admin/auction/stop-bidding', { method: 'POST' }),
                  'Bidding timer stopped',
                )
              }
              className="rounded-xl border border-[#C8A96B]/50 bg-[#C8A96B]/15 hover:bg-[#C8A96B]/25 disabled:opacity-40 py-2.5 px-3 text-xs font-bold text-[#C8A96B]"
            >
              Stop Bidding
            </button>

            <button
              type="button"
              disabled={
                !state.currentPlayerId ||
                !state.highestBidderTeamId ||
                state.currentPlayer?.status !== 'ON_AUCTION' ||
                !!busyAction
              }
              onClick={() =>
                void runAction(
                  'sold',
                  () => apiRequest('/api/admin/auction/sold', { method: 'POST' }),
                  'Player declared SOLD',
                )
              }
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#142D24] disabled:text-[#A5B3A7]/40 py-2.5 px-3 text-xs font-bold text-white flex items-center justify-center gap-1"
            >
              <CheckCircle2 className="w-4 h-4" />
              Declare SOLD
            </button>

            <button
              type="button"
              disabled={
                !state.currentPlayerId ||
                state.currentPlayer?.status !== 'ON_AUCTION' ||
                !!busyAction
              }
              onClick={() =>
                void runAction(
                  'unsold',
                  () => apiRequest('/api/admin/auction/unsold', { method: 'POST' }),
                  'Player marked UNSOLD',
                )
              }
              className="rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-[#142D24] disabled:text-[#A5B3A7]/40 py-2.5 px-3 text-xs font-bold text-white flex items-center justify-center gap-1"
            >
              <XCircle className="w-4 h-4" />
              Mark UNSOLD
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#325A48] bg-[#244536] p-5 flex flex-col justify-between gap-4 shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A5B3A7]">
                Current On Stage
              </p>
              <h3 className="font-display text-2xl font-bold text-[#F2EFE5] mt-1">
                {state.currentPlayer ? state.currentPlayer.fullName : 'None Selected'}
              </h3>
              {state.currentPlayer && (
                <p className="text-xs text-[#A5B3A7] mt-0.5">
                  {state.currentPlayer.playerCode} · Base {state.currentPlayer.basePrice} pts
                </p>
              )}
              <div className="mt-3">
                <p className="text-[11px] uppercase tracking-wider text-[#A5B3A7]">Current Bid</p>
                <p className="font-mono text-3xl font-bold text-[#C8A96B]">
                  {state.currentBid} pts
                </p>
                <p className="text-xs text-[#F2EFE5] mt-0.5">
                  Leading:{' '}
                  <strong style={{ color: state.highestBidderTeam?.primaryColor ?? '#A5B3A7' }}>
                    {state.highestBidderTeam?.name ?? 'No bids yet'}
                  </strong>
                </p>
              </div>
            </div>
            <CountdownTimer
              remainingMs={remainingMs}
              totalSeconds={config.countdownSeconds}
              phase={state.biddingPhase}
              size={104}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#325A48]">
            {teams.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-[#325A48] bg-[#142D24] p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate" style={{ color: t.primaryColor }}>
                    {t.name}
                  </p>
                  <p className="text-xs text-[#A5B3A7] font-mono">
                    {t.remainingPurse} pts · {t.squadCount}/{config.maxSquadSize}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTeam(t)}
                  title="Edit Team Info"
                  className="rounded-lg bg-[#244536] hover:bg-[#1B372B] border border-[#325A48] p-1.5 text-[#F2EFE5]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Team Edit Modal */}
      {editingTeam && (
        <div className="fixed inset-0 z-50 bg-[#0C1C16]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTeam}
            className="w-full max-w-md rounded-2xl border border-[#C8A96B]/50 bg-[#244536] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-bold text-[#F2EFE5]">Edit Team Profile</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs text-[#A5B3A7]">Team Name</label>
                <input
                  value={editingTeam.name}
                  onChange={(e) => setEditingTeam({ ...editingTeam, name: e.target.value })}
                  required
                  className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5]"
                />
              </div>
              <div>
                <label className="text-xs text-[#A5B3A7]">Short Code</label>
                <input
                  value={editingTeam.shortName}
                  onChange={(e) => setEditingTeam({ ...editingTeam, shortName: e.target.value })}
                  required
                  maxLength={6}
                  className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5]"
                />
              </div>
              <div>
                <label className="text-xs text-[#A5B3A7]">Captain Name</label>
                <input
                  value={editingTeam.captainName}
                  onChange={(e) => setEditingTeam({ ...editingTeam, captainName: e.target.value })}
                  required
                  className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5]"
                />
              </div>
              <div>
                <label className="text-xs text-[#A5B3A7]">Primary Color</label>
                <input
                  type="color"
                  value={editingTeam.primaryColor}
                  onChange={(e) => setEditingTeam({ ...editingTeam, primaryColor: e.target.value })}
                  className="mt-1 w-full h-10 rounded-xl border border-[#325A48] bg-[#142D24] p-1"
                />
              </div>
              <div>
                <label className="text-xs text-[#A5B3A7]">Secondary Color</label>
                <input
                  type="color"
                  value={editingTeam.secondaryColor}
                  onChange={(e) =>
                    setEditingTeam({ ...editingTeam, secondaryColor: e.target.value })
                  }
                  className="mt-1 w-full h-10 rounded-xl border border-[#325A48] bg-[#142D24] p-1"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="rounded-xl bg-[#142D24] px-4 py-2 text-xs font-semibold text-[#A5B3A7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C8A96B] px-4 py-2 text-xs font-bold text-[#142D24]"
              >
                Save Team
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Configuration & Bulk Import Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveConfig}
          className="lg:col-span-5 rounded-2xl border border-[#325A48] bg-[#244536] p-5 space-y-4 shadow-lg"
        >
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#C8A96B]" />
            <h2 className="font-display text-xl font-bold text-[#F2EFE5] uppercase tracking-wide">
              Auction Rules & Config
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#A5B3A7]">Default Purse (pts)</label>
              <input
                type="number"
                min={100}
                value={defaultPurse}
                onChange={(e) => setDefaultPurse(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-[#A5B3A7]">Max Squad Size</label>
              <input
                type="number"
                min={2}
                max={30}
                value={maxSquadSize}
                onChange={(e) => setMaxSquadSize(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-[#A5B3A7]">Bid Increment (pts)</label>
              <input
                type="number"
                min={1}
                value={bidIncrement}
                onChange={(e) => setBidIncrement(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-[#A5B3A7]">Countdown (seconds)</label>
              <input
                type="number"
                min={3}
                max={120}
                value={countdownSeconds}
                onChange={(e) => setCountdownSeconds(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!!busyAction}
            className="w-full rounded-xl bg-[#142D24] hover:bg-[#1B372B] border border-[#C8A96B]/45 py-2.5 text-xs font-bold text-[#C8A96B] transition-colors"
          >
            Save Configuration
          </button>
          <p className="text-[11px] text-[#A5B3A7]">
            Note: Updating Default Purse applies to both teams automatically before the auction
            starts.
          </p>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-[#325A48] bg-[#244536] p-5 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#C8A96B]" />
              <h2 className="font-display text-xl font-bold text-[#F2EFE5] uppercase tracking-wide">
                Player Registration ({players.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={getExportUrl('template')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#325A48] bg-[#142D24] hover:bg-[#1B372B] px-3 py-1.5 text-xs font-semibold text-[#F2EFE5]"
              >
                <Download className="w-3.5 h-3.5 text-[#C8A96B]" />
                CSV Template
              </a>
              <label
                className={`inline-flex items-center gap-1.5 rounded-xl border border-[#C8A96B]/50 bg-[#142D24] hover:bg-[#1B372B] px-3 py-1.5 text-xs font-semibold text-[#C8A96B] cursor-pointer ${
                  !canEditPlayers ? 'opacity-40 pointer-events-none' : ''
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <Upload className="w-3.5 h-3.5" />
                Bulk CSV / Excel
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  disabled={!canEditPlayers}
                  onChange={handleBulkUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {!canEditPlayers && (
            <div className="rounded-xl border border-[#C8A96B]/40 bg-[#142D24] px-3.5 py-2 text-xs text-[#C8A96B]">
              Player additions, edits, and deletions are locked once the auction starts (use Reset
              Auction to unlock).
            </div>
          )}

          <form onSubmit={handleSavePlayer} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              placeholder="Player ID (e.g. PLR-025)"
              value={playerCode}
              onChange={(e) => setPlayerCode(e.target.value)}
              disabled={!canEditPlayers}
              required
              className="rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 disabled:opacity-50"
            />
            <input
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={!canEditPlayers}
              required
              className="sm:col-span-2 rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 disabled:opacity-50"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as PlayerRole)}
              disabled={!canEditPlayers}
              className="rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] disabled:opacity-50"
            >
              <option value="BATSMAN">Batsman</option>
              <option value="BOWLER">Bowler</option>
              <option value="ALL_ROUNDER">All-rounder</option>
              <option value="WICKETKEEPER">Wicketkeeper</option>
            </select>
            <input
              type="number"
              min={1}
              placeholder="Base Price"
              value={basePrice}
              onChange={(e) => setBasePrice(Number(e.target.value))}
              disabled={!canEditPlayers}
              required
              className="rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] font-mono disabled:opacity-50"
            />
            <input
              placeholder="Photo URL (optional)"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              disabled={!canEditPlayers}
              className="rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 disabled:opacity-50"
            />
            <input
              placeholder="Batting Style (optional)"
              value={battingStyle}
              onChange={(e) => setBattingStyle(e.target.value)}
              disabled={!canEditPlayers}
              className="rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 disabled:opacity-50"
            />
            <input
              placeholder="Bowling Style (optional)"
              value={bowlingStyle}
              onChange={(e) => setBowlingStyle(e.target.value)}
              disabled={!canEditPlayers}
              className="rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 disabled:opacity-50"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!canEditPlayers || !!busyAction}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:bg-[#142D24] disabled:text-[#A5B3A7]/40 py-2 px-3 text-xs font-bold text-[#142D24]"
              >
                <Plus className="w-4 h-4" />
                {editingPlayerId ? 'Update Player' : 'Add Player'}
              </button>
              {editingPlayerId && (
                <button
                  type="button"
                  onClick={resetPlayerForm}
                  className="rounded-xl bg-[#142D24] px-3 py-2 text-xs text-[#A5B3A7]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Registered Players Table */}
      <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-5 shadow-lg">
        <h3 className="font-display text-lg font-bold text-[#F2EFE5] uppercase tracking-wide mb-3">
          Registered Players Roster
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#325A48] text-xs uppercase tracking-wider text-[#A5B3A7]">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Styles</th>
                <th className="py-2.5 px-3">Base</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#325A48]/60">
              {players.map((p) => (
                <tr key={p.id} className="hover:bg-[#1B372B]/70">
                  <td className="py-2.5 px-3 font-mono text-xs text-[#A5B3A7]">{p.playerCode}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#F2EFE5]">{p.fullName}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                        p.role,
                      )}`}
                    >
                      {formatRoleLabel(p.role)}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#A5B3A7]">
                    {[p.battingStyle, p.bowlingStyle].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#C8A96B]">{p.basePrice}</td>
                  <td className="py-2.5 px-3">
                    <span className="text-xs font-semibold text-[#F2EFE5]">
                      {p.status}
                      {p.status === 'SOLD' && p.team
                        ? ` (${p.team.shortName} · ${p.soldPrice})`
                        : ''}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canEditPlayers}
                        onClick={() => startEditPlayer(p)}
                        className="rounded-lg bg-[#142D24] hover:bg-[#1B372B] border border-[#325A48] disabled:opacity-30 p-1.5 text-[#F2EFE5]"
                        title="Edit player"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!canEditPlayers}
                        onClick={() => {
                          if (window.confirm(`Remove ${p.fullName}?`)) {
                            void runAction(
                              `del-${p.id}`,
                              () => apiRequest(`/api/admin/players/${p.id}`, { method: 'DELETE' }),
                              `Removed ${p.fullName}`,
                            );
                          }
                        }}
                        className="rounded-lg bg-[#142D24] hover:bg-red-950/60 border border-[#325A48] disabled:opacity-30 p-1.5 text-red-400"
                        title="Remove player"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Joining & Session Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <QrJoinCard />
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[#325A48] bg-[#244536] p-5 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Archive className="w-5 h-5 text-[#C8A96B]" />
              <h3 className="font-display text-lg font-bold text-[#F2EFE5] uppercase tracking-wide">
                Archived Auction Sessions (Audit Log)
              </h3>
            </div>
            {sessionAudits.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDeleteAuditInput('');
                  setShowDeleteAuditModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-950/40 hover:bg-red-950/60 px-3 py-1.5 text-xs font-semibold text-red-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Permanently Clear Audit Logs
              </button>
            )}
          </div>

          <p className="text-xs text-[#A5B3A7]">
            Resetting the current session preserves a permanent audit record of prior sessions here.
            Deleting audit logs is an irreversible administrative action.
          </p>

          {sessionAudits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#325A48] py-8 text-center text-xs text-[#A5B3A7]">
              No archived sessions yet. When you reset an active or completed auction, a snapshot
              is automatically saved here.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {sessionAudits.map((audit) => (
                <div
                  key={audit.id}
                  className="rounded-xl border border-[#325A48] bg-[#142D24] p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-bold text-[#F2EFE5]">
                        Session #{audit.sessionNumber}
                      </span>
                      <span className="text-[11px] text-[#A5B3A7]">
                        Reset by <strong>{audit.resetBy}</strong> ·{' '}
                        {new Date(audit.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {audit.mostExpensiveSummary && (
                      <p className="text-xs text-[#C8A96B] mt-1">
                        Top Sale: {audit.mostExpensiveSummary}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-emerald-400">{audit.totalSold} Sold</span>
                    <span className="text-red-400">{audit.totalUnsold} Unsold</span>
                    <span className="text-[#F2EFE5] font-bold">{audit.totalSpent} pts</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reset Current Session Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-[#0C1C16]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#C8A96B]/60 bg-[#244536] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#142D24] border border-[#C8A96B]/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-[#C8A96B]" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#F2EFE5]">
                  Reset Current Auction Session?
                </h3>
                <p className="text-xs text-[#A5B3A7]">Admin-only session reset</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#142D24] border border-[#325A48] p-3.5 text-xs text-[#F2EFE5] space-y-1.5">
              <p>• All players return to AVAILABLE status with zero assigned team.</p>
              <p>• Both teams&apos; remaining purses reset to {config.defaultPurse} pts.</p>
              <p>• Active bids, countdown timers, and current stage status are cleared.</p>
              <p className="text-emerald-300 font-semibold">
                • Current session results are preserved in the Session Audit Log.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="rounded-xl bg-[#142D24] hover:bg-[#1B372B] px-4 py-2 text-xs font-semibold text-[#F2EFE5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetModal(false);
                  void runAction(
                    'reset',
                    () => apiRequest('/api/admin/auction/reset', { method: 'POST' }),
                    'Auction session reset (previous session archived to Audit Log)',
                  );
                }}
                className="rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-4 py-2 text-xs font-bold text-[#142D24]"
              >
                Confirm Session Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanently Delete Audit Logs Modal */}
      {showDeleteAuditModal && (
        <div className="fixed inset-0 z-50 bg-[#0C1C16]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-400/50 bg-[#244536] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-950/60 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#F2EFE5]">
                  Permanently Delete Audit Logs?
                </h3>
                <p className="text-xs text-red-300">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-[#F2EFE5]">
              This permanently erases all archived session audit records from the database. Type{' '}
              <strong className="font-mono text-red-300">DELETE</strong> below to confirm.
            </p>

            <input
              type="text"
              value={deleteAuditInput}
              onChange={(e) => setDeleteAuditInput(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              className="w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-sm font-mono text-[#F2EFE5]"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteAuditModal(false)}
                className="rounded-xl bg-[#142D24] hover:bg-[#1B372B] px-4 py-2 text-xs font-semibold text-[#F2EFE5]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteAuditInput !== 'DELETE'}
                onClick={() => {
                  setShowDeleteAuditModal(false);
                  void runAction(
                    'clear-audits',
                    () =>
                      apiRequest('/api/admin/audit-logs', {
                        method: 'DELETE',
                        body: JSON.stringify({ confirmText: deleteAuditInput }),
                      }),
                    'Audit logs permanently deleted',
                  );
                }}
                className="rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 px-4 py-2 text-xs font-bold text-white"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Live Scanner QR Modal (auto-opens when auction starts) */}
      {showScannerModal && (
        <div
          onClick={() => setShowScannerModal(false)}
          className="fixed inset-0 z-50 bg-[#0C1C16]/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg space-y-3"
          >
            <button
              type="button"
              onClick={() => setShowScannerModal(false)}
              className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-[#244536] border border-[#325A48] text-[#F2EFE5] flex items-center justify-center hover:border-[#C8A96B]"
              aria-label="Close Scanner Modal"
            >
              <X className="w-4 h-4" />
            </button>

            <QrJoinCard />

            <div className="flex justify-end gap-2">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-4 py-2 text-xs font-bold text-[#142D24]"
              >
                Open Live Circular Arena
              </Link>
              <button
                type="button"
                onClick={() => setShowScannerModal(false)}
                className="rounded-xl border border-[#325A48] bg-[#244536] px-4 py-2 text-xs font-semibold text-[#F2EFE5]"
              >
                Back to Controls
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
