import { usePlayer } from '../../context/PlayerContext.jsx';
import { NextIcon, PauseIcon, PlayIcon, PrevIcon, RepeatIcon, ShuffleIcon } from '../ui/Icons.jsx';

export default function PlayerControls() {
  const { isPlaying, isBuffering, shuffle, repeat, toggleShuffle, cycleRepeat, togglePlay, next, prev } =
    usePlayer();

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={toggleShuffle}
        aria-label="Shuffle"
        aria-pressed={shuffle}
        className={`p-2 ${shuffle ? 'text-brand' : 'text-muted'}`}
      >
        <ShuffleIcon size={24} />
      </button>

      <button onClick={prev} aria-label="Previous" className="p-2 text-white">
        <PrevIcon size={32} />
      </button>

      <button
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="relative grid h-16 w-16 place-items-center rounded-full bg-white text-black active:scale-95"
      >
        {isBuffering && !isPlaying ? (
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-black/20 border-t-black" />
        ) : isPlaying ? (
          <PauseIcon size={30} />
        ) : (
          <PlayIcon size={30} />
        )}
      </button>

      <button onClick={next} aria-label="Next" className="p-2 text-white">
        <NextIcon size={32} />
      </button>

      <button
        onClick={cycleRepeat}
        aria-label={`Repeat: ${repeat}`}
        className={`p-2 ${repeat !== 'off' ? 'text-brand' : 'text-muted'}`}
      >
        <RepeatIcon size={24} one={repeat === 'one'} />
      </button>
    </div>
  );
}
