import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';

export default function Home() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="route-loading" role="status">Loading Menty...</div>;
  return <Navigate to={user ? getDashboardPath(user) : '/login'} replace />;
}
