import TrackRow from './TrackRow.jsx';
import { trackKey } from '../../utils/track.js';

export default function TrackList({ tracks, emptyText = 'Nothing here yet.', onRemove, subtitleFor, renderActions }) {
  if (!tracks?.length) return <p className="px-2 py-8 text-center text-sm text-muted">{emptyText}</p>;
  return (
    <div className="space-y-0.5">
      {tracks.map((track, i) => (
        <TrackRow
          key={trackKey(track)}
          track={track}
          list={tracks}
          index={i}
          onRemove={onRemove}
          subtitle={subtitleFor?.(track, i)}
          actions={renderActions?.(track)}
        />
      ))}
    </div>
  );
}
