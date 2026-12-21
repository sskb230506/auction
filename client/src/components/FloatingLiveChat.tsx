import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Edit2,
  GripHorizontal,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuction } from '../context/AuctionContext';
import { apiRequest } from '../lib/api';

const NAME_STORAGE_KEY = 'cricket_auction_audience_name';
const POS_STORAGE_KEY = 'cricket_auction_chat_pos';
const QUICK_REACTIONS = ['🔥 Steal!', '👏 Huge!', '⚡ Higher!', '🏏 Buy!'];

export function FloatingLiveChat({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const { user } = useAuth();
  const { snapshot, tvMode } = useAuction();

  const [open, setOpen] = useState(defaultOpen);
  const [authorName, setAuthorName] = useState(
    () => user?.displayName || localStorage.getItem(NAME_STORAGE_KEY) || '',
  );
  const [editingName, setEditingName] = useState(() => {
    const saved = localStorage.getItem(NAME_STORAGE_KEY);
    return !saved && !user?.displayName;
  });
  const [message, setMessage] = useState('');
  const [teamTag, setTeamTag] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Custom draggable position (top-left coordinates when dragged; null = default anchored corner)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const raw = localStorage.getItem(POS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { x: number; y: number };
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') return parsed;
    } catch {
      // ignore
    }
    return null;
  });

  const panelRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    if (user?.displayName && !localStorage.getItem(NAME_STORAGE_KEY)) {
      setAuthorName(user.displayName);
      setEditingName(false);
    }
  }, [user?.displayName]);

  const comments = snapshot?.comments ?? [];
  const teams = snapshot?.teams ?? [];

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [comments.length, open]);

  // Keep dragged widget inside viewport on resize
  useEffect(() => {
    const clampCurrent = () => {
      setPos((prev) => {
        if (!prev || !panelRef.current) return prev;
        const rect = panelRef.current.getBoundingClientRect();
        const maxX = Math.max(8, window.innerWidth - rect.width - 8);
        const maxY = Math.max(64, window.innerHeight - rect.height - (window.innerWidth < 768 ? 72 : 12));
        return {
          x: Math.min(Math.max(8, prev.x), maxX),
          y: Math.min(Math.max(64, prev.y), maxY),
        };
      });
    };
    window.addEventListener('resize', clampCurrent);
    return () => window.removeEventListener('resize', clampCurrent);
  }, []);

  if (tvMode || !snapshot) return null;

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current?.active || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const maxX = Math.max(8, window.innerWidth - rect.width - 8);
    const maxY = Math.max(64, window.innerHeight - rect.height - (window.innerWidth < 768 ? 72 : 12));
    const next = {
      x: Math.min(Math.max(8, dragRef.current.origX + dx), maxX),
      y: Math.min(Math.max(64, dragRef.current.origY + dy), maxY),
    };
    setPos(next);
  };

  const handleDragEnd = () => {
    if (!dragRef.current?.active) return;
    dragRef.current.active = false;
    if (pos) {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(pos));
    }
  };

  const submitComment = async (textToSend: string) => {
    const cleanName = authorName.trim();
    const cleanMsg = textToSend.trim();
    if (cleanName.length < 2) {
      setEditingName(true);
      setError('Enter your name (min 2 letters)');
      return;
    }
    if (!cleanMsg) return;

    localStorage.setItem(NAME_STORAGE_KEY, cleanName);
    setEditingName(false);
    setSending(true);
    setError('');

    try {
      await apiRequest('/api/comments', {
        method: 'POST',
        body: JSON.stringify({
          authorName: cleanName,
          message: cleanMsg,
          teamTag: teamTag || null,
        }),
      });
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/comments/${id}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
  };

  const positionStyle: React.CSSProperties = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px` }
    : {};

  const defaultAnchorClass = pos
    ? ''
    : 'right-2 sm:right-5 bottom-[74px] md:bottom-5';

  // Minimized floating pill
  if (!open) {
    const latest = comments[comments.length - 1];
    return (
      <div
        ref={panelRef}
        style={positionStyle}
        className={`fixed z-30 ${defaultAnchorClass} flex flex-col items-end gap-1.5 max-w-[calc(100vw-16px)]`}
      >
        {latest && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-2xl border border-[#C8A96B]/35 bg-[#142D24]/70 backdrop-blur-md px-3 py-1.5 text-[11px] text-[#F2EFE5] shadow-lg max-w-[260px] truncate text-left"
          >
            <strong className="text-[#C8A96B]">{latest.authorName}:</strong> {latest.message}
          </button>
        )}
        <div className="flex items-center rounded-full border border-[#C8A96B]/50 bg-[#142D24]/80 backdrop-blur-md shadow-xl overflow-hidden">
          <div
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            title="Drag anywhere"
            className="touch-none cursor-grab active:cursor-grabbing px-2.5 py-2.5 text-[#A5B3A7] hover:text-[#C8A96B]"
          >
            <GripHorizontal className="w-4 h-4" />
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pr-3.5 py-2.5 flex items-center gap-1.5 text-xs font-bold text-[#F2EFE5]"
          >
            <MessageSquare className="w-4 h-4 text-[#C8A96B]" />
            <span>Live Chat</span>
            <span className="rounded-full bg-[#C8A96B] text-[#142D24] px-1.5 py-0.5 text-[10px] font-mono leading-none">
              {comments.length}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={panelRef}
      style={positionStyle}
      className={`fixed z-30 ${defaultAnchorClass} w-[min(325px,calc(100vw-16px))] sm:w-[345px] rounded-2xl border border-[#C8A96B]/35 bg-[#142D24]/60 backdrop-blur-md shadow-2xl flex flex-col overflow-hidden`}
    >
      {/* Draggable Handle Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#325A48]/60 bg-[#142D24]/55">
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          title="Drag anywhere on screen"
          className="touch-none cursor-grab active:cursor-grabbing flex items-center gap-1.5 flex-1 min-w-0 select-none py-0.5"
        >
          <GripHorizontal className="w-4 h-4 text-[#C8A96B] shrink-0" />
          <MessageSquare className="w-3.5 h-3.5 text-[#C8A96B] shrink-0" />
          <span className="font-display text-sm font-bold text-[#F2EFE5] tracking-wide truncate">
            LIVE COMMENTS
          </span>
          <span className="rounded-full bg-[#244536]/80 px-1.5 py-0.5 text-[10px] font-mono text-[#C8A96B]">
            {comments.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {pos && (
            <button
              type="button"
              onClick={() => {
                setPos(null);
                localStorage.removeItem(POS_STORAGE_KEY);
              }}
              className="rounded-lg px-1.5 py-1 text-[10px] text-[#A5B3A7] hover:text-[#F2EFE5]"
              title="Reset position"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="Minimize chat"
            className="rounded-lg p-1 text-[#A5B3A7] hover:text-[#F2EFE5] hover:bg-[#244536]/60"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Translucent Live Message Stream */}
      <div
        ref={listRef}
        className="px-2.5 py-2 space-y-1.5 max-h-[155px] sm:max-h-[200px] overflow-y-auto"
      >
        {comments.length === 0 ? (
          <div className="py-5 text-center text-[11px] text-[#F2EFE5]/70">
            Chat while watching — drop a comment below!
          </div>
        ) : (
          comments.slice(-25).map((c) => {
            const matchedTeam = c.teamTag
              ? teams.find((t) => t.shortName === c.teamTag)
              : undefined;
            return (
              <div
                key={c.id}
                className="rounded-xl bg-[#142D24]/65 border border-[#325A48]/50 px-2.5 py-1.5 text-[11px] leading-snug flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-[#C8A96B] mr-1">{c.authorName}</span>
                  {matchedTeam && (
                    <span
                      className="inline-block rounded px-1 py-0 text-[9px] font-bold text-white mr-1 align-middle"
                      style={{ backgroundColor: matchedTeam.primaryColor }}
                    >
                      {matchedTeam.shortName}
                    </span>
                  )}
                  <span className="text-[#F2EFE5] break-words">{c.message}</span>
                </div>
                {user?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(c.id)}
                    title="Delete comment"
                    className="text-red-400/80 hover:text-red-300 shrink-0 mt-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Compact Controls + Composer */}
      <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[#325A48]/50 bg-[#142D24]/50 space-y-1.5">
        {/* Cheer + Quick 1-Tap Reactions */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          {teams.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTeamTag((prev) => (prev === t.shortName ? '' : t.shortName))}
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold border transition-colors ${
                teamTag === t.shortName
                  ? 'border-[#C8A96B] text-white'
                  : 'border-[#325A48]/80 bg-[#142D24]/70 text-[#A5B3A7]'
              }`}
              style={teamTag === t.shortName ? { backgroundColor: t.primaryColor } : undefined}
            >
              {t.shortName}
            </button>
          ))}
          {QUICK_REACTIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={sending}
              onClick={() => void submitComment(chip)}
              className="shrink-0 rounded-md border border-[#325A48]/80 bg-[#244536]/70 hover:border-[#C8A96B]/60 px-1.5 py-0.5 text-[10px] text-[#F2EFE5]"
            >
              {chip}
            </button>
          ))}
        </div>

        {error && (
          <p className="text-[10px] text-red-200 bg-red-950/60 border border-red-400/40 rounded-lg px-2 py-1">
            {error}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitComment(message);
          }}
          className="space-y-1.5"
        >
          {editingName ? (
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your name (saved automatically)"
              maxLength={30}
              required
              className="w-full rounded-xl border border-[#325A48] bg-[#142D24]/85 px-2.5 py-1.5 text-xs text-[#F2EFE5] placeholder-[#A5B3A7]/70 focus:border-[#C8A96B] focus:outline-none"
            />
          ) : (
            <div className="flex items-center justify-between text-[10px] text-[#A5B3A7] px-0.5">
              <span>
                Chatting as <strong className="text-[#F2EFE5]">{authorName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="inline-flex items-center gap-1 text-[#C8A96B] hover:underline"
              >
                <Edit2 className="w-2.5 h-2.5" />
                Change
              </button>
            </div>
          )}

          <div className="flex gap-1.5">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Say something live..."
              maxLength={200}
              required
              className="flex-1 min-w-0 rounded-xl border border-[#325A48] bg-[#142D24]/85 px-2.5 py-1.5 text-xs text-[#F2EFE5] placeholder-[#A5B3A7]/70 focus:border-[#C8A96B] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              aria-label="Send comment"
              className="rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-[#142D24] inline-flex items-center gap-1 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
