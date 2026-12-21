import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { SettlementAnnouncement } from '../context/AuctionContext';
import { PlayerAvatar } from './PlayerAvatar';

export function SoldUnsoldOverlay({
  announcement,
  onDismiss,
}: {
  announcement: SettlementAnnouncement | null;
  onDismiss: () => void;
}) {
  return (
    <AnimatePresence>
      {announcement && (
        <motion.div
          key={announcement.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onDismiss}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1C16]/85 backdrop-blur-md p-4 cursor-pointer"
        >
          <motion.div
            initial={{ scale: 0.72, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className={`relative max-w-lg w-full rounded-3xl border-2 p-8 text-center shadow-2xl ${
              announcement.result === 'SOLD'
                ? 'border-emerald-400/70 bg-gradient-to-b from-[#1E4736] to-[#142D24] shadow-emerald-950/60'
                : 'border-red-400/70 bg-gradient-to-b from-[#3A1F23] to-[#142D24] shadow-red-950/60'
            }`}
          >
            <motion.div
              initial={{ scale: 1.8, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: -4, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 18 }}
              className={`inline-flex items-center gap-2 rounded-xl border-2 px-5 py-2 font-display text-3xl font-bold tracking-widest uppercase mb-6 ${
                announcement.result === 'SOLD'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-red-400 bg-red-500/20 text-red-300'
              }`}
            >
              {announcement.result === 'SOLD' ? (
                <CheckCircle2 className="w-7 h-7" />
              ) : (
                <XCircle className="w-7 h-7" />
              )}
              {announcement.result}
            </motion.div>

            <div className="flex justify-center mb-4">
              <PlayerAvatar
                fullName={announcement.player.fullName}
                photoUrl={announcement.player.photoUrl}
                role={announcement.player.role}
                size="lg"
              />
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F2EFE5]">
              {announcement.player.fullName}
            </h2>
            <p className="text-sm text-[#A5B3A7] mt-1">{announcement.player.playerCode}</p>

            {announcement.result === 'SOLD' && announcement.team ? (
              <div className="mt-6 rounded-2xl bg-[#142D24]/90 border border-[#325A48] p-4">
                <p className="text-xs uppercase tracking-widest text-[#A5B3A7]">Acquired By</p>
                <p
                  className="font-display text-2xl font-bold mt-1"
                  style={{ color: announcement.team.primaryColor }}
                >
                  {announcement.team.name}
                </p>
                <p className="mt-2 font-mono text-3xl font-bold text-[#C8A96B]">
                  {announcement.finalPrice} pts
                </p>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl bg-[#142D24]/90 border border-[#325A48] p-4">
                <p className="text-[#F2EFE5] font-medium">
                  No bids received — moved to Unsold Pool
                </p>
              </div>
            )}

            <p className="mt-5 text-xs text-[#A5B3A7]">Click anywhere to dismiss</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
