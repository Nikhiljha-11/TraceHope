import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protects private routes by checking:
 * 1. Whether the user is signed in (otherwise redirects to /login).
 * 2. Whether the user's role is included in `allowedRoles` (otherwise sends to /unauthorized).
 *
 * Note: In Phase 8, every backend API route will also enforce server-side RBAC.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
