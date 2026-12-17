import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { apiRequest } from '../lib/api.js';

const AuthContext = createContext(null);
const SESSION_KEY = 'cmbm.session.v1';

// Kept in sessionStorage so a page refresh doesn't sign the user out; it is
// cleared when the tab closes and on sign-out.
function loadSession() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    return stored?.user && stored.refreshToken ? stored : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* storage unavailable: session lives in memory only */
    }
  }, [session]);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const login = useCallback(async (credentials) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    const { user, ...tokens } = response.data;

    setSession({
      user,
      ...tokens,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
    });
    sessionRef.current = {
      user,
      ...tokens,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
    };
    return user;
  }, []);

  const adminLogin = useCallback(async (credentials) => {
    const response = await apiRequest('/auth/admin/login', {
      method: 'POST',
      body: credentials,
    });
    const { user, ...tokens } = response.data;
    if (user.role !== 'admin') {
      throw new Error('This account does not have administrator access.');
    }

    const nextSession = {
      user,
      ...tokens,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
    };
    sessionRef.current = nextSession;
    setSession(nextSession);
    return user;
  }, []);

  const authRequest = useCallback(
    async (path, options = {}) => {
      const currentSession = sessionRef.current;
      if (!currentSession) {
        throw new Error('Please sign in to continue.');
      }

      try {
        return await apiRequest(path, {
          ...options,
          token: currentSession.accessToken,
        });
      } catch (error) {
        if (error.status !== 401) throw error;
      }

      try {
        const refreshed = await apiRequest('/auth/token/refresh', {
          method: 'POST',
          body: { refreshToken: currentSession.refreshToken },
        });
        const nextSession = {
          ...currentSession,
          ...refreshed.data,
          expiresAt: Date.now() + refreshed.data.expiresIn * 1000,
        };
        sessionRef.current = nextSession;
        setSession(nextSession);
        return await apiRequest(path, {
          ...options,
          token: nextSession.accessToken,
        });
      } catch (error) {
        sessionRef.current = null;
        setSession(null);
        throw error;
      }
    },
    [],
  );

  const adminRequest = useCallback(
    async (path, options = {}) => {
      if (sessionRef.current?.user?.role !== 'admin') {
        throw new Error('An authorized admin session is required.');
      }
      return authRequest(path, options);
    },
    [authRequest],
  );

  const logout = useCallback(async () => {
    if (!session) return;

    try {
      let accessToken = session.accessToken;
      if (Date.now() >= session.expiresAt - 30_000) {
        const response = await apiRequest('/auth/token/refresh', {
          method: 'POST',
          body: { refreshToken: session.refreshToken },
        });
        accessToken = response.data.accessToken;
      }

      await apiRequest('/auth/logout', {
        method: 'POST',
        token: accessToken,
      });
    } finally {
      sessionRef.current = null;
      setSession(null);
    }
  }, [session]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      login,
      adminLogin,
      logout,
      adminRequest,
      authRequest,
    }),
    [session, login, adminLogin, logout, adminRequest, authRequest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
