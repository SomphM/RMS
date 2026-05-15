import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Works both as a wrapper (<ProtectedRoute><Page /></ProtectedRoute>)
// and as a layout route element (<Route element={<ProtectedRoute />}>).
const ProtectedRoute = ({ children, module, action = 'view' }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (module && !user?.permissions?.[module]?.[action]) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ?? <Outlet />;
};

export default ProtectedRoute;
