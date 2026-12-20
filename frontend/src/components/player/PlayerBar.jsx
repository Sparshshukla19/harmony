import { usePlayer, usePlayerProgress } from '../../context/PlayerContext.jsx';
import { useFavourites } from '../../context/FavouritesContext.jsx';
import Cover from '../ui/Cover.jsx';
import { HeartIcon, PauseIcon, PlayIcon } from '../ui/Icons.jsx';

/** Persistent mini-player pinned above the bottom nav. Tap to expand. */
export default function PlayerBar() {
  const { current, isPlaying, isBuffering, togglePlay, setExpanded } = usePlayer();
  const { position, duration } = usePlayerProgress();
  const { isLiked, toggleLike } = useFavourites();

  if (!current) return null;

  const max = duration || current.durationSec || 0;
  const pct = max ? Math.min(100, (position / max) * 100) : 0;
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div className="fixed inset-x-2 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.25rem)] z-40">
      <div
        role="button"
        tabIndex={0}
        aria-label="Open now playing"
        onClick={() => setExpanded(true)}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setExpanded(true)}
        className="relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-lg bg-surface-raised p-2 pr-2 shadow-lg shadow-black/50"
      >
        <Cover track={current} size="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{current.title}</p>
          <p className="truncate text-xs text-muted">
            {isBuffering && !isPlaying ? 'Loading…' : current.artist}
          </p>
        </div>

        <button
          onClick={stop(() => toggleLike(current))}
          aria-label={isLiked(current) ? 'Unlike' : 'Like'}
          className={`p-2 ${isLiked(current) ? 'text-brand' : 'text-muted'}`}
        >
          <HeartIcon size={22} filled={isLiked(current)} />
        </button>
        <button
          onClick={stop(togglePlay)}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="grid h-10 w-10 place-items-center rounded-full bg-white text-black"
        >
          {isPlaying ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
        </button>

        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
          <div className="h-full bg-white" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
