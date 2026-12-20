import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// One form used for both /login and /register; "mode" picks which one.
export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';

  // Where to go after signing in: the page that sent us here, or the store.
  const from = (location.state as { from?: string } | null)?.from ?? '/store';

  // Already signed in (or just signed in successfully): leave this page.
  if (user) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(email, password);
      else await register(email, password);
      // On success `user` is now set, so the line above redirects us.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 360 }}>
      <h1>{isLogin ? 'Log in' : 'Create account'}</h1>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>

        <label>
          Password {!isLogin && '(at least 8 characters)'}
          <input
            type="password"
            required
            minLength={isLogin ? undefined : 8}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>

        {error && <p role="alert" style={{ color: 'crimson', margin: 0 }}>{error}</p>}

        <button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : isLogin ? 'Log in' : 'Register'}
        </button>
      </form>

      <p>
        {isLogin ? (
          <>No account yet? <Link to="/register" state={location.state}>Register</Link></>
        ) : (
          <>Already have an account? <Link to="/login" state={location.state}>Log in</Link></>
        )}
      </p>
    </div>
  );
}