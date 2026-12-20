import { Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { FavouritesProvider } from './context/FavouritesContext.jsx';
import { PlayerProvider } from './context/PlayerContext.jsx';
import ProtectedRoute, { GuestOnly } from './components/layout/ProtectedRoute.jsx';
import AppShell from './components/layout/AppShell.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Home from './pages/Home.jsx';
import Search from './pages/Search.jsx';
import Library from './pages/Library.jsx';
import LikedSongs from './pages/LikedSongs.jsx';
import PlaylistDetail from './pages/PlaylistDetail.jsx';
import History from './pages/History.jsx';
import Upload from './pages/Upload.jsx';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <FavouritesProvider>
          <PlayerProvider>
            <Routes>
              <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
              <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />

              <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
                <Route index element={<Home />} />
                <Route path="search" element={<Search />} />
                <Route path="library" element={<Library />} />
                <Route path="liked" element={<LikedSongs />} />
                <Route path="playlists/:id" element={<PlaylistDetail />} />
                <Route path="history" element={<History />} />
                <Route
                  path="upload"
                  element={
                    <ProtectedRoute roles={['creator']}>
                      <Upload />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PlayerProvider>
        </FavouritesProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
