import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Spinner from '../ui/Spinner.jsx';
import { PlusIcon } from '../ui/Icons.jsx';
import * as playlistsApi from '../../api/playlists.js';
import { errorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function AddToPlaylistSheet({ track, open, onClose }) {
  const toast = useToast();
  const [playlists, setPlaylists] = useState(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setPlaylists(null);
    playlistsApi
      .listPlaylists()
      .then((list) => !cancelled && setPlaylists(list))
      .catch((err) => {
        if (cancelled) return;
        setPlaylists([]);
        toast(errorMessage(err, 'Could not load playlists'), 'error');
      });
    return () => {
      cancelled = true;
    };
  }, [open, toast]);

  const addTo = async (playlist) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await playlistsApi.addToPlaylist(playlist._id, track);
      toast(result.added ? `Added to ${playlist.name}` : `Already in ${playlist.name}`, result.added ? 'success' : 'info');
      onClose();
    } catch (err) {
      toast(errorMessage(err, 'Could not add track'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const createAndAdd = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const playlist = await playlistsApi.createPlaylist(trimmed);
      await playlistsApi.addToPlaylist(playlist._id, track);
      toast(`Added to ${playlist.name}`, 'success');
      setName('');
      onClose();
    } catch (err) {
      toast(errorMessage(err, 'Could not create playlist'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add to playlist">
      <form onSubmit={createAndAdd} className="mb-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder="New playlist name"
          className="min-w-0 flex-1 rounded-lg bg-surface px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-brand"
        />
        <button
          disabled={!name.trim() || busy}
          className="flex items-center gap-1 rounded-lg bg-brand px-3 text-sm font-semibold text-black disabled:opacity-40"
        >
          <PlusIcon size={16} /> Create
        </button>
      </form>

      {playlists === null ? (
        <Spinner />
      ) : playlists.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">No playlists yet. Create one above.</p>
      ) : (
        <ul className="space-y-1">
          {playlists.map((p) => (
            <li key={p._id}>
              <button
                onClick={() => addTo(p)}
                disabled={busy}
                className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left hover:bg-surface-hover disabled:opacity-50"
              >
                <span className="truncate font-medium">{p.name}</span>
                <span className="ml-3 flex-none text-xs text-muted">{p.trackCount} tracks</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
