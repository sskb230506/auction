import { useState } from 'react';
import { Shield, Target, User, Zap } from 'lucide-react';
import type { PlayerRole } from '../types';

export function formatRoleLabel(role: PlayerRole): string {
  switch (role) {
    case 'BATSMAN':
      return 'Batsman';
    case 'BOWLER':
      return 'Bowler';
    case 'ALL_ROUNDER':
      return 'All-rounder';
    case 'WICKETKEEPER':
      return 'Wicketkeeper';
  }
}

export function getRoleBadgeClasses(role: PlayerRole): string {
  switch (role) {
    case 'BATSMAN':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'BOWLER':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    case 'ALL_ROUNDER':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'WICKETKEEPER':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
}

export function RoleIcon({ role, className = 'w-4 h-4' }: { role: PlayerRole; className?: string }) {
  switch (role) {
    case 'BATSMAN':
      return <Zap className={className} />;
    case 'BOWLER':
      return <Target className={className} />;
    case 'ALL_ROUNDER':
      return <Shield className={className} />;
    case 'WICKETKEEPER':
      return <User className={className} />;
  }
}

export function PlayerAvatar({
  fullName,
  photoUrl,
  role,
  size = 'lg',
}: {
  fullName: string;
  photoUrl: string | null;
  role: PlayerRole;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [imgError, setImgError] = useState(false);
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const sizeMap = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-24 h-24 text-2xl',
    xl: 'w-32 h-32 sm:w-40 sm:h-40 text-4xl sm:text-5xl',
  };

  const gradientMap: Record<PlayerRole, string> = {
    BATSMAN: 'from-sky-600/40 to-blue-900/60 border-sky-400/40',
    BOWLER: 'from-purple-600/40 to-indigo-900/60 border-purple-400/40',
    ALL_ROUNDER: 'from-amber-600/40 to-orange-900/60 border-amber-400/40',
    WICKETKEEPER: 'from-emerald-600/40 to-teal-900/60 border-emerald-400/40',
  };

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={fullName}
        onError={() => setImgError(true)}
        className={`${sizeMap[size]} rounded-2xl object-cover border-2 border-slate-700/80 shadow-xl bg-slate-900`}
      />
    );
  }

  return (
    <div
      className={`${sizeMap[size]} rounded-2xl bg-gradient-to-br ${gradientMap[role]} border-2 flex flex-col items-center justify-center font-display font-bold tracking-wider text-white shadow-xl select-none`}
    >
      <span>{initials || 'CR'}</span>
    </div>
  );
}
