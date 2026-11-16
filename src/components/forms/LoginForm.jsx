import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../common/Button.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
import { getDashboardPath } from '../../services/authService.js';

export default function LoginForm() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setRemainingAttempts(null);

    if (!identifier.trim() || !password) {
      setMessage('Please enter both your institutional ID and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await signIn(identifier, password);
      navigate(getDashboardPath(user), { replace: true });
    } catch (error) {
      setMessage(error.message || 'Invalid credentials. Please verify your details.');
      setRemainingAttempts(error.remainingAttempts ?? null);
      setIsLocked(Boolean(error.isLocked));
    } finally {
      setIsSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setIdentifier('arjun.kumar@university.edu');
    setPassword('FacultyPass#2026');
    setMessage('');
    setRemainingAttempts(null);
    setIsLocked(false);
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card" role="main">
        <div className="auth-brand">
          <span className="brand-mark">m</span>
          <h2>Menty&apos;s</h2>
        </div>

        <div className="auth-header">
          <div className="security-badge">
            <ShieldCheck className="lucide" />
            <span>TLS 1.3 End-to-End Encrypted</span>
          </div>
          <h1>Mentor Workspace Portal</h1>
          <p>Enter your institutional credentials to access your mentee dashboard.</p>
        </div>

        {message && (
          <div className="auth-alert" role="alert" aria-live="assertive">
            <AlertCircle className="lucide" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="on" noValidate>
          <div className="form-group">
            <label htmlFor="facultyIdentifier">Institutional ID / Email</label>
            <div className="input-wrap">
              <UserRound className="input-icon lucide" />
              <input
                type="text"
                id="facultyIdentifier"
                name="identifier"
                required
                autoComplete="username"
                placeholder="e.g. arjun.kumar@university.edu"
                maxLength={100}
                spellCheck="false"
                value={identifier}
                disabled={isLocked}
                onChange={(event) => setIdentifier(event.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="facultyPassword">Password</label>
              <a href="#" className="forgot-link" tabIndex="-1">Forgot Password?</a>
            </div>
            <div className="input-wrap">
              <LockKeyhole className="input-icon lucide" />
              <input
                type={passwordVisible ? 'text' : 'password'}
                id="facultyPassword"
                name="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                maxLength={128}
                value={password}
                disabled={isLocked}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="pwd-toggle-btn"
                aria-label="Toggle password visibility"
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff className="lucide" /> : <Eye className="lucide" />}
              </button>
            </div>
          </div>

          {remainingAttempts !== null && !isLocked && (
            <div className="attempt-notice">
              <small>Security Lockout: <span>{remainingAttempts}</span> attempts remaining</small>
            </div>
          )}

          <Button type="submit" className="auth-submit-btn" disabled={isSubmitting || isLocked}>
            <span className="btn-text">
              {isLocked ? 'Account Locked' : isSubmitting ? 'Authenticating...' : 'Authenticate & Enter'}
            </span>
            <ArrowRight className="btn-icon lucide" />
          </Button>

          <div className="auth-divider"><span>or connect via</span></div>

          <Button type="button" className="sso-btn">
            <Building2 className="lucide" />
            <span>University Portal Single Sign-On (SSO)</span>
          </Button>

          <div className="demo-access-box">
            <small>DEVELOPMENT / DEMO PROFILE:</small>
            <Button type="button" className="demo-fill-btn" onClick={fillDemoCredentials}>
              Fill Demo: <strong>arjun.kumar@university.edu</strong>
            </Button>
          </div>
        </form>
        <div className="auth-footer">
          <span>New to Menty&apos;s?</span>
          <Link to="/signup">Create a student account</Link>
        </div>
      </div>
    </div>
  );
}
