
import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

function getDefaultDashboard(role) {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'HR') return '/hr/dashboard';
  return '/dashboard';
}

export default function PrivateRoute({ allowedRoles }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <p>Checking authentication...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role || 'USER')) {
    return <Navigate to={getDefaultDashboard(user?.role)} replace />;
  }

  return <Outlet />;
}

