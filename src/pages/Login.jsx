import { Navigate } from 'react-router-dom';
import LoginForm from '../components/forms/LoginForm.jsx';
import { Tilt } from '../components/core/tilt.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';
import '../layouts/auth-split.css';

export default function Login() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Navigate to={getDashboardPath(user)} replace />;

  return (
    <div className="auth-split-stage">
      <div className="auth-split-card">
        <div className="auth-split-pane">
          <LoginForm />
        </div>

        <div className="auth-split-media-wrap" aria-hidden="true">
          <Tilt rotationFactor={8} isRevese style={{ width: '100%', height: '100%' }}>
            <div className="auth-split-media">
              <img
                src="/assets/auth-artwork.webp"
                alt="soulbound by mendezmendez"
                className="auth-split-img"
              />
              <div className="auth-split-scrim" />
              <div className="auth-split-credit">
                <strong>soulbound</strong>
                <span>·</span>
                <span>mendezmendez</span>
              </div>
            </div>
          </Tilt>
        </div>
      </div>
    </div>
  );
}
