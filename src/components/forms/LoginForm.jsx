import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../common/Button.jsx';
import MentyLogo from '../common/MentyLogo.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
import { confirmPasswordReset, getDashboardPath, requestPasswordReset } from '../../services/authService.js';

export default function LoginForm() {
  const navigate = useNavigate();
  const { signIn, signInWithSso } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ssoOpen, setSsoOpen] = useState(false);
  const [ssoLoadingEmail, setSsoLoadingEmail] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetStep, setResetStep] = useState('request'); // 'request' | 'verify'
  const [resetNotice, setResetNotice] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);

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
          <MentyLogo size="lg" />
        </div>

        <div className="auth-header">
          <h1>{ssoOpen ? 'Choose account' : resetMode ? 'Reset password' : 'Sign in to Menty'}</h1>
          <p>
            {ssoOpen
              ? 'Select an institutional account to continue with University SSO.'
              : resetMode
                ? 'Enter your institutional email to receive a 6-digit reset code.'
                : 'Enter your institutional email and password to continue.'}
          </p>
        </div>

        {message && (
          <div className="auth-alert" role="alert" aria-live="assertive">
            <AlertCircle className="lucide" />
            <span>{message}</span>
          </div>
        )}

        {ssoOpen ? (
          <div className="sso-panel">
            <div className="sso-panel-header">
              <span className="sso-panel-title">Select institutional SSO account</span>
              <button
                type="button"
                className="sso-back-btn"
                onClick={() => {
                  setMessage('');
                  setSsoOpen(false);
                }}
              >
                Back to sign in
              </button>
            </div>
            {[
              { email: 'arjun.kumar@university.edu', label: 'Prof. Arjun Kumar · Faculty Mentor' },
              { email: 'dean.jenkins@university.edu', label: 'Dr. Sarah Jenkins · Dean' },
              { email: 'meera.nair@student.university.edu', label: 'Meera Nair · Student' }
            ].map((account) => (
              <button
                key={account.email}
                type="button"
                className="sso-account-btn"
                disabled={Boolean(ssoLoadingEmail)}
                onClick={async () => {
                  setMessage('');
                  setSsoLoadingEmail(account.email);
                  try {
                    const user = await signInWithSso(account.email);
                    navigate(getDashboardPath(user), { replace: true });
                  } catch (err) {
                    setMessage(err.message || 'University SSO sign-in failed.');
                  } finally {
                    setSsoLoadingEmail('');
                  }
                }}
              >
                {ssoLoadingEmail === account.email ? 'Signing in via SSO...' : account.label}
              </button>
            ))}
          </div>
        ) : resetMode ? (
          <div className="reset-panel">
            <div className="sso-panel-header">
              <strong className="sso-panel-title">Reset Password</strong>
              <button
                type="button"
                className="sso-back-btn"
                onClick={() => {
                  setMessage('');
                  setResetNotice('');
                  setResetMode(false);
                }}
              >
                Back to sign in
              </button>
            </div>
            {resetNotice && (
              <small className="reset-panel-notice" style={{ fontFamily: 'var(--font-mono)' }}>{resetNotice}</small>
            )}
            <label htmlFor="resetEmailInput" className="reset-panel-label">Institutional email</label>
            <input
              id="resetEmailInput"
              type="email"
              className="reset-panel-input"
              placeholder="e.g. arjun.kumar@university.edu"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
            />
            {resetStep === 'verify' && (
              <>
                <label htmlFor="resetCodeInput" className="reset-panel-label">6-digit reset code</label>
                <input
                  id="resetCodeInput"
                  type="text"
                  className="reset-panel-input"
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                />
                <label htmlFor="resetNewPwdInput" className="reset-panel-label">New password</label>
                <input
                  id="resetNewPwdInput"
                  type="password"
                  className="reset-panel-input"
                  placeholder="8+ chars, number & symbol"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                />
              </>
            )}
            <div className="reset-panel-actions">
              <button
                type="button"
                className="reset-btn-primary"
                disabled={resetSubmitting}
                onClick={async () => {
                  setMessage('');
                  setResetNotice('');
                  setResetSubmitting(true);
                  try {
                    if (resetStep === 'request') {
                      const res = await requestPasswordReset(resetEmail);
                      setResetNotice(res.demoResetCode ? `${res.message} (Dev code: ${res.demoResetCode})` : res.message);
                      setResetStep('verify');
                    } else {
                      const res = await confirmPasswordReset({
                        email: resetEmail,
                        code: resetCode,
                        newPassword: resetNewPassword
                      });
                      setResetNotice(res.message);
                      setResetCode('');
                      setResetNewPassword('');
                      setResetStep('request');
                      setResetMode(false);
                      setMessage('');
                    }
                  } catch (err) {
                    setMessage(err.message || 'Password reset failed.');
                  } finally {
                    setResetSubmitting(false);
                  }
                }}
              >
                {resetSubmitting ? 'Processing...' : resetStep === 'request' ? 'Send Reset Code' : 'Update Password'}
              </button>
              <button
                type="button"
                className="reset-btn-secondary"
                onClick={() => {
                  setMessage('');
                  setResetMode(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} autoComplete="on" noValidate>
          <div className="form-group">
            <label htmlFor="facultyIdentifier">Institutional email</label>
            <div className="input-wrap">
              <UserRound className="input-icon lucide" />
              <input
                type="text"
                id="facultyIdentifier"
                name="identifier"
                required
                autoComplete="username"
                placeholder="name@university.edu"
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
              <a
                href="#forgot-password"
                className="forgot-link"
                onClick={(e) => {
                  e.preventDefault();
                  setMessage('');
                  setResetNotice('');
                  setResetEmail(identifier);
                  setResetStep('request');
                  setResetMode(true);
                }}
              >
                Forgot password?
              </a>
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
                aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff className="lucide" /> : <Eye className="lucide" />}
              </button>
            </div>
          </div>

          {remainingAttempts !== null && !isLocked && (
            <div className="attempt-notice tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
              <small>Security lockout: <span>{remainingAttempts}</span> attempts remaining</small>
            </div>
          )}

          <Button type="submit" className="auth-submit-btn" disabled={isSubmitting || isLocked}>
            <span className="btn-text">
              {isLocked ? 'Account locked' : isSubmitting ? 'Signing in...' : 'Sign in'}
            </span>
            <ArrowRight className="btn-icon lucide" />
          </Button>

          <div className="auth-divider"><span>or</span></div>

          <Button
            type="button"
            className="sso-btn"
            onClick={() => {
              setMessage('');
              setSsoOpen(true);
            }}
          >
            <Building2 className="lucide" />
            <span>Continue with University SSO</span>
          </Button>

          {!import.meta.env.PROD && (
            <div className="demo-access-box">
              <button type="button" className="demo-fill-btn" onClick={fillDemoCredentials}>
                <span>Fill demo:</span> <strong>arjun.kumar@university.edu</strong>
              </button>
            </div>
          )}
        </form>
        )}
        <div className="auth-footer">
          <span>New to Menty?</span>
          <Link to="/signup">Create a student account</Link>
        </div>
      </div>
    </div>
  );
}
