import { useState } from 'react';
import { usePlayer, usePlayerProgress } from '../../context/PlayerContext.jsx';
import { formatTime } from '../../utils/formatTime.js';

export default function ProgressBar() {
  const { current, seek } = usePlayer();
  const { position, duration } = usePlayerProgress();
  const [drag, setDrag] = useState(null);

  const max = duration || current?.durationSec || 0;
  const value = Math.min(drag ?? position, max || 0);
  const pct = max ? (value / max) * 100 : 0;

  const commit = () => {
    if (drag === null) return;
    seek(drag);
    setDrag(null);
  };

  return (
    <div>
      <input
        type="range"
        className="seek"
        min={0}
        max={max || 1}
        step={0.5}
        value={value}
        disabled={!max}
        aria-label="Seek"
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={commit}
        onTouchEnd={commit}
        onKeyUp={commit}
        onBlur={commit}
        style={{ background: `linear-gradient(to right, #fff ${pct}%, #4d4d4d ${pct}%)` }}
      />
      <div className="mt-1.5 flex justify-between text-xs tabular-nums text-muted">
        <span>{formatTime(value)}</span>
        <span>{formatTime(max)}</span>
      </div>
    </div>
  );
}
