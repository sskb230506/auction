import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';

export function QrJoinCard({ compact = false }: { compact?: boolean }) {
  const defaultUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : 'http://localhost:5173/';
  const [publicUrl, setPublicUrl] = useState(defaultUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(publicUrl || defaultUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: '#070B14',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [publicUrl, defaultUrl]);

  const handleShare = async () => {
    const shareTarget = publicUrl || defaultUrl;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Live Cricket Auction — Public Dashboard',
          text: 'Join the live cricket auction scoreboard (no login required):',
          url: shareTarget,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareTarget);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'cricket-auction-public-qr.png';
    link.click();
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0F1629]/95 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-amber-400" />
          <h3 className="font-display text-lg font-bold text-white uppercase tracking-wide">
            Join Public Arena (QR Code)
          </h3>
        </div>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
          No Login Needed
        </span>
      </div>

      <div className={`flex flex-col ${compact ? '' : 'sm:flex-row'} items-center gap-4`}>
        <div className="bg-white p-2.5 rounded-2xl shadow-lg shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Public Dashboard QR Code"
              className="w-36 h-36 sm:w-40 sm:h-40 object-contain"
            />
          ) : (
            <div className="w-36 h-36 sm:w-40 sm:h-40 bg-slate-200 animate-pulse rounded-xl" />
          )}
        </div>

        <div className="flex-1 w-full space-y-3 min-w-0">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Public Dashboard URL
            </label>
            <input
              type="url"
              value={publicUrl}
              onChange={(e) => setPublicUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-mono text-slate-200 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Participants can scan this QR code on any phone to view live bids, countdowns, and team
            squads instantly without signing in.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors min-h-[40px]"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? 'Link Copied!' : 'Share Dashboard'}
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors min-h-[40px]"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              Download QR PNG
            </button>

            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(publicUrl || defaultUrl);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 hover:bg-slate-800 px-3 py-2 text-xs text-slate-300 min-h-[40px]"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy URL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
