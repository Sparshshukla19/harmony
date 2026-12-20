import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import * as historyApi from '../api/history.js';
import * as tracksApi from '../api/tracks.js';
import TrackList from '../components/tracks/TrackList.jsx';
import Cover from '../components/ui/Cover.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { ClockIcon, HeartIcon } from '../components/ui/Icons.jsx';
import { trackKey } from '../utils/track.js';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const { user } = useAuth();
  const player = usePlayer();
  const [recent, setRecent] = useState(null);
  const [uploads, setUploads] = useState(null);

  useEffect(() => {
    let cancelled = false;
    historyApi
      .recent(12)
      .then((items) => !cancelled && setRecent(items))
      .catch(() => !cancelled && setRecent([]));
    tracksApi
      .listTracks({ limit: 10 })
      .then((data) => !cancelled && setUploads(data.tracks))
      .catch(() => !cancelled && setUploads([]));
    return () => {
      cancelled = true;
    };
  }, []);

  const recentTracks = useMemo(() => (recent || []).map((item) => item.track), [recent]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-extrabold">
          {greeting()}, {user.username}
        </h1>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/liked" className="flex items-center gap-3 rounded-lg bg-surface-raised p-3 hover:bg-surface-hover">
          <span className="grid h-12 w-12 place-items-center rounded bg-gradient-to-br from-indigo-600 to-fuchsia-500">
            <HeartIcon size={22} filled />
          </span>
          <span className="font-semibold">Liked Songs</span>
        </Link>
        <Link to="/history" className="flex items-center gap-3 rounded-lg bg-surface-raised p-3 hover:bg-surface-hover">
          <span className="grid h-12 w-12 place-items-center rounded bg-zinc-700">
            <ClockIcon size={22} />
          </span>
          <span className="font-semibold">History</span>
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Recently played</h2>
        {recent === null ? (
          <Spinner />
        ) : recentTracks.length === 0 ? (
          <p className="rounded-lg bg-surface-raised p-4 text-sm text-muted">
            Nothing yet. Head to{' '}
            <Link to="/search" className="font-semibold text-white underline">
              Search
            </Link>{' '}
            and play something.
          </p>
        ) : (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
            {recentTracks.map((track, i) => {
              const active = player.current && trackKey(player.current) === trackKey(track);
              return (
                <button
                  key={trackKey(track)}
                  onClick={() => (active ? player.togglePlay() : player.playQueue(recentTracks, i))}
                  className="w-32 flex-none text-left"
                >
                  <Cover track={track} size="h-32 w-32" rounded="rounded-lg" />
                  <p className={`mt-2 truncate text-sm font-semibold ${active ? 'text-brand' : ''}`}>{track.title}</p>
                  <p className="truncate text-xs text-muted">{track.artist}</p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">New from creators</h2>
        {uploads === null ? (
          <Spinner />
        ) : (
          <TrackList tracks={uploads} emptyText="No uploads yet. Creators can add tracks from the Upload tab." />
        )}
      </section>
    </div>
  );
}
