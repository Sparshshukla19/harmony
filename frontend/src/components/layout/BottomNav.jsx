import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { ClockIcon, HomeIcon, LibraryIcon, SearchIcon, UploadIcon } from '../ui/Icons.jsx';

const ITEMS = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/search', label: 'Search', icon: SearchIcon },
  { to: '/library', label: 'Library', icon: LibraryIcon },
  { to: '/history', label: 'History', icon: ClockIcon },
  { to: '/upload', label: 'Upload', icon: UploadIcon, creatorOnly: true },
];

export default function BottomNav() {
  const { isCreator } = useAuth();
  const items = ITEMS.filter((item) => !item.creatorOnly || isCreator);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-base/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex h-14 max-w-2xl">
        {items.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  isActive ? 'text-white' : 'text-muted'
                }`
              }
            >
              <Icon size={22} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
