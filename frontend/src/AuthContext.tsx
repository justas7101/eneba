import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, apiGet, apiPost, getToken, setToken } from './api';
import type { AuthResponse, User } from './types';

interface AuthContextValue {
  user: User | null;     // null = signed out
  loading: boolean;      // true while we check a saved token at startup
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Wraps the app (see main.tsx) and shares the login state with every component inside.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Only "loading" if there is a saved token to check.
  const [loading, setLoading] = useState(getToken() !== null);

  // On startup: if a token is saved, ask the backend who it belongs to.
  useEffect(() => {
    if (!getToken()) return;

    apiGet<{ user: User }>('/api/me')
      .then((data) => setUser(data.user))
      .catch((err) => {
        // 401 = token expired or revoked: forget it.
        // Other errors (e.g. backend down) keep the token so a reload can retry.
        if (err instanceof ApiError && err.status === 401) setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Login and register differ only in the URL, so they share this helper.
  async function authenticate(path: string, email: string, password: string) {
    const data = await apiPost<AuthResponse>(path, { email, password });
    setToken(data.token);
    setUser(data.user);
  }

  const login = (email: string, password: string) => authenticate('/api/login', email, password);
  const register = (email: string, password: string) => authenticate('/api/register', email, password);

  async function logout() {
    try {
      await apiPost('/api/logout'); // delete the token on the server
    } catch {
      // even if the server can't be reached, still sign out in this browser
    }
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook that components call to read the login state: const { user } = useAuth();
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}