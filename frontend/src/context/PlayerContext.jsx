import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';
import { useYouTubeApi } from '../hooks/useYouTubeApi.js';
import YouTubeFrame from '../components/player/YouTubeFrame.jsx';
import * as historyApi from '../api/history.js';
import { mediaUrl } from '../utils/media.js';
import { trackKey } from '../utils/track.js';

const PlayerContext = createContext(null);
const ProgressContext = createContext({ position: 0, duration: 0 });

// A play is only logged after the track has been current for this long, so
// rapidly skipping through the queue doesn't spam the history.
const HISTORY_START_DELAY_MS = 3000;

// YT.PlayerState values
const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

function youtubeErrorMessage(code) {
  if (code === 101 || code === 150) return "This video can't be played outside YouTube. Skipping…";
  if (code === 100) return 'This video is no longer available. Skipping…';
  return 'YouTube playback error. Skipping…';
}

export function PlayerProvider({ children }) {
  const { user, streamTokenRef, getStreamToken } = useAuth();
  const toast = useToast();
  const ytApiReady = useYouTubeApi(Boolean(user));

  // ---- engines ----
  const audioRef = useRef(null);
  const hostRef = useRef(null);
  const ytRef = useRef(null);
  const ytReadyRef = useRef(false);
  const pendingYtRef = useRef(null); // video queued before the player finished loading
  const pollRef = useRef(null);

  // ---- state ----
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [repeat, setRepeat] = useState('off'); // 'off' | 'all' | 'one'
  const [shuffle, setShuffle] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  // Mirrors of state for use inside long-lived callbacks (audio/YT events)
  const queueRef = useRef([]);
  const indexRef = useRef(-1);
  const repeatRef = useRef('off');
  const shuffleRef = useRef(false);
  const positionRef = useRef(0);
  const isPlayingRef = useRef(false);
  const failuresRef = useRef(0);
  const playIdRef = useRef(0);
  const historyRef = useRef({ timer: null, eventId: null });
  const handlersRef = useRef({});

  const current = index >= 0 ? queue[index] ?? null : null;
  const currentRef = useRef(null);
  currentRef.current = current;
  repeatRef.current = repeat;
  shuffleRef.current = shuffle;
  isPlayingRef.current = isPlaying;

  const updatePosition = useCallback((seconds) => {
    positionRef.current = seconds;
    setPosition(seconds);
  }, []);

  const stopPoll = useCallback(() => {
    clearInterval(pollRef.current);
    pollRef.current = null;
  }, []);

  const startPoll = useCallback(() => {
    stopPoll();
    pollRef.current = setInterval(() => {
      const player = ytRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      updatePosition(player.getCurrentTime() || 0);
      const d = player.getDuration?.();
      if (d) setDuration(d);
    }, 500);
  }, [stopPoll, updatePosition]);

  // ---------------------------------------------------------------- history
  const flushProgress = useCallback((completed = false) => {
    const h = historyRef.current;
    if (!h.eventId) return;
    const patch = { progressSec: Math.round(positionRef.current) };
    if (completed) patch.completed = true;
    historyApi.updateProgress(h.eventId, patch).catch(() => {});
    if (completed) h.eventId = null;
  }, []);

  const scheduleHistory = useCallback((track) => {
    const h = historyRef.current;
    clearTimeout(h.timer);
    h.eventId = null;
    h.timer = setTimeout(async () => {
      try {
        const data = await historyApi.logPlay(track);
        const now = currentRef.current;
        if (now && trackKey(now) === trackKey(track)) h.eventId = data.event._id;
      } catch {
        /* history is best-effort */
      }
    }, HISTORY_START_DELAY_MS);
  }, []);

  // --------------------------------------------------------------- playback
  const startTrack = useCallback(
    async (track) => {
      const playId = ++playIdRef.current;

      flushProgress();
      historyRef.current.eventId = null;
      scheduleHistory(track);

      updatePosition(0);
      setDuration(track.durationSec || 0);
      setIsBuffering(true);

      const audio = audioRef.current;

      if (track.source === 'youtube') {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        if (ytReadyRef.current) {
          ytRef.current.loadVideoById(track.youtubeVideoId);
        } else {
          pendingYtRef.current = track.youtubeVideoId; // played from onReady
        }
        return;
      }

      // Upload track: HTML5 <audio>
      pendingYtRef.current = null;
      stopPoll();
      if (ytReadyRef.current) {
        try {
          ytRef.current.stopVideo();
        } catch {
          /* player not ready yet */
        }
      }

      let token = streamTokenRef.current;
      if (!token) {
        try {
          token = await getStreamToken();
        } catch {
          toast('Could not authorise playback', 'error');
          setIsBuffering(false);
          return;
        }
        if (playIdRef.current !== playId) return; // user already picked another track
      }

      audio.src = `${mediaUrl(track.audioUrl)}?token=${encodeURIComponent(token)}`;
      audio.play().catch((err) => {
        if (err.name === 'AbortError') return; // superseded by another load
        setIsPlaying(false);
        setIsBuffering(false);
        if (err.name === 'NotAllowedError') toast('Tap play to start playback', 'info');
      });
    },
    [flushProgress, scheduleHistory, updatePosition, stopPoll, streamTokenRef, getStreamToken, toast]
  );

  const goTo = useCallback(
    (i) => {
      const list = queueRef.current;
      if (i < 0 || i >= list.length) return;
      indexRef.current = i;
      setIndex(i);
      startTrack(list[i]);
    },
    [startTrack]
  );

  const playQueue = useCallback(
    (tracks, startIndex = 0, opts = {}) => {
      if (!tracks?.length) return;
      if (typeof opts.shuffle === 'boolean') {
        shuffleRef.current = opts.shuffle;
        setShuffle(opts.shuffle);
      }
      failuresRef.current = 0;
      queueRef.current = tracks;
      setQueue(tracks);
      goTo(startIndex);
    },
    [goTo]
  );

  const playTrack = useCallback((track) => playQueue([track], 0), [playQueue]);

  const addToQueue = useCallback(
    (track) => {
      if (!queueRef.current.length) {
        playTrack(track);
        return;
      }
      const next = [...queueRef.current, track];
      queueRef.current = next;
      setQueue(next);
      toast('Added to queue', 'success', 1800);
    },
    [playTrack, toast]
  );

  const next = useCallback(
    (auto = false) => {
      const list = queueRef.current;
      if (!list.length) return;
      let i;
      if (shuffleRef.current && list.length > 1) {
        do {
          i = Math.floor(Math.random() * list.length);
        } while (i === indexRef.current);
      } else {
        i = indexRef.current + 1;
      }
      if (i >= list.length) {
        if (repeatRef.current === 'all') {
          i = 0;
        } else {
          if (auto) {
            setIsPlaying(false);
            setIsBuffering(false);
          }
          return;
        }
      }
      goTo(i);
    },
    [goTo]
  );

  const seek = useCallback(
    (seconds) => {
      const track = currentRef.current;
      if (!track) return;
      const target = Math.max(0, seconds);
      if (track.source === 'youtube') ytRef.current?.seekTo?.(target, true);
      else if (audioRef.current) audioRef.current.currentTime = target;
      updatePosition(target);
    },
    [updatePosition]
  );

  const prev = useCallback(() => {
    if (positionRef.current > 3) {
      seek(0);
      return;
    }
    const i = indexRef.current - 1;
    if (i >= 0) goTo(i);
    else seek(0);
  }, [goTo, seek]);

  const togglePlay = useCallback(() => {
    const track = currentRef.current;
    if (!track) return;
    if (track.source === 'youtube') {
      const player = ytRef.current;
      if (!player?.getPlayerState) return;
      const state = player.getPlayerState();
      if (state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING) player.pauseVideo();
      else player.playVideo();
    } else {
      const audio = audioRef.current;
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
    }
  }, []);

  const handleEnded = useCallback(() => {
    flushProgress(true);
    if (repeatRef.current === 'one' && currentRef.current) {
      startTrack(currentRef.current);
      return;
    }
    next(true);
  }, [flushProgress, startTrack, next]);

  // Unplayable track: toast, then auto-skip (stopping if the whole queue is failing)
  const skipUnplayable = useCallback(
    (message) => {
      toast(message, 'error');
      failuresRef.current += 1;
      if (failuresRef.current >= queueRef.current.length) {
        failuresRef.current = 0;
        setIsPlaying(false);
        setIsBuffering(false);
        toast('No playable tracks left in the queue', 'error');
        return;
      }
      next(true);
    },
    [toast, next]
  );

  const stopAll = useCallback(() => {
    playIdRef.current += 1;
    clearTimeout(historyRef.current.timer);
    historyRef.current.eventId = null;
    stopPoll();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    try {
      ytRef.current?.stopVideo?.();
    } catch {
      /* ignore */
    }
    pendingYtRef.current = null;
    queueRef.current = [];
    indexRef.current = -1;
    setQueue([]);
    setIndex(-1);
    setIsPlaying(false);
    setIsBuffering(false);
    setExpanded(false);
    updatePosition(0);
    setDuration(0);
  }, [stopPoll, updatePosition]);

  // YouTube event handlers, kept fresh through a ref (the YT player is created once)
  handlersRef.current.onYtState = (state) => {
    if (currentRef.current?.source !== 'youtube') return;
    const player = ytRef.current;
    if (state === YT_STATE.PLAYING) {
      failuresRef.current = 0;
      setIsPlaying(true);
      setIsBuffering(false);
      const d = player.getDuration?.();
      if (d) setDuration(d);
      startPoll();
    } else if (state === YT_STATE.PAUSED) {
      setIsPlaying(false);
      stopPoll();
      updatePosition(player.getCurrentTime?.() ?? positionRef.current);
      flushProgress();
    } else if (state === YT_STATE.BUFFERING) {
      setIsBuffering(true);
    } else if (state === YT_STATE.ENDED) {
      setIsPlaying(false);
      stopPoll();
      handleEnded();
    }
  };
  handlersRef.current.onYtError = (code) => {
    if (currentRef.current?.source !== 'youtube') return;
    stopPoll();
    setIsPlaying(false);
    skipUnplayable(youtubeErrorMessage(code));
  };

  // Create the YT.Player once the IFrame API is loaded. The iframe is injected into
  // an element we append ourselves, so React never owns (or removes) it.
  useEffect(() => {
    if (!ytApiReady || ytRef.current || !hostRef.current) return undefined;
    const mount = document.createElement('div');
    hostRef.current.appendChild(mount);

    ytRef.current = new window.YT.Player(mount, {
      width: '100%',
      height: '100%',
      playerVars: {
        playsinline: 1, // required so iOS doesn't force fullscreen
        rel: 0,
        modestbranding: 1,
        controls: 1,
        fs: 0,
        iv_load_policy: 3,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          ytReadyRef.current = true;
          if (pendingYtRef.current) {
            ytRef.current.loadVideoById(pendingYtRef.current);
            pendingYtRef.current = null;
          }
        },
        onStateChange: (e) => handlersRef.current.onYtState?.(e.data),
        onError: (e) => handlersRef.current.onYtError?.(e.data),
      },
    });

    return () => {
      stopPoll();
      try {
        ytRef.current?.destroy();
      } catch {
        /* ignore */
      }
      ytRef.current = null;
      ytReadyRef.current = false;
      if (hostRef.current) hostRef.current.innerHTML = '';
    };
  }, [ytApiReady, stopPoll]);

  // Stop everything on logout
  useEffect(() => {
    if (!user) stopAll();
  }, [user, stopAll]);

  // Save progress when the page is hidden (tab switch, app switch, screen lock)
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flushProgress();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [flushProgress]);

  // Lock-screen / headset controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!current) {
      navigator.mediaSession.metadata = null;
      return;
    }
    const art = mediaUrl(current.coverUrl);
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: current.title,
      artist: current.artist,
      artwork: art ? [{ src: art, sizes: '512x512' }] : [],
    });
  }, [current]);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return undefined;
    const set = (action, handler) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* action unsupported */
      }
    };
    set('play', () => !isPlayingRef.current && togglePlay());
    set('pause', () => isPlayingRef.current && togglePlay());
    set('nexttrack', () => next(false));
    set('previoustrack', prev);
    set('seekto', (d) => d.seekTime != null && seek(d.seekTime));
    return () => ['play', 'pause', 'nexttrack', 'previoustrack', 'seekto'].forEach((a) => set(a, null));
  }, [togglePlay, next, prev, seek]);

  // Close Now Playing when nothing is queued
  useEffect(() => {
    if (!current) setExpanded(false);
  }, [current]);

  // ----------------------------------------------------------- <audio> events
  const audioEvents = {
    onPlay: () => setIsPlaying(true),
    onPlaying: () => {
      failuresRef.current = 0;
      setIsPlaying(true);
      setIsBuffering(false);
    },
    onWaiting: () => setIsBuffering(true),
    onPause: () => {
      if (currentRef.current?.source !== 'upload') return;
      setIsPlaying(false);
      flushProgress();
    },
    onTimeUpdate: (e) => {
      if (currentRef.current?.source === 'upload') updatePosition(e.currentTarget.currentTime);
    },
    onLoadedMetadata: (e) => {
      const d = e.currentTarget.duration;
      if (Number.isFinite(d) && d > 0) setDuration(d);
    },
    onEnded: () => {
      if (currentRef.current?.source === 'upload') handleEnded();
    },
    onError: (e) => {
      const audio = e.currentTarget;
      if (currentRef.current?.source !== 'upload' || !audio.getAttribute('src')) return;
      if (audio.error?.code === 1) return; // MEDIA_ERR_ABORTED (we changed the src)
      skipUnplayable('Could not load this track. Skipping…');
    },
  };

  // ------------------------------------------------------------ context value
  const value = useMemo(
    () => ({
      current,
      queue,
      index,
      isPlaying,
      isBuffering,
      expanded,
      setExpanded,
      repeat,
      shuffle,
      toggleShuffle: () => setShuffle((s) => !s),
      cycleRepeat: () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
      playQueue,
      playTrack,
      addToQueue,
      togglePlay,
      next: () => next(false),
      prev,
      seek,
    }),
    [
      current,
      queue,
      index,
      isPlaying,
      isBuffering,
      expanded,
      repeat,
      shuffle,
      playQueue,
      playTrack,
      addToQueue,
      togglePlay,
      next,
      prev,
      seek,
    ]
  );

  // Position changes ~4x/second; keeping it in its own context avoids re-rendering
  // every consumer of the main player context.
  const progressValue = useMemo(() => ({ position, duration }), [position, duration]);

  return (
    <PlayerContext.Provider value={value}>
      <ProgressContext.Provider value={progressValue}>
        {children}
        <audio ref={audioRef} playsInline preload="metadata" {...audioEvents} />
        <YouTubeFrame ref={hostRef} active={current?.source === 'youtube'} expanded={expanded} />
      </ProgressContext.Provider>
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside <PlayerProvider>');
  return ctx;
}

export const usePlayerProgress = () => useContext(ProgressContext);
