import { useEffect, useState } from 'react';
import {
  Archive,
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { apiRequest, getExportUrl } from '../lib/api';
import { formatRoleLabel, getRoleBadgeClasses } from '../components/PlayerAvatar';
import type { AuctionStats } from '../types';

export function HistoryPage() {
  const { snapshot, loading } = useAuction();
  const [stats, setStats] = useState<AuctionStats | null>(null);

  useEffect(() => {
    void apiRequest<{ stats: AuctionStats }>('/api/stats')
      .then((res) => setStats(res.stats))
      .catch(() => {});
  }, [snapshot?.history.length, snapshot?.state.sequenceCounter]);

  if (loading || !snapshot) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#C8A96B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { history, teams, sessionAudits } = snapshot;

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-4 py-5 sm:py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2EFE5] flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7 text-[#C8A96B]" />
            Auction History & Statistics
          </h1>
          <p className="text-xs sm:text-sm text-[#A5B3A7] mt-0.5">
            Complete sequence log, franchise spending analytics, and official exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={getExportUrl('csv')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#325A48] bg-[#244536] hover:bg-[#1B372B] px-4 py-2.5 text-xs font-bold text-[#F2EFE5] transition-colors min-h-[42px]"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Export CSV
          </a>
          <a
            href={getExportUrl('pdf')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-4 py-2.5 text-xs font-bold text-[#142D24] transition-colors min-h-[42px]"
          >
            <FileText className="w-4 h-4" />
            Export PDF Report
          </a>
        </div>
      </div>

      {/* Key Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-md">
          <div className="flex items-center gap-2 text-xs text-[#A5B3A7]">
            <Award className="w-4 h-4 text-[#C8A96B]" />
            Most Expensive Player
          </div>
          {stats?.mostExpensivePlayer ? (
            <div className="mt-2">
              <p className="font-display text-xl font-bold text-[#F2EFE5] truncate">
                {stats.mostExpensivePlayer.playerName}
              </p>
              <p className="text-xs text-[#C8A96B] font-mono font-bold mt-0.5">
                {stats.mostExpensivePlayer.price} pts · {stats.mostExpensivePlayer.teamName}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#A5B3A7]">No sales yet</p>
          )}
        </div>

        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-md">
          <div className="flex items-center gap-2 text-xs text-[#A5B3A7]">
            <TrendingUp className="w-4 h-4 text-[#C8A96B]" />
            Highest Spending Team
          </div>
          {stats?.highestSpendingTeam ? (
            <div className="mt-2">
              <p
                className="font-display text-xl font-bold truncate"
                style={{ color: stats.highestSpendingTeam.primaryColor }}
              >
                {stats.highestSpendingTeam.teamName}
              </p>
              <p className="text-xs text-[#F2EFE5] font-mono mt-0.5">
                {stats.highestSpendingTeam.totalSpent} pts spent
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#A5B3A7]">No spending yet</p>
          )}
        </div>

        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-md">
          <div className="text-xs text-[#A5B3A7]">Average Player Price</div>
          <p className="font-mono text-2xl font-bold text-[#F2EFE5] mt-2">
            {stats?.averagePlayerPrice ?? 0}{' '}
            <span className="text-xs font-sans text-[#A5B3A7]">pts</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-md">
          <div className="flex items-center gap-2 text-xs text-[#A5B3A7]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Total Players Sold
          </div>
          <p className="font-mono text-2xl font-bold text-emerald-400 mt-2">
            {stats?.totalPlayersSold ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-md">
          <div className="flex items-center gap-2 text-xs text-[#A5B3A7]">
            <XCircle className="w-4 h-4 text-red-400" />
            Total Players Unsold
          </div>
          <p className="font-mono text-2xl font-bold text-red-400 mt-2">
            {stats?.totalPlayersUnsold ?? 0}
          </p>
        </div>
      </div>

      {/* Remaining Purse per Team */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teams.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 flex items-center justify-between gap-4 shadow-md"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-white shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${t.primaryColor}, ${t.secondaryColor})`,
                }}
              >
                {t.shortName}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold text-[#F2EFE5] truncate">{t.name}</h3>
                <p className="text-xs text-[#A5B3A7]">
                  {t.squadCount} players · Spent {t.totalSpent} pts
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="flex items-center justify-end gap-1 text-[11px] text-[#A5B3A7]">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                Remaining Purse
              </div>
              <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-400">
                {t.remainingPurse} pts
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Complete History */}
      <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 sm:p-5 shadow-lg">
        <h2 className="font-display text-xl font-bold text-[#F2EFE5] uppercase tracking-wide mb-4">
          Chronological Auction Log ({history.length})
        </h2>

        {history.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#A5B3A7]">
            No players have been finalized yet. Results will appear here in real time as players are
            marked SOLD or UNSOLD.
          </div>
        ) : (
          <>
            <div className="md:hidden space-y-2.5">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[#325A48] bg-[#142D24]/90 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-[#A5B3A7]">
                        #{h.sequenceNumber} · {h.player.playerCode}
                      </span>
                      <p className="font-semibold text-[#F2EFE5] truncate">{h.player.fullName}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        h.result === 'SOLD'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {h.result}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                        h.player.role,
                      )}`}
                    >
                      {formatRoleLabel(h.player.role)}
                    </span>
                    <span className="font-mono font-bold text-[#C8A96B]">
                      {h.result === 'SOLD' ? `${h.finalPrice} pts` : '0 pts'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#A5B3A7] pt-1 border-t border-[#325A48]">
                    <span>
                      {h.winningTeam ? (
                        <strong style={{ color: h.winningTeam.primaryColor }}>
                          {h.winningTeam.name}
                        </strong>
                      ) : (
                        'No Winning Team'
                      )}
                    </span>
                    <span>{new Date(h.soldAt).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#325A48] text-xs uppercase tracking-wider text-[#A5B3A7]">
                    <th className="py-3 px-3">Seq #</th>
                    <th className="py-3 px-3">Player</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Base Price</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Winning Team</th>
                    <th className="py-3 px-3">Final Price</th>
                    <th className="py-3 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#325A48]/60">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-[#1B372B]/70">
                      <td className="py-3 px-3 font-mono font-bold text-[#A5B3A7]">
                        #{h.sequenceNumber}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[#F2EFE5]">{h.player.fullName}</p>
                        <p className="font-mono text-[11px] text-[#A5B3A7]">
                          {h.player.playerCode}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                            h.player.role,
                          )}`}
                        >
                          {formatRoleLabel(h.player.role)}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#F2EFE5]">{h.basePrice} pts</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            h.result === 'SOLD'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {h.result}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {h.winningTeam ? (
                          <span
                            className="font-semibold"
                            style={{ color: h.winningTeam.primaryColor }}
                          >
                            {h.winningTeam.name}
                          </span>
                        ) : (
                          <span className="text-[#A5B3A7]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#C8A96B]">
                        {h.result === 'SOLD' ? `${h.finalPrice} pts` : '0 pts'}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#A5B3A7]">
                        {new Date(h.soldAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Previous Archived Sessions Audit Log */}
      {sessionAudits.length > 0 && (
        <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 sm:p-5 space-y-3 shadow-lg">
          <h2 className="font-display text-xl font-bold text-[#F2EFE5] uppercase tracking-wide flex items-center gap-2">
            <Archive className="w-5 h-5 text-[#C8A96B]" />
            Previous Auction Sessions (Audit Log)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sessionAudits.map((audit) => (
              <div
                key={audit.id}
                className="rounded-xl border border-[#325A48] bg-[#142D24]/90 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold text-[#F2EFE5]">
                    Session #{audit.sessionNumber}
                  </span>
                  <span className="text-[11px] text-[#A5B3A7]">
                    {new Date(audit.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#F2EFE5]">
                  Sold: <strong className="text-emerald-400">{audit.totalSold}</strong> · Unsold:{' '}
                  <strong className="text-red-400">{audit.totalUnsold}</strong> · Total Spent:{' '}
                  <strong className="font-mono text-[#C8A96B]">{audit.totalSpent} pts</strong>
                </p>
                {audit.mostExpensiveSummary && (
                  <p className="text-xs text-[#C8A96B]">Top Sale: {audit.mostExpensiveSummary}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
