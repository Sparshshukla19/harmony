import { useState } from 'react';
import { usePlayer } from '../../context/PlayerContext.jsx';
import { useFavourites } from '../../context/FavouritesContext.jsx';
import { trackKey } from '../../utils/track.js';
import { formatTime } from '../../utils/formatTime.js';
import Cover from '../ui/Cover.jsx';
import AddToPlaylistSheet from './AddToPlaylistSheet.jsx';
import { HeartIcon, ListPlusIcon, PauseIcon, PlayIcon, TrashIcon } from '../ui/Icons.jsx';

/**
 * One row in any track list. `list` + `index` define the queue that starts when the row
 * is tapped. `actions` renders extra buttons (edit/delete on the Upload page).
 */
export default function TrackRow({ track, list, index, subtitle, onRemove, actions, showAdd = true }) {
  const player = usePlayer();
  const { isLiked, toggleLike } = useFavourites();
  const [sheetOpen, setSheetOpen] = useState(false);

  const active = player.current && trackKey(player.current) === trackKey(track);
  const playing = active && player.isPlaying;
  const liked = isLiked(track);

  const handlePlay = () => {
    if (active) player.togglePlay();
    else player.playQueue(list || [track], list ? index : 0);
  };

  return (
    <div className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-hover">
      <button onClick={handlePlay} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Play ${track.title}`}>
        <div className="relative flex-none">
          <Cover track={track} size="h-12 w-12" />
          {active && (
            <span className="absolute inset-0 grid place-items-center rounded bg-black/50 text-brand">
              {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className={`truncate text-sm font-medium ${active ? 'text-brand' : 'text-white'}`}>{track.title}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted">
            {track.source === 'youtube' && (
              <span className="rounded bg-white/10 px-1 text-[10px] font-bold uppercase tracking-wide text-white/80">
                YT
              </span>
            )}
            <span className="truncate">
              {track.artist}
              {subtitle ? ` · ${subtitle}` : ''}
            </span>
          </p>
        </div>
      </button>

      {track.durationSec > 0 && (
        <span className="hidden flex-none text-xs tabular-nums text-muted sm:block">{formatTime(track.durationSec)}</span>
      )}

      <button
        onClick={() => toggleLike(track)}
        aria-label={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
        className={`flex-none p-2 ${liked ? 'text-brand' : 'text-muted hover:text-white'}`}
      >
        <HeartIcon size={20} filled={liked} />
      </button>

      {showAdd && (
        <button
          onClick={() => setSheetOpen(true)}
          aria-label="Add to playlist"
          className="flex-none p-2 text-muted hover:text-white"
        >
          <ListPlusIcon size={20} />
        </button>
      )}

      {onRemove && (
        <button onClick={() => onRemove(track)} aria-label="Remove" className="flex-none p-2 text-muted hover:text-red-400">
          <TrashIcon size={20} />
        </button>
      )}

      {actions}

      {showAdd && <AddToPlaylistSheet track={track} open={sheetOpen} onClose={() => setSheetOpen(false)} />}
    </div>
  );
}
