import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../lib/api';
import { getSocket } from '../lib/socket';
import { soundEngine } from '../lib/sound';
import type { AudienceComment, FullAuctionSnapshot, Player, Team } from '../types';

export interface SettlementAnnouncement {
  id: string;
  result: 'SOLD' | 'UNSOLD';
  player: Player;
  team: Team | null;
  finalPrice: number;
}

interface AuctionContextValue {
  snapshot: FullAuctionSnapshot | null;
  loading: boolean;
  connected: boolean;
  remainingMs: number;
  remainingSeconds: number;
  announcement: SettlementAnnouncement | null;
  dismissAnnouncement: () => void;
  muted: boolean;
  toggleMute: () => void;
  tvMode: boolean;
  enterTvMode: () => Promise<void>;
  exitTvMode: () => Promise<void>;
  refreshState: () => Promise<void>;
}

const AuctionContext = createContext<AuctionContextValue | undefined>(undefined);

export function AuctionProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<FullAuctionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const [announcement, setAnnouncement] = useState<SettlementAnnouncement | null>(null);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [tvMode, setTvMode] = useState(false);

  const enterTvMode = useCallback(async () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return;
    }
    setTvMode(true);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen without gesture or in headless mode; TV layout still activates
    }
  }, []);

  const exitTvMode = useCallback(async () => {
    setTvMode(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit errors
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        // Keep tvMode controlled explicitly if entered without fullscreen, or sync on Esc
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTvMode(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth < 768) {
        setTvMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const timerEndsAtRef = useRef<number | null>(null);
  const serverOffsetMsRef = useRef<number>(0);
  const lastTickSoundSecondRef = useRef<number | null>(null);
  const announcementTimeoutRef = useRef<number | null>(null);

  const syncTimerFromState = useCallback((state: FullAuctionSnapshot['state']) => {
    if (state.serverTime) {
      serverOffsetMsRef.current = new Date(state.serverTime).getTime() - Date.now();
    }
    if (state.status === 'RUNNING' && state.biddingPhase === 'LIVE' && state.timerEndsAt) {
      timerEndsAtRef.current = new Date(state.timerEndsAt).getTime();
      const nowServer = Date.now() + serverOffsetMsRef.current;
      setRemainingMs(Math.max(0, timerEndsAtRef.current - nowServer));
    } else {
      timerEndsAtRef.current = null;
      setRemainingMs(Math.max(0, state.remainingMs ?? state.timerRemainingMs ?? 0));
    }
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const data = await apiRequest<FullAuctionSnapshot>('/api/auction/state');
      setSnapshot(data);
      syncTimerFromState(data.state);
    } catch (err) {
      console.error('Failed to load auction state:', err);
    } finally {
      setLoading(false);
    }
  }, [syncTimerFromState]);

  const dismissAnnouncement = useCallback(() => {
    setAnnouncement(null);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  useEffect(() => {
    void refreshState();

    const socket = getSocket();

    const onConnect = () => {
      setConnected(true);
      socket.emit('state:sync');
    };
    const onDisconnect = () => setConnected(false);

    const onAuctionState = (data: FullAuctionSnapshot) => {
      setSnapshot(data);
      setLoading(false);
      syncTimerFromState(data.state);
      if (data.state.biddingPhase === 'LIVE') {
        setAnnouncement(null);
      }
    };

    const onTimerUpdated = (payload: {
      remainingMs: number;
      remainingSeconds: number;
      biddingPhase: string;
      timerEndsAt: string | null;
      serverTime?: string;
    }) => {
      if (payload.serverTime) {
        serverOffsetMsRef.current = new Date(payload.serverTime).getTime() - Date.now();
      }
      if (payload.biddingPhase === 'LIVE' && payload.timerEndsAt) {
        timerEndsAtRef.current = new Date(payload.timerEndsAt).getTime();
      } else {
        timerEndsAtRef.current = null;
      }
      setRemainingMs(Math.max(0, payload.remainingMs));

      if (
        payload.biddingPhase === 'LIVE' &&
        payload.remainingSeconds > 0 &&
        payload.remainingSeconds <= 3 &&
        lastTickSoundSecondRef.current !== payload.remainingSeconds
      ) {
        lastTickSoundSecondRef.current = payload.remainingSeconds;
        soundEngine.playTick(payload.remainingSeconds <= 2);
      }
    };

    const onBidPlaced = () => {
      lastTickSoundSecondRef.current = null;
      soundEngine.playBid();
    };

    const onPlayerCurrent = () => {
      lastTickSoundSecondRef.current = null;
      setAnnouncement(null);
    };

    const showAnnouncement = (item: SettlementAnnouncement) => {
      setAnnouncement(item);
      if (announcementTimeoutRef.current) {
        window.clearTimeout(announcementTimeoutRef.current);
      }
      announcementTimeoutRef.current = window.setTimeout(() => {
        setAnnouncement(null);
      }, 4500);
    };

    const onPlayerSold = (payload: {
      player: Player;
      team: Team;
      finalPrice: number;
    }) => {
      soundEngine.playSold();
      showAnnouncement({
        id: `sold-${payload.player.id}-${Date.now()}`,
        result: 'SOLD',
        player: payload.player,
        team: payload.team,
        finalPrice: payload.finalPrice,
      });
    };

    const onPlayerUnsold = (payload: { player: Player }) => {
      soundEngine.playUnsold();
      showAnnouncement({
        id: `unsold-${payload.player.id}-${Date.now()}`,
        result: 'UNSOLD',
        player: payload.player,
        team: null,
        finalPrice: 0,
      });
    };

    const onCommentAdded = (payload: { comment: AudienceComment }) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        if (prev.comments.some((c) => c.id === payload.comment.id)) return prev;
        return {
          ...prev,
          comments: [...prev.comments, payload.comment].slice(-50),
        };
      });
    };

    const onCommentDeleted = (payload: { commentId: string }) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          comments: prev.comments.filter((c) => c.id !== payload.commentId),
        };
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('auction:state', onAuctionState);
    socket.on('timer:updated', onTimerUpdated);
    socket.on('bid:placed', onBidPlaced);
    socket.on('player:current', onPlayerCurrent);
    socket.on('player:sold', onPlayerSold);
    socket.on('player:unsold', onPlayerUnsold);
    socket.on('comment:added', onCommentAdded);
    socket.on('comment:deleted', onCommentDeleted);

    if (socket.connected) {
      setConnected(true);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('auction:state', onAuctionState);
      socket.off('timer:updated', onTimerUpdated);
      socket.off('bid:placed', onBidPlaced);
      socket.off('player:current', onPlayerCurrent);
      socket.off('player:sold', onPlayerSold);
      socket.off('player:unsold', onPlayerUnsold);
      socket.off('comment:added', onCommentAdded);
      socket.off('comment:deleted', onCommentDeleted);
    };
  }, [refreshState, syncTimerFromState]);

  // Smooth local countdown interpolation for fluid circular SVG animation
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (
        snapshot?.state.status === 'RUNNING' &&
        snapshot?.state.biddingPhase === 'LIVE' &&
        timerEndsAtRef.current
      ) {
        const nowServer = Date.now() + serverOffsetMsRef.current;
        setRemainingMs(Math.max(0, timerEndsAtRef.current - nowServer));
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [snapshot?.state.status, snapshot?.state.biddingPhase]);

  const remainingSeconds = Math.ceil(remainingMs / 1000);

  return (
    <AuctionContext.Provider
      value={{
        snapshot,
        loading,
        connected,
        remainingMs,
        remainingSeconds,
        announcement,
        dismissAnnouncement,
        muted,
        toggleMute,
        tvMode,
        enterTvMode,
        exitTvMode,
        refreshState,
      }}
    >
      {children}
    </AuctionContext.Provider>
  );
}

export function useAuction() {
  const ctx = useContext(AuctionContext);
  if (!ctx) {
    throw new Error('useAuction must be used inside AuctionProvider');
  }
  return ctx;
}
