import { Activity, CheckCircle2, Gavel, Sparkles, XCircle } from 'lucide-react';
import type { ActivityItem } from '../types';

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0F1629]/95 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white uppercase tracking-wide">
          <Activity className="w-4 h-4 text-amber-400" />
          Live Auction Feed
        </h3>
        <span className="text-[11px] text-slate-400">{items.length} events</span>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-500">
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
                <Gavel className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              );

            return (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl bg-slate-900/80 border border-slate-800/70 px-3 py-2 text-xs"
              >
                <div className="mt-0.5">{icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-slate-200 leading-snug">{item.message}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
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
