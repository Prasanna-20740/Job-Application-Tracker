
import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

function getDefaultDashboard(role) {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'HR') return '/hr/dashboard';
  return '/dashboard';
}

export default function PrivateRoute({ allowedRoles }) {
  const {
    isAuthenticated,
    isLoading,
    user,
  } = useAuth();

  if (isLoading) {
    return <p>Checking authentication...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const userRole = user?.role || 'USER';
  const hasAllowedRole =
    !allowedRoles || allowedRoles.includes(userRole);

  if (!hasAllowedRole) {
    return <Navigate to={getDefaultDashboard(userRole)} replace />;
  }

  return <Outlet />;
}
