import { useCallback, useEffect, useRef, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce.js';
import * as tracksApi from '../api/tracks.js';
import * as youtubeApi from '../api/youtube.js';
import { errorMessage } from '../api/client.js';
import { fromYouTubeResult } from '../utils/track.js';
import TrackList from '../components/tracks/TrackList.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { SearchIcon } from '../components/ui/Icons.jsx';

const IDLE = { uploads: [], youtube: [], loading: false, youtubeError: '', term: '' };

export default function Search() {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 600); // each uncached YouTube search costs ~101 quota units
  const [state, setState] = useState(IDLE);
  const requestId = useRef(0);

  const run = useCallback(async (raw) => {
    const term = raw.trim();
    const id = ++requestId.current;
    if (term.length < 2) {
      setState(IDLE);
      return;
    }
    setState((s) => ({ ...s, loading: true, youtubeError: '' }));

    const [uploads, youtube] = await Promise.allSettled([
      tracksApi.listTracks({ q: term, limit: 10 }),
      youtubeApi.searchYouTube(term),
    ]);
    if (id !== requestId.current) return; // a newer search superseded this one

    setState({
      uploads: uploads.status === 'fulfilled' ? uploads.value.tracks : [],
      youtube: youtube.status === 'fulfilled' ? youtube.value.results.map(fromYouTubeResult) : [],
      youtubeError: youtube.status === 'rejected' ? errorMessage(youtube.reason, 'YouTube search failed') : '',
      loading: false,
      term,
    });
  }, []);

  useEffect(() => {
    run(debounced);
  }, [debounced, run]);

  const { uploads, youtube, loading, youtubeError, term } = state;
  const nothingFound = term && !loading && !uploads.length && !youtube.length && !youtubeError;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Search</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        className="sticky top-0 z-10 -mx-4 bg-base px-4 pb-3 pt-1"
      >
        <div className="relative">
          <SearchIcon size={20} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-black" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Songs, artists, or YouTube music"
            enterKeyHint="search"
            autoComplete="off"
            className="w-full rounded-full bg-white py-3 pl-10 pr-4 text-sm font-medium text-black outline-none placeholder:text-zinc-500"
          />
        </div>
      </form>

      {loading && <Spinner />}

      {!loading && !term && (
        <p className="py-10 text-center text-sm text-muted">Search uploaded tracks and YouTube in one place.</p>
      )}
      {nothingFound && <p className="py-10 text-center text-sm text-muted">No results for “{term}”.</p>}

      {uploads.length > 0 && (
        <section className="mt-2">
          <h2 className="mb-1 text-lg font-bold">From creators</h2>
          <TrackList tracks={uploads} />
        </section>
      )}

      {youtubeError && <p className="mt-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{youtubeError}</p>}

      {youtube.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-1 text-lg font-bold">On YouTube</h2>
          <TrackList tracks={youtube} />
        </section>
      )}
    </div>
  );
}
