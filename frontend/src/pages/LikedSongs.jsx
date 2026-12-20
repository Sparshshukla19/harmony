import { useEffect } from 'react';
import { useFavourites } from '../context/FavouritesContext.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import TrackList from '../components/tracks/TrackList.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { HeartIcon, PlayIcon, ShuffleIcon } from '../components/ui/Icons.jsx';

export default function LikedSongs() {
  const { tracks, loaded, refresh } = useFavourites();
  const player = usePlayer();

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div>
      <div className="mb-6 flex items-end gap-4">
        <span className="grid h-28 w-28 flex-none place-items-center rounded-lg bg-gradient-to-br from-indigo-600 to-fuchsia-500 shadow-xl">
          <HeartIcon size={48} filled />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">Playlist</p>
          <h1 className="text-3xl font-extrabold">Liked Songs</h1>
          <p className="text-sm text-muted">{tracks.length} songs</p>
        </div>
      </div>

      {tracks.length > 0 && (
        <div className="mb-4 flex items-center gap-3">
          <button
            onClick={() => player.playQueue(tracks, 0, { shuffle: false })}
            aria-label="Play all"
            className="grid h-14 w-14 place-items-center rounded-full bg-brand text-black"
          >
            <PlayIcon size={26} />
          </button>
          <button
            onClick={() => player.playQueue(tracks, Math.floor(Math.random() * tracks.length), { shuffle: true })}
            aria-label="Shuffle play"
            className="p-2 text-muted hover:text-white"
          >
            <ShuffleIcon size={26} />
          </button>
        </div>
      )}

      {!loaded ? <Spinner /> : <TrackList tracks={tracks} emptyText="Tap the heart on any song to save it here." />}
    </div>
  );
}
