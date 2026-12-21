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
    <div className="auth-box">
      <form onSubmit={submit} className="panel form-stack">
        <h1 style={{ margin: 0 }}>{isLogin ? 'Log in' : 'Create account'}</h1>

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Password {!isLogin && '(at least 8 characters)'}</span>
          <input
            type="password"
            required
            minLength={isLogin ? undefined : 8}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p role="alert" className="error">{error}</p>}

        <button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : isLogin ? 'Log in' : 'Register'}
        </button>

        <p style={{ margin: 0 }}>
          {isLogin ? (
            <>No account yet? <Link to="/register" state={location.state}>Register</Link></>
          ) : (
            <>Already have an account? <Link to="/login" state={location.state}>Log in</Link></>
          )}
        </p>
      </form>
    </div>
  );
}