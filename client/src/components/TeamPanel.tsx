import { Crown, Users, Wallet } from 'lucide-react';
import type { Team } from '../types';
import { formatRoleLabel, getRoleBadgeClasses } from './PlayerAvatar';

export function TeamPanel({
  team,
  maxSquadSize,
  isLeading = false,
  isOwnTeam = false,
}: {
  team: Team;
  maxSquadSize: number;
  isLeading?: boolean;
  isOwnTeam?: boolean;
}) {
  const pursePercent =
    team.initialPurse > 0
      ? Math.max(0, Math.min(100, (team.remainingPurse / team.initialPurse) * 100))
      : 0;

  return (
    <div
      className={`rounded-2xl border bg-[#244536] p-5 transition-all duration-300 shadow-lg ${
        isLeading
          ? 'ring-2 ring-[#C8A96B] border-[#C8A96B]'
          : 'border-[#325A48]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-lg font-bold text-white shadow-md shrink-0"
            style={{
              background: `linear-gradient(135deg, ${team.primaryColor}, ${team.secondaryColor})`,
            }}
          >
            {team.shortName}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-xl font-bold text-[#F2EFE5] leading-tight">
                {team.name}
              </h3>
              {isOwnTeam && (
                <span className="rounded-full bg-[#C8A96B]/20 border border-[#C8A96B]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C8A96B]">
                  Your Team
                </span>
              )}
              {isLeading && (
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 animate-pulse">
                  Leading Bid
                </span>
              )}
            </div>
            <p className="text-xs text-[#A5B3A7] flex items-center gap-1 mt-0.5">
              <Crown className="w-3.5 h-3.5 text-[#C8A96B]" />
              Captain: <span className="text-[#F2EFE5] font-medium">{team.captainName}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Purse & Squad Metrics */}
      <div className="grid grid-cols-3 gap-2.5 mt-4">
        <div className="rounded-xl bg-[#142D24]/90 border border-[#325A48] p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-[#A5B3A7]">
            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
            Remaining
          </div>
          <div className="font-mono text-lg font-bold text-emerald-400 mt-0.5">
            {team.remainingPurse}
          </div>
        </div>
        <div className="rounded-xl bg-[#142D24]/90 border border-[#325A48] p-2.5">
          <div className="text-[11px] text-[#A5B3A7]">Spent</div>
          <div className="font-mono text-lg font-bold text-[#F2EFE5] mt-0.5">
            {team.totalSpent}
          </div>
        </div>
        <div className="rounded-xl bg-[#142D24]/90 border border-[#325A48] p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-[#A5B3A7]">
            <Users className="w-3.5 h-3.5 text-[#C8A96B]" />
            Squad
          </div>
          <div className="font-mono text-lg font-bold text-[#F2EFE5] mt-0.5">
            {team.squadCount}
            <span className="text-xs text-[#A5B3A7] font-normal">/{maxSquadSize}</span>
          </div>
        </div>
      </div>

      {/* Purse progress bar */}
      <div className="mt-3">
        <div className="flex justify-between text-[11px] text-[#A5B3A7] mb-1">
          <span>Purse Capacity ({team.initialPurse} pts)</span>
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
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A5B3A7] mb-2">
          Purchased Players ({team.players.length})
        </h4>
        {team.players.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#325A48] py-5 text-center text-xs text-[#A5B3A7]">
            No players acquired yet
          </div>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {team.players.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#142D24]/85 border border-[#325A48]/80 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F2EFE5] truncate">{player.fullName}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getRoleBadgeClasses(
                        player.role,
                      )}`}
                    >
                      {formatRoleLabel(player.role)}
                    </span>
                    <span className="text-[10px] text-[#A5B3A7] font-mono">
                      {player.playerCode}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#C8A96B] shrink-0">
                  {player.soldPrice ?? 0} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
