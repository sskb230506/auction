import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { AudienceComment, Team } from '../types';

const NAME_STORAGE_KEY = 'cricket_auction_audience_name';
const QUICK_REACTIONS = [
  'What a steal!',
  'Great bid!',
  'Push it higher!',
  'Must buy!',
];

export function AudienceComments({
  comments,
  teams,
}: {
  comments: AudienceComment[];
  teams: Team[];
}) {
  const { user } = useAuth();
  const [authorName, setAuthorName] = useState(
    () => user?.displayName || localStorage.getItem(NAME_STORAGE_KEY) || '',
  );
  const [message, setMessage] = useState('');
  const [teamTag, setTeamTag] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [user?.displayName, authorName]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [comments.length]);

  const submitComment = async (textToSend: string) => {
    const cleanName = authorName.trim();
    const cleanMsg = textToSend.trim();
    if (cleanName.length < 2) {
      setError('Enter your name (at least 2 letters)');
      return;
    }
    if (!cleanMsg) return;

    localStorage.setItem(NAME_STORAGE_KEY, cleanName);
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
      setError(err instanceof Error ? err.message : 'Could not send comment');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitComment(message);
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/comments/${id}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
  };

  return (
    <div className="rounded-2xl border border-[#325A48] bg-[#244536] p-4 shadow-lg flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#F2EFE5] uppercase tracking-wide">
          <MessageSquare className="w-4 h-4 text-[#C8A96B]" />
          Audience Comments
        </h3>
        <span className="rounded-full bg-[#142D24] border border-[#325A48] px-2.5 py-0.5 text-[10px] font-semibold text-[#C8A96B]">
          {comments.length} live
        </span>
      </div>

      {/* Live Comment Stream */}
      <div
        ref={listRef}
        className="space-y-2 max-h-64 min-h-[160px] overflow-y-auto pr-1 mb-3"
      >
        {comments.length === 0 ? (
          <div className="h-36 flex items-center justify-center text-center text-xs text-[#A5B3A7] px-4">
            No audience comments yet. Drop your name below and cheer for your team!
          </div>
        ) : (
          comments.map((c) => {
            const matchedTeam = c.teamTag
              ? teams.find((t) => t.shortName === c.teamTag)
              : undefined;
            return (
              <div
                key={c.id}
                className="rounded-xl bg-[#142D24]/90 border border-[#325A48]/80 px-3 py-2 text-xs group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-[#F2EFE5] truncate">{c.authorName}</span>
                    {c.roleLabel !== 'AUDIENCE' && (
                      <span className="rounded bg-[#C8A96B]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#C8A96B]">
                        {c.roleLabel}
                      </span>
                    )}
                    {matchedTeam && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                        style={{ backgroundColor: matchedTeam.primaryColor }}
                      >
                        {matchedTeam.shortName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] text-[#A5B3A7]">
                      {new Date(c.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {user?.role === 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(c.id)}
                        title="Delete comment"
                        className="text-red-400/70 hover:text-red-300"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[#F2EFE5]/90 mt-1 leading-snug break-words">{c.message}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Cheer Team Selector + Reaction Chips */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <span className="text-[10px] uppercase tracking-wider text-[#A5B3A7] mr-0.5">Cheer:</span>
        <button
          type="button"
          onClick={() => setTeamTag('')}
          className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold border ${
            teamTag === ''
              ? 'border-[#C8A96B] bg-[#C8A96B]/20 text-[#C8A96B]'
              : 'border-[#325A48] bg-[#142D24] text-[#A5B3A7]'
          }`}
        >
          All
        </button>
        {teams.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTeamTag(t.shortName)}
            className={`rounded-lg px-2 py-0.5 text-[10px] font-bold border transition-colors ${
              teamTag === t.shortName
                ? 'border-[#C8A96B] text-white'
                : 'border-[#325A48] bg-[#142D24] text-[#A5B3A7]'
            }`}
            style={teamTag === t.shortName ? { backgroundColor: t.primaryColor } : undefined}
          >
            {t.shortName}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 mb-2.5">
        {QUICK_REACTIONS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={sending}
            onClick={() => void submitComment(chip)}
            className="rounded-lg border border-[#325A48] bg-[#142D24]/80 hover:border-[#C8A96B]/50 px-2 py-1 text-[10px] text-[#A5B3A7] hover:text-[#F2EFE5] transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-2 text-[11px] text-red-300 bg-red-950/40 border border-red-400/40 rounded-lg px-2.5 py-1">
          {error}
        </p>
      )}

      {/* Name + Message Form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <input
          type="text"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="Your name (e.g. Rahul)"
          maxLength={30}
          required
          className="w-full rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-xs text-[#F2EFE5] placeholder-[#A5B3A7]/60 focus:border-[#C8A96B] focus:outline-none"
        />
        <div className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a live comment..."
            maxLength={200}
            required
            className="flex-1 min-w-0 rounded-xl border border-[#325A48] bg-[#142D24] px-3 py-2 text-xs text-[#F2EFE5] placeholder-[#A5B3A7]/60 focus:border-[#C8A96B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-[#142D24] inline-flex items-center gap-1 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
