import { Activity, CheckCircle2, Gavel, Sparkles, XCircle } from 'lucide-react';
import type { ActivityItem } from '../types';

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#F2EFE5] uppercase tracking-wide">
          <Activity className="w-4 h-4 text-[#C8A96B]" />
          Live Auction Feed
        </h3>
        <span className="text-[11px] text-[#A5B3A7]">{items.length} events</span>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#A5B3A7]">
          Waiting for auction activity...
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {items.map((item) => {
            const icon =
              item.type === 'SOLD' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : item.type === 'UNSOLD' ? (
                <XCircle className="w-4 h-4 text-red-400 shrink-0" />
              ) : item.type === 'BID' ? (
                <Gavel className="w-4 h-4 text-[#C8A96B] shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#C8A96B] shrink-0" />
              );

            return (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl bg-[#142D24]/85 border border-[#325A48]/80 px-3 py-2 text-xs"
              >
                <div className="mt-0.5">{icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-[#F2EFE5] leading-snug">{item.message}</p>
                  <p className="text-[10px] text-[#A5B3A7] mt-0.5">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
