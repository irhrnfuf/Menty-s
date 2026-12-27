import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';
import MentyLogo from '../components/common/MentyLogo.jsx';

export default function Home() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="route-loading" role="status" aria-live="polite">
        <MentyLogo size="md" subtitle="Loading workspace" />
      </div>
    );
  }
  return <Navigate to={user ? getDashboardPath(user) : '/login'} replace />;
}
