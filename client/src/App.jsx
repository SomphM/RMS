import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider }    from './context/AuthContext';
import { ToastProvider }   from './context/ToastContext';
import ProtectedRoute      from './components/ProtectedRoute';
import AppLayout           from './components/layout/AppLayout';
import LoginPage           from './pages/LoginPage';
import AdminDashboard      from './pages/AdminDashboard';
import UserDashboard       from './pages/UserDashboard';
import MovementPage        from './pages/MovementPage';
import LocationsPage       from './pages/LocationsPage';
import UsersPage           from './pages/UsersPage';
import PermissionsPage     from './pages/PermissionsPage';
import ReportsPage         from './pages/ReportsPage';

const Unauthorized = () => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center">
    <p className="text-red-400 text-sm">403 — Access denied</p>
  </div>
);

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login"        element={<LoginPage />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/admin/dashboard"    element={<AdminDashboard />} />
                <Route path="/dashboard"           element={<UserDashboard />} />
                <Route path="/movement"            element={<MovementPage />} />
                <Route path="/admin/locations"     element={<LocationsPage />} />
                <Route path="/admin/users"         element={<UsersPage />} />
                <Route path="/admin/permissions"   element={<PermissionsPage />} />
                <Route path="/admin/reports"       element={<ReportsPage />} />
              </Route>
            </Route>

            <Route path="/"  element={<Navigate to="/login" replace />} />
            <Route path="*"  element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
