import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav.jsx';
import PlayerBar from '../player/PlayerBar.jsx';
import NowPlaying from '../player/NowPlaying.jsx';
import { usePlayer } from '../../context/PlayerContext.jsx';

export default function AppShell() {
  const { current, expanded } = usePlayer();

  // Leave room under the content for the nav, the mini-player, and (for YouTube tracks)
  // the floating 200px player, so the last list item can always scroll into view.
  let bottomPad = 'pb-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)]';
  if (current) bottomPad = 'pb-[calc(3.5rem+4.5rem+env(safe-area-inset-bottom)+1rem)]';
  if (current?.source === 'youtube' && !expanded) bottomPad = 'pb-[calc(3.5rem+4.5rem+200px+env(safe-area-inset-bottom)+1.5rem)]';

  return (
    <div className="mx-auto min-h-full max-w-2xl">
      <main className={`safe-top px-4 pt-4 ${bottomPad}`}>
        <Outlet />
      </main>
      <PlayerBar />
      <BottomNav />
      <NowPlaying />
    </div>
  );
}
