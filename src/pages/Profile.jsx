import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';

export default function Profile() {
  const { user } = useAuth();
  return <Navigate to={user ? getDashboardPath(user) : '/login'} replace />;
}
