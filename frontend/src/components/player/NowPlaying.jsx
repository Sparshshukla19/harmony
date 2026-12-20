import { useEffect, useState } from 'react';
import { usePlayer } from '../../context/PlayerContext.jsx';
import { useFavourites } from '../../context/FavouritesContext.jsx';
import Cover from '../ui/Cover.jsx';
import ProgressBar from './ProgressBar.jsx';
import PlayerControls from './PlayerControls.jsx';
import AddToPlaylistSheet from '../tracks/AddToPlaylistSheet.jsx';
import { ChevronDownIcon, HeartIcon, ListPlusIcon } from '../ui/Icons.jsx';

/**
 * Full-screen Now Playing. For `upload` tracks it shows the artwork; for `youtube`
 * tracks it reserves the slot where the persistent YouTubeFrame is positioned
 * (both use the --yt-w / --yt-h CSS variables so they line up exactly).
 */
export default function NowPlaying() {
  const { current, expanded, setExpanded } = usePlayer();
  const { isLiked, toggleLike } = useFavourites();
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = expanded ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKey = (e) => e.key === 'Escape' && setExpanded(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded, setExpanded]);

  if (!current) return null;
  const isYouTube = current.source === 'youtube';

  return (
    <>
      <div
        aria-hidden={!expanded}
        className={`fixed inset-0 z-50 flex flex-col overflow-y-auto bg-gradient-to-b from-zinc-700 via-base to-base px-6 transition-[transform,visibility] duration-300 ${
          expanded ? 'visible translate-y-0' : 'invisible translate-y-full'
        }`}
      >
        <div className="safe-top">
          <div className="flex h-[4.25rem] items-center justify-between">
            <button onClick={() => setExpanded(false)} aria-label="Close now playing" className="-ml-2 p-2">
              <ChevronDownIcon size={28} />
            </button>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">Now playing</p>
            <button onClick={() => setSheetOpen(true)} aria-label="Add to playlist" className="-mr-2 p-2">
              <ListPlusIcon size={24} />
            </button>
          </div>
        </div>

        {isYouTube ? (
          // Reserves the space the persistent YouTube player floats over
          <div className="mx-auto h-[var(--yt-h)] w-[var(--yt-w)] flex-none" />
        ) : (
          <div className="mx-auto w-[min(80vw,22rem)] flex-none">
            <Cover track={current} size="aspect-square w-full" rounded="rounded-xl" className="shadow-2xl" />
          </div>
        )}

        <div className="mx-auto mt-8 flex w-full max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold">{current.title}</h2>
            <p className="truncate text-muted">{current.artist}</p>
          </div>
          <button
            onClick={() => toggleLike(current)}
            aria-label={isLiked(current) ? 'Unlike' : 'Like'}
            className={`p-2 ${isLiked(current) ? 'text-brand' : 'text-white'}`}
          >
            <HeartIcon size={28} filled={isLiked(current)} />
          </button>
        </div>

        <div className="mx-auto mt-5 w-full max-w-md">
          <ProgressBar />
        </div>
        <div className="mx-auto mt-4 w-full max-w-md">
          <PlayerControls />
        </div>

        {isYouTube && (
          <p className="mx-auto mt-6 text-center text-xs text-muted">Playing from YouTube</p>
        )}
        <div className="h-[calc(env(safe-area-inset-bottom)+1.5rem)] flex-none" />
      </div>

      <AddToPlaylistSheet track={current} open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
