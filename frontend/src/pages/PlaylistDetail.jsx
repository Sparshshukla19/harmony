import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as playlistsApi from '../api/playlists.js';
import { errorMessage } from '../api/client.js';
import { usePlayer } from '../context/PlayerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import TrackList from '../components/tracks/TrackList.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { EditIcon, PlayIcon, ShuffleIcon, TrashIcon } from '../components/ui/Icons.jsx';

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const player = usePlayer();
  const toast = useToast();
  const [playlist, setPlaylist] = useState(null);
  const [missing, setMissing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [name, setName] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await playlistsApi.getPlaylist(id);
      setPlaylist(data);
      setName(data.name);
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 400) setMissing(true);
      else toast(errorMessage(err, 'Could not load playlist'), 'error');
    }
  }, [id, toast]);

  useEffect(() => {
    setPlaylist(null);
    setMissing(false);
    load();
  }, [load]);

  const rename = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const updated = await playlistsApi.updatePlaylist(id, { name: name.trim() });
      setPlaylist(updated);
      setRenaming(false);
    } catch (err) {
      toast(errorMessage(err, 'Could not rename playlist'), 'error');
    }
  };

  const remove = async () => {
    try {
      await playlistsApi.deletePlaylist(id);
      toast('Playlist deleted', 'success');
      navigate('/library', { replace: true });
    } catch (err) {
      toast(errorMessage(err, 'Could not delete playlist'), 'error');
    }
  };

  const removeTrack = async (track) => {
    try {
      await playlistsApi.removeFromPlaylist(id, track._id);
      setPlaylist((p) => ({ ...p, tracks: p.tracks.filter((t) => t._id !== track._id) }));
    } catch (err) {
      toast(errorMessage(err, 'Could not remove track'), 'error');
    }
  };

  if (missing) return <p className="py-16 text-center text-muted">This playlist doesn’t exist.</p>;
  if (!playlist) return <Spinner />;

  const { tracks } = playlist;

  return (
    <div>
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">Playlist</p>
        <h1 className="break-words text-3xl font-extrabold">{playlist.name}</h1>
        <p className="text-sm text-muted">{tracks.length} tracks</p>
      </div>

      <div className="mb-4 flex items-center gap-3">
        {tracks.length > 0 && (
          <>
            <button
              onClick={() => player.playQueue(tracks, 0, { shuffle: false })}
              aria-label="Play playlist"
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
          </>
        )}
        <div className="flex-1" />
        <button onClick={() => setRenaming(true)} aria-label="Rename playlist" className="p-2 text-muted hover:text-white">
          <EditIcon size={22} />
        </button>
        <button onClick={() => setConfirmDelete(true)} aria-label="Delete playlist" className="p-2 text-muted hover:text-red-400">
          <TrashIcon size={22} />
        </button>
      </div>

      <TrackList tracks={tracks} onRemove={removeTrack} emptyText="Empty for now. Use the add-to-playlist button on any song." />

      <Modal open={renaming} onClose={() => setRenaming(false)} title="Rename playlist">
        <form onSubmit={rename} className="space-y-4">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            className="w-full rounded-lg bg-surface px-3 py-3 outline-none ring-1 ring-white/10 focus:ring-brand"
          />
          <button disabled={!name.trim()} className="w-full rounded-full bg-brand py-3 font-bold text-black disabled:opacity-40">
            Save
          </button>
        </form>
      </Modal>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete playlist?">
        <p className="mb-4 text-sm text-muted">“{playlist.name}” will be removed. The songs themselves stay in your library.</p>
        <div className="flex gap-3">
          <button onClick={() => setConfirmDelete(false)} className="flex-1 rounded-full border border-white/30 py-3 font-semibold">
            Cancel
          </button>
          <button onClick={remove} className="flex-1 rounded-full bg-red-500 py-3 font-bold">
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
