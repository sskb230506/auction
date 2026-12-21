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
      return 'bg-[#142D24]/80 text-[#F2EFE5] border-[#C8A96B]/45';
    case 'BOWLER':
      return 'bg-[#142D24]/80 text-[#D8BC82] border-[#C8A96B]/45';
    case 'ALL_ROUNDER':
      return 'bg-[#C8A96B]/20 text-[#F2EFE5] border-[#C8A96B]/60';
    case 'WICKETKEEPER':
      return 'bg-emerald-500/15 text-emerald-200 border-emerald-400/40';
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
    BATSMAN: 'from-[#2D5744] to-[#142D24] border-[#C8A96B]/50',
    BOWLER: 'from-[#294E3E] to-[#142D24] border-[#C8A96B]/50',
    ALL_ROUNDER: 'from-[#375F4C] to-[#183329] border-[#C8A96B]/70',
    WICKETKEEPER: 'from-[#265242] to-[#142D24] border-emerald-400/50',
  };

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={fullName}
        onError={() => setImgError(true)}
        className={`${sizeMap[size]} rounded-2xl object-cover border-2 border-[#C8A96B]/50 shadow-xl bg-[#142D24]`}
      />
    );
  }

  return (
    <div
      className={`${sizeMap[size]} rounded-2xl bg-gradient-to-br ${gradientMap[role]} border-2 flex flex-col items-center justify-center font-display font-bold tracking-wider text-[#F2EFE5] shadow-xl select-none`}
    >
      <span>{initials || 'CR'}</span>
    </div>
  );
}
