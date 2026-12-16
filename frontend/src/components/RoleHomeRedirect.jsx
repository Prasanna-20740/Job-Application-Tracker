import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const Home = lazy(() => import('../pages/Home'));

export default function RoleHomeRedirect() {
  const { user } = useAuth();
  const role = user?.role || 'USER';

  if (role === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (role === 'HR') {
    return <Navigate to="/hr/dashboard" replace />;
  }

  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  );
}
