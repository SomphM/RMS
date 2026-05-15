import { useAuth } from '../context/AuthContext';

// Renders children only if the user holds the required permission.
// Usage: <PermissionGate module="users" action="upload"> ... </PermissionGate>
const PermissionGate = ({ module, action = 'view', children, fallback = null }) => {
  const { user } = useAuth();
  return user?.permissions?.[module]?.[action] ? <>{children}</> : fallback;
};

export default PermissionGate;
