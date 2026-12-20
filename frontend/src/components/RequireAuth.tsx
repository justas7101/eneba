import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Wrap a page in this to make it signed-in only.
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Wait until the saved token has been checked, otherwise a reload would
  // always bounce a signed-in person to the login page.
  if (loading) return <p>Loading...</p>;

  if (!user) {
    // Remember where they wanted to go, so login can send them back there.
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return <>{children}</>;
}