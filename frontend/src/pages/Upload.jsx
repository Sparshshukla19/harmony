import { useCallback, useEffect, useRef, useState } from 'react';
import * as tracksApi from '../api/tracks.js';
import { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import TrackList from '../components/tracks/TrackList.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { EditIcon, TrashIcon } from '../components/ui/Icons.jsx';
import { formatTime } from '../utils/formatTime.js';

const MAX_AUDIO_MB = 50;
const MAX_COVER_MB = 5;
const input = 'mt-1 w-full rounded-lg bg-surface px-3 py-3 outline-none ring-1 ring-white/10 focus:ring-brand';
const fileInput =
  'mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:font-semibold file:text-white';

export default function Upload() {
  const toast = useToast();
  const formRef = useRef(null);
  const [mine, setMine] = useState(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [audio, setAudio] = useState(null);
  const [cover, setCover] = useState(null);
  const [progress, setProgress] = useState(null);
  const [editing, setEditing] = useState(null); // track being edited
  const [editForm, setEditForm] = useState({ title: '', artist: '', cover: null });
  const [deleting, setDeleting] = useState(null); // track pending delete confirmation

  const load = useCallback(async () => {
    try {
      setMine(await tracksApi.listMine());
    } catch (err) {
      setMine([]);
      toast(errorMessage(err, 'Could not load your uploads'), 'error');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!audio) return toast('Choose an audio file first', 'error');
    if (audio.size > MAX_AUDIO_MB * 1024 * 1024) return toast(`Audio must be under ${MAX_AUDIO_MB} MB`, 'error');
    if (cover && cover.size > MAX_COVER_MB * 1024 * 1024) return toast(`Cover must be under ${MAX_COVER_MB} MB`, 'error');

    const data = new FormData();
    data.append('title', title.trim());
    data.append('artist', artist.trim());
    data.append('audio', audio);
    if (cover) data.append('cover', cover);

    setProgress(0);
    try {
      const track = await tracksApi.uploadTrack(data, setProgress);
      toast(`Uploaded “${track.title}” (${formatTime(track.durationSec)})`, 'success');
      setTitle('');
      setArtist('');
      setAudio(null);
      setCover(null);
      formRef.current?.reset();
      load();
    } catch (err) {
      toast(errorMessage(err, 'Upload failed'), 'error');
    } finally {
      setProgress(null);
    }
  };

  const openEdit = (track) => {
    setEditing(track);
    setEditForm({ title: track.title, artist: track.artist, cover: null });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append('title', editForm.title.trim());
    data.append('artist', editForm.artist.trim());
    if (editForm.cover) data.append('cover', editForm.cover);
    try {
      await tracksApi.updateTrack(editing._id, data);
      setEditing(null);
      toast('Track updated', 'success');
      load();
    } catch (err) {
      toast(errorMessage(err, 'Could not update track'), 'error');
    }
  };

  const confirmDelete = async () => {
    try {
      await tracksApi.deleteTrack(deleting._id);
      setMine((list) => list.filter((t) => t._id !== deleting._id));
      setDeleting(null);
      toast('Track deleted', 'success');
    } catch (err) {
      toast(errorMessage(err, 'Could not delete track'), 'error');
    }
  };

  const uploading = progress !== null;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Upload</h1>

      <form ref={formRef} onSubmit={submit} className="space-y-4 rounded-xl bg-surface-raised p-4">
        <label className="block text-sm font-medium">
          Title
          <input required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Artist
          <input required maxLength={200} value={artist} onChange={(e) => setArtist(e.target.value)} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Audio file <span className="font-normal text-muted">(MP3, WAV or OGG, up to {MAX_AUDIO_MB} MB)</span>
          <input
            type="file"
            required
            accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
            onChange={(e) => setAudio(e.target.files?.[0] || null)}
            className={fileInput}
          />
        </label>
        <label className="block text-sm font-medium">
          Cover image <span className="font-normal text-muted">(optional)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setCover(e.target.files?.[0] || null)}
            className={fileInput}
          />
        </label>

        {uploading && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-brand transition-[width]" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">{progress < 100 ? `Uploading… ${progress}%` : 'Processing…'}</p>
          </div>
        )}

        <button disabled={uploading} className="w-full rounded-full bg-brand py-3 font-bold text-black disabled:opacity-50">
          {uploading ? 'Uploading…' : 'Upload track'}
        </button>
      </form>

      <h2 className="mb-1 mt-8 text-lg font-bold">My uploads</h2>
      {mine === null ? (
        <Spinner />
      ) : (
        <TrackList
          tracks={mine}
          emptyText="You haven't uploaded anything yet."
          renderActions={(track) => (
            <>
              <button onClick={() => openEdit(track)} aria-label="Edit track" className="flex-none p-2 text-muted hover:text-white">
                <EditIcon size={20} />
              </button>
              <button onClick={() => setDeleting(track)} aria-label="Delete track" className="flex-none p-2 text-muted hover:text-red-400">
                <TrashIcon size={20} />
              </button>
            </>
          )}
        />
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit track">
        <form onSubmit={saveEdit} className="space-y-4">
          <label className="block text-sm font-medium">
            Title
            <input required value={editForm.title} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} className={input} />
          </label>
          <label className="block text-sm font-medium">
            Artist
            <input required value={editForm.artist} onChange={(e) => setEditForm((f) => ({ ...f, artist: e.target.value }))} className={input} />
          </label>
          <label className="block text-sm font-medium">
            Replace cover <span className="font-normal text-muted">(optional)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setEditForm((f) => ({ ...f, cover: e.target.files?.[0] || null }))}
              className={fileInput}
            />
          </label>
          <button className="w-full rounded-full bg-brand py-3 font-bold text-black">Save changes</button>
        </form>
      </Modal>

      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete this track?">
        <p className="mb-4 text-sm text-muted">
          “{deleting?.title}” will be removed for everyone, including from their likes, playlists and history. This can’t be
          undone.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setDeleting(null)} className="flex-1 rounded-full border border-white/30 py-3 font-semibold">
            Cancel
          </button>
          <button onClick={confirmDelete} className="flex-1 rounded-full bg-red-500 py-3 font-bold">
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
