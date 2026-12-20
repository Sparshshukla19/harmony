import { forwardRef } from 'react';

/**
 * Host element for the YT.Player iframe. It is mounted once for the whole session
 * (inside PlayerProvider) so playback never restarts when you open/close Now Playing.
 *
 * It is NEVER hidden while a YouTube track is current:
 *  - Now Playing open:  large player in the artwork slot (>= 200x200)
 *  - Now Playing closed: 200x200 floating player above the mini-player
 * When no YouTube track is current it is parked off-screen (not display:none, so the
 * iframe can still initialise).
 *
 * The YT API injects its iframe imperatively, so React must not render children here.
 */
const YouTubeFrame = forwardRef(function YouTubeFrame({ active, expanded }, ref) {
  let position;
  if (!active) {
    position = 'pointer-events-none fixed -left-[400px] top-0 h-[200px] w-[200px] opacity-0';
  } else if (expanded) {
    position =
      'fixed left-1/2 top-[calc(env(safe-area-inset-top)+4.25rem)] z-[60] h-[var(--yt-h)] w-[var(--yt-w)] -translate-x-1/2 shadow-2xl';
  } else {
    position =
      'fixed bottom-[calc(env(safe-area-inset-bottom)+8.25rem)] right-2 z-30 h-[200px] w-[200px] ring-1 ring-white/10 shadow-2xl';
  }
  return (
    <div
      ref={ref}
      aria-label="YouTube player"
      className={`${position} overflow-hidden rounded-xl bg-black [&>iframe]:h-full [&>iframe]:w-full`}
    />
  );
});

export default YouTubeFrame;
