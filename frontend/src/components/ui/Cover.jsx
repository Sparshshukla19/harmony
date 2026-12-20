import { useEffect, useState } from 'react';
import { coverSrc } from '../../utils/track.js';
import { MusicIcon } from './Icons.jsx';

export default function Cover({ track, size = 'h-12 w-12', rounded = 'rounded', className = '' }) {
  const src = coverSrc(track);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${size} ${rounded} flex-none bg-surface-raised object-cover ${className}`}
      />
    );
  }
  return (
    <div
      className={`${size} ${rounded} grid flex-none place-items-center bg-gradient-to-br from-zinc-700 to-zinc-900 text-muted ${className}`}
    >
      <MusicIcon size={20} />
    </div>
  );
}
