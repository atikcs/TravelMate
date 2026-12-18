import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from './PageLoader';

/**
 * Guards nested routes. While the session is restored it shows PageLoader; an
 * anonymous visitor is sent to /login with `state.next` (path string) and
 * `state.from` (Location) so the login page can return them afterwards.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader label="Checking your session" />;
  }

  if (!isAuthenticated) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from: location, next }} />;
  }

  return <Outlet />;
}
