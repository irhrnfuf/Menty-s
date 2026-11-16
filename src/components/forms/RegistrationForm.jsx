import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  Hash,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../common/Button.jsx';
import { registerStudent } from '../../services/authService.js';

export default function RegistrationForm() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    rollNo: '',
    department: '',
    course: '',
    password: '',
    confirmPassword: ''
  });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    if (form.password !== form.confirmPassword) {
      setMessage('The passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerStudent({
        name: form.name,
        email: form.email,
        rollNo: form.rollNo,
        department: form.department,
        course: form.course,
        password: form.password
      });
      setRegisteredEmail(form.email.trim());
    } catch (error) {
      setMessage(error.message || 'Unable to create your account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card auth-card--register" role="main">
        <div className="auth-brand">
          <span className="brand-mark">m</span>
          <h2>Menty&apos;s</h2>
        </div>

        <div className="auth-header">
          <div className="security-badge">
            <ShieldCheck className="lucide" />
            <span>Student account registration</span>
          </div>
          <h1>Create your student account</h1>
          <p>Register with your student details to access the Menty student dashboard.</p>
        </div>

        {message && (
          <div className="auth-alert" role="alert" aria-live="assertive">
            <AlertCircle className="lucide" />
            <span>{message}</span>
          </div>
        )}

        {registeredEmail ? (
          <div className="registration-success" role="status">
            <p>Your account for <strong>{registeredEmail}</strong> has been created.</p>
            <Link to="/login" className="auth-submit-btn">
              Continue to sign in <ArrowRight className="lucide" />
            </Link>
          </div>
        ) : (
          <form className="registration-form" onSubmit={handleSubmit} autoComplete="on" noValidate>
            <div className="form-group">
              <label className="sr-only" htmlFor="registrationName">Full name</label>
              <div className="input-wrap">
                <UserRound className="input-icon lucide" />
                <input
                  id="registrationName"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  maxLength={80}
                  required
                  value={form.name}
                  onChange={updateField}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="sr-only" htmlFor="registrationEmail">Student email</label>
              <div className="input-wrap">
                <Mail className="input-icon lucide" />
                <input
                  id="registrationEmail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@university.edu"
                  maxLength={254}
                  required
                  value={form.email}
                  onChange={updateField}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="sr-only" htmlFor="registrationRollNo">Student ID / Roll number</label>
              <div className="input-wrap">
                <Hash className="input-icon lucide" />
                <input
                  id="registrationRollNo"
                  name="rollNo"
                  type="text"
                  autoComplete="username"
                  placeholder="Student ID or roll number"
                  maxLength={32}
                  required
                  value={form.rollNo}
                  onChange={updateField}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="sr-only" htmlFor="registrationDepartment">Department</label>
              <div className="input-wrap">
                <Building2 className="input-icon lucide" />
                <input
                  id="registrationDepartment"
                  name="department"
                  type="text"
                  autoComplete="organization"
                  placeholder="Your department"
                  maxLength={100}
                  required
                  value={form.department}
                  onChange={updateField}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="sr-only" htmlFor="registrationCourse">Program / course</label>
              <div className="input-wrap">
                <BookOpen className="input-icon lucide" />
                <input
                  id="registrationCourse"
                  name="course"
                  type="text"
                  autoComplete="organization-title"
                  placeholder="Program or course"
                  maxLength={100}
                  required
                  value={form.course}
                  onChange={updateField}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="sr-only" htmlFor="registrationPassword">Password</label>
              <div className="input-wrap">
                <LockKeyhole className="input-icon lucide" />
                <input
                  id="registrationPassword"
                  name="password"
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  minLength={8}
                  maxLength={128}
                  aria-describedby="registrationPasswordHint"
                  required
                  value={form.password}
                  onChange={updateField}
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
              <small id="registrationPasswordHint" className="registration-password-hint">
                Use at least 8 characters, including a number and a special character.
              </small>
            </div>

            <div className="form-group">
              <label className="sr-only" htmlFor="registrationConfirmPassword">Confirm password</label>
              <div className="input-wrap">
                <LockKeyhole className="input-icon lucide" />
                <input
                  id="registrationConfirmPassword"
                  name="confirmPassword"
                  type={confirmPasswordVisible ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  minLength={8}
                  maxLength={128}
                  required
                  value={form.confirmPassword}
                  onChange={updateField}
                />
                <button
                  type="button"
                  className="pwd-toggle-btn"
                  aria-label={confirmPasswordVisible ? 'Hide confirmation password' : 'Show confirmation password'}
                  onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                >
                  {confirmPasswordVisible ? <EyeOff className="lucide" /> : <Eye className="lucide" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              <span className="btn-text">{isSubmitting ? 'Creating account...' : 'Create account'}</span>
              <ArrowRight className="btn-icon lucide" />
            </Button>
          </form>
        )}

        {!registeredEmail && (
          <div className="auth-footer">
            <span>Already have an account?</span>
            <Link to="/login">Sign in</Link>
          </div>
        )}
      </div>
    </div>
  );
}
