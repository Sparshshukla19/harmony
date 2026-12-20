import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as playlistsApi from '../api/playlists.js';
import { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavourites } from '../context/FavouritesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Cover from '../components/ui/Cover.jsx';
import { HeartIcon, PlusIcon, UploadIcon } from '../components/ui/Icons.jsx';

export default function Library() {
  const { isCreator, logout, user } = useAuth();
  const { tracks: liked } = useFavourites();
  const toast = useToast();
  const [playlists, setPlaylists] = useState(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setPlaylists(await playlistsApi.listPlaylists());
    } catch (err) {
      setPlaylists([]);
      toast(errorMessage(err, 'Could not load playlists'), 'error');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await playlistsApi.createPlaylist(name.trim());
      setName('');
      setCreating(false);
      await load();
    } catch (err) {
      toast(errorMessage(err, 'Could not create playlist'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Your Library</h1>
        <button
          onClick={() => setCreating(true)}
          aria-label="New playlist"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface-raised hover:bg-surface-hover"
        >
          <PlusIcon size={22} />
        </button>
      </div>

      <div className="space-y-1">
        <Link to="/liked" className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-hover">
          <span className="grid h-14 w-14 place-items-center rounded bg-gradient-to-br from-indigo-600 to-fuchsia-500">
            <HeartIcon size={24} filled />
          </span>
          <span>
            <span className="block font-semibold">Liked Songs</span>
            <span className="block text-xs text-muted">{liked.length} songs</span>
          </span>
        </Link>

        {isCreator && (
          <Link to="/upload" className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-hover">
            <span className="grid h-14 w-14 place-items-center rounded bg-zinc-700">
              <UploadIcon size={24} />
            </span>
            <span>
              <span className="block font-semibold">My uploads</span>
              <span className="block text-xs text-muted">Manage the tracks you published</span>
            </span>
          </Link>
        )}

        {playlists === null ? (
          <Spinner />
        ) : (
          playlists.map((p) => (
            <Link key={p._id} to={`/playlists/${p._id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-hover">
              <Cover track={{ coverUrl: p.coverUrls[0] }} size="h-14 w-14" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{p.name}</span>
                <span className="block text-xs text-muted">Playlist · {p.trackCount} tracks</span>
              </span>
            </Link>
          ))
        )}
        {playlists && playlists.length === 0 && (
          <p className="px-2 py-4 text-sm text-muted">No playlists yet. Tap + to create one.</p>
        )}
      </div>

      <div className="mt-10 flex items-center justify-between rounded-lg bg-surface-raised p-3 text-sm">
        <span className="min-w-0 truncate text-muted">
          Signed in as <span className="font-semibold text-white">{user.username}</span> ({user.role})
        </span>
        <button onClick={logout} className="ml-3 flex-none rounded-full border border-white/30 px-4 py-1.5 font-semibold">
          Log out
        </button>
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="New playlist">
        <form onSubmit={create} className="space-y-4">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="Playlist name"
            className="w-full rounded-lg bg-surface px-3 py-3 outline-none ring-1 ring-white/10 focus:ring-brand"
          />
          <button disabled={!name.trim() || busy} className="w-full rounded-full bg-brand py-3 font-bold text-black disabled:opacity-40">
            Create
          </button>
        </form>
      </Modal>
    </div>
  );
}
