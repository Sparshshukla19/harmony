import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authApi from '../api/auth.js';
import { TOKEN_KEY, UNAUTHORIZED_EVENT } from '../api/client.js';

const AuthContext = createContext(null);

// Stream tokens last 6h on the server; refresh well before that.
const STREAM_TOKEN_REFRESH_MS = 5 * 60 * 60 * 1000;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // Kept in a ref so the player can read it synchronously inside a tap handler.
  // (An await before audio.play() can make mobile browsers reject autoplay.)
  const streamTokenRef = useRef(null);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    streamTokenRef.current = null;
    setUser(null);
  }, []);

  // Restore the session on first load
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return undefined;
    let cancelled = false;
    authApi
      .me()
      .then((u) => !cancelled && setUser(u))
      .catch((err) => {
        if (err.response?.status === 401) clearSession();
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Any 401 from the API logs the user out
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, clearSession);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, clearSession);
  }, [clearSession]);

  // Keep a fresh stream token while signed in
  const userId = user?._id;
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    const refresh = () =>
      authApi
        .streamToken()
        .then((t) => {
          if (!cancelled) streamTokenRef.current = t;
        })
        .catch(() => {});
    refresh();
    const id = setInterval(refresh, STREAM_TOKEN_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [userId]);

  const getStreamToken = useCallback(async () => {
    if (streamTokenRef.current) return streamTokenRef.current;
    const token = await authApi.streamToken();
    streamTokenRef.current = token;
    return token;
  }, []);

  const startSession = useCallback(({ token, user: nextUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
    setLoading(false);
    return nextUser;
  }, []);

  const login = useCallback(async (email, password) => startSession(await authApi.login({ email, password })), [startSession]);
  const signup = useCallback(async (payload) => startSession(await authApi.signup(payload)), [startSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isCreator: user?.role === 'creator',
      login,
      signup,
      logout: clearSession,
      streamTokenRef,
      getStreamToken,
    }),
    [user, loading, login, signup, clearSession, getStreamToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
