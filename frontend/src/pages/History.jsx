import { useCallback, useEffect, useState } from 'react';
import * as historyApi from '../api/history.js';
import { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import TrackList from '../components/tracks/TrackList.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { timeAgo } from '../utils/formatTime.js';

export default function History() {
  const toast = useToast();
  const [events, setEvents] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadPage = useCallback(
    async (nextPage) => {
      try {
        const data = await historyApi.list(nextPage, 30);
        setEvents((prev) => (nextPage === 1 ? data.events : [...(prev || []), ...data.events]));
        setPage(nextPage);
        setHasMore(data.hasMore);
      } catch (err) {
        setEvents((prev) => prev || []);
        toast(errorMessage(err, 'Could not load history'), 'error');
      }
    },
    [toast]
  );

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const more = async () => {
    setLoadingMore(true);
    await loadPage(page + 1);
    setLoadingMore(false);
  };

  const clear = async () => {
    try {
      await historyApi.clear();
      setEvents([]);
      setHasMore(false);
      setConfirmClear(false);
    } catch (err) {
      toast(errorMessage(err, 'Could not clear history'), 'error');
    }
  };

  if (events === null) return <Spinner />;

  const tracks = events.map((e) => e.track);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">History</h1>
        {events.length > 0 && (
          <button onClick={() => setConfirmClear(true)} className="text-sm font-semibold text-muted hover:text-white">
            Clear all
          </button>
        )}
      </div>

      <TrackList
        tracks={tracks}
        subtitleFor={(_, i) => timeAgo(events[i].playedAt)}
        emptyText="Songs you play will show up here."
      />

      {hasMore && (
        <button
          onClick={more}
          disabled={loadingMore}
          className="mx-auto mt-4 block rounded-full border border-white/30 px-6 py-2 text-sm font-semibold disabled:opacity-50"
        >
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear listening history?">
        <p className="mb-4 text-sm text-muted">This removes every entry, including your Recently Played shelf.</p>
        <div className="flex gap-3">
          <button onClick={() => setConfirmClear(false)} className="flex-1 rounded-full border border-white/30 py-3 font-semibold">
            Cancel
          </button>
          <button onClick={clear} className="flex-1 rounded-full bg-red-500 py-3 font-bold">
            Clear
          </button>
        </div>
      </Modal>
    </div>
  );
}
