import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingScreen } from '../../../components/common/LoadingScreen';
import { useAuth } from '../hooks/useAuth';
import type { AppRole } from '../types';

/**
 * Route guard (UX only - the backend enforces authorization independently).
 * - initializing  -> loading screen (protected content never flashes)
 * - unauthenticated -> /login, remembering the requested path
 * - missing role  -> /unauthorized (deny by default, including users with no supported role)
 * Without `role`, any authenticated user passes.
 */
export function RequireRole({ role }: { role?: AppRole }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'INITIALIZING') return <LoadingScreen label="Checking your session…" />;
  if (status !== 'AUTHENTICATED' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (role && !user.roles.includes(role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}
