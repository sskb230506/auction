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
        dark: '#142D24',
        light: '#F2EFE5',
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
    <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-5 space-y-4 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-[#C8A96B]" />
          <h3 className="font-display text-lg font-bold text-[#F2EFE5] uppercase tracking-wide">
            Join Public Arena (QR Code)
          </h3>
        </div>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
          No Login Needed
        </span>
      </div>

      <div className={`flex flex-col ${compact ? '' : 'sm:flex-row'} items-center gap-4`}>
        <div className="bg-[#F2EFE5] p-2.5 rounded-2xl shadow-lg shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Public Dashboard QR Code"
              className="w-36 h-36 sm:w-40 sm:h-40 object-contain"
            />
          ) : (
            <div className="w-36 h-36 sm:w-40 sm:h-40 bg-[#A5B3A7]/30 animate-pulse rounded-xl" />
          )}
        </div>

        <div className="flex-1 w-full space-y-3 min-w-0">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A5B3A7] mb-1">
              Public Dashboard URL
            </label>
            <input
              type="url"
              value={publicUrl}
              onChange={(e) => setPublicUrl(e.target.value)}
              className="w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-xs font-mono text-[#F2EFE5] focus:border-[#C8A96B] focus:outline-none"
            />
          </div>

          <p className="text-xs text-[#A5B3A7] leading-relaxed">
            Participants can scan this QR code on any phone to view live bids, countdowns, and team
            squads instantly without signing in.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] px-3.5 py-2 text-xs font-bold text-[#142D24] transition-colors min-h-[40px]"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? 'Link Copied!' : 'Share Dashboard'}
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#325A48] bg-[#142D24] hover:bg-[#1B372B] px-3.5 py-2 text-xs font-semibold text-[#F2EFE5] transition-colors min-h-[40px]"
            >
              <Download className="w-3.5 h-3.5 text-[#C8A96B]" />
              Download QR PNG
            </button>

            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(publicUrl || defaultUrl);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#325A48] bg-[#1B372B] hover:bg-[#142D24] px-3 py-2 text-xs text-[#A5B3A7] min-h-[40px]"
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
