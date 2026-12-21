import { motion } from 'framer-motion';
import type { BiddingPhase } from '../types';

export function CountdownTimer({
  remainingMs,
  totalSeconds,
  phase,
  size = 112,
}: {
  remainingMs: number;
  totalSeconds: number;
  phase: BiddingPhase;
  size?: number;
}) {
  const totalMs = Math.max(1000, totalSeconds * 1000);
  const progress = Math.min(1, Math.max(0, remainingMs / totalMs));
  const seconds = Math.ceil(remainingMs / 1000);

  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const isUrgent = phase === 'LIVE' && seconds <= 3 && seconds > 0;
  const strokeColor =
    phase !== 'LIVE'
      ? '#325A48'
      : isUrgent
        ? '#EF4444'
        : seconds <= 5
          ? '#C8A96B'
          : '#34D399';

  return (
    <motion.div
      animate={isUrgent ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={isUrgent ? { repeat: Infinity, duration: 0.65 } : undefined}
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90 transform">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(20, 45, 36, 0.9)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 100ms linear, stroke 200ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-mono font-bold leading-none ${
            size >= 110 ? 'text-3xl' : 'text-2xl'
          } ${isUrgent ? 'text-red-400' : 'text-[#F2EFE5]'}`}
        >
          {phase === 'LIVE' || phase === 'PAUSED' ? `${seconds}s` : '--'}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-[#A5B3A7]">
          {phase === 'LIVE' ? 'Live' : phase === 'PAUSED' ? 'Paused' : 'Timer'}
        </span>
      </div>
    </motion.div>
  );
}
