import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Eye,
  EyeOff,
  Hash,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import { TextInput } from '@astryxdesign/core';
import { Link } from 'react-router-dom';
import Button from '../common/Button.jsx';
import MentyLogo from '../common/MentyLogo.jsx';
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
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const hasUnsafeText = (value) => /[<>\u0000-\u001f]/.test(value);
  const cleanName = form.name.trim().replace(/\s+/g, ' ');
  const cleanEmail = form.email.trim().toLowerCase();
  const cleanRollNo = form.rollNo.trim().toUpperCase();
  const cleanDepartment = form.department.trim();
  const cleanCourse = form.course.trim();

  const fieldErrors = {
    name:
      cleanName.length >= 2 && cleanName.length <= 80 && !hasUnsafeText(cleanName)
        ? ''
        : 'Enter your full name (2-80 characters).',
    email:
      cleanEmail.length > 0 && cleanEmail.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ? ''
        : 'Enter a valid university email address.',
    rollNo:
      cleanRollNo.length >= 2 && cleanRollNo.length <= 32 && /^[A-Z0-9][A-Z0-9/-]*$/.test(cleanRollNo)
        ? ''
        : 'Use 2-32 letters, numbers, / or - (e.g. 22BCA041).',
    department:
      cleanDepartment.length >= 2 && cleanDepartment.length <= 100 && !hasUnsafeText(cleanDepartment)
        ? ''
        : 'Enter your department (2-100 characters).',
    course:
      cleanCourse.length >= 2 && cleanCourse.length <= 100 && !hasUnsafeText(cleanCourse)
        ? ''
        : 'Enter your program or course (2-100 characters).'
  };

  function getFieldStatus(field) {
    const err = fieldErrors[field];
    if (!err) return { type: 'success' };
    if (touched[field] || submitted) return { type: 'error' };
    return undefined;
  }

  function markTouched(field) {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }

  const hasMinLength = form.password.length >= 8;
  const hasNumber = /\d/.test(form.password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(form.password);
  const allPasswordRulesMet = hasMinLength && hasNumber && hasSpecial;
  const hasTypedPassword = form.password.length > 0;
  const hasTypedConfirm = form.confirmPassword.length > 0;
  const passwordsMatch = hasTypedConfirm && form.password === form.confirmPassword;

  const passwordStatus = !hasTypedPassword
    ? undefined
    : allPasswordRulesMet
      ? { type: 'success' }
      : { type: 'warning' };

  const confirmStatus = !hasTypedConfirm
    ? undefined
    : passwordsMatch
      ? { type: 'success' }
      : { type: 'error' };

  const passwordChecks = [
    { key: 'length', label: '8+ characters', met: hasMinLength },
    { key: 'number', label: 'Contains a number', met: hasNumber },
    { key: 'special', label: 'Contains a symbol', met: hasSpecial }
  ];

  const metCount = passwordChecks.filter((c) => c.met).length;
  const strengthMeta =
    metCount >= 3
      ? { label: 'Strong', color: 'var(--status-success)', activeSegments: 3 }
      : metCount === 2
        ? { label: 'Fair', color: 'var(--status-warning)', activeSegments: 2 }
        : { label: 'Weak', color: 'var(--status-danger)', activeSegments: hasTypedPassword ? 1 : 0 };

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setSubmitted(true);

    if (Object.values(fieldErrors).some(Boolean)) {
      setMessage('Please fix the highlighted fields before continuing.');
      return;
    }

    if (!allPasswordRulesMet) {
      setMessage('Password must be 8+ characters and include a number and a symbol.');
      return;
    }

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
          <MentyLogo size="lg" />
        </div>

        <div className="auth-header">
          <div className="security-badge" style={{ fontFamily: 'var(--font-mono)' }}>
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
              <TextInput
                id="registrationName"
                name="name"
                label="Full name"
                isRequired
                size="lg"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                maxLength={80}
                startIcon={<UserRound className="lucide" size={16} />}
                status={getFieldStatus('name', form.name)}
                statusVariant="detached"
                value={form.name}
                onChange={(value) => setForm((current) => ({ ...current, name: value }))}
                onBlur={() => markTouched('name')}
              />
            </div>

            <div className="form-group">
              <TextInput
                id="registrationEmail"
                name="email"
                label="Student email"
                isRequired
                size="lg"
                type="email"
                autoComplete="email"
                placeholder="name@university.edu"
                maxLength={254}
                startIcon={<Mail className="lucide" size={16} />}
                status={getFieldStatus('email', form.email)}
                statusVariant="detached"
                value={form.email}
                onChange={(value) => setForm((current) => ({ ...current, email: value }))}
                onBlur={() => markTouched('email')}
              />
            </div>

            <div className="form-group">
              <TextInput
                id="registrationRollNo"
                name="rollNo"
                label="Student ID / Roll number"
                isRequired
                size="lg"
                type="text"
                autoComplete="username"
                placeholder="e.g. 22BCA041"
                maxLength={32}
                startIcon={<Hash className="lucide" size={16} />}
                status={getFieldStatus('rollNo', form.rollNo)}
                statusVariant="detached"
                value={form.rollNo}
                onChange={(value) => setForm((current) => ({ ...current, rollNo: value.toUpperCase() }))}
                onBlur={() => markTouched('rollNo')}
              />
            </div>

            <div className="form-group">
              <TextInput
                id="registrationDepartment"
                name="department"
                label="Department"
                isRequired
                size="lg"
                type="text"
                autoComplete="organization"
                placeholder="Your department"
                maxLength={100}
                startIcon={<Building2 className="lucide" size={16} />}
                status={getFieldStatus('department', form.department)}
                statusVariant="detached"
                value={form.department}
                onChange={(value) => setForm((current) => ({ ...current, department: value }))}
                onBlur={() => markTouched('department')}
              />
            </div>

            <div className="form-group">
              <TextInput
                id="registrationCourse"
                name="course"
                label="Program / course"
                isRequired
                size="lg"
                type="text"
                autoComplete="organization-title"
                placeholder="Program or course"
                maxLength={100}
                startIcon={<BookOpen className="lucide" size={16} />}
                status={getFieldStatus('course', form.course)}
                statusVariant="detached"
                value={form.course}
                onChange={(value) => setForm((current) => ({ ...current, course: value }))}
                onBlur={() => markTouched('course')}
              />
            </div>

            <div className="form-group">
              <div style={{ position: 'relative' }}>
                <TextInput
                  id="registrationPassword"
                  name="password"
                  label="Password"
                  isRequired
                  size="lg"
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  maxLength={128}
                  startIcon={<LockKeyhole className="lucide" size={16} />}
                  status={passwordStatus}
                  value={form.password}
                  onChange={(value) => setForm((current) => ({ ...current, password: value }))}
                />
                <button
                  type="button"
                  className="pwd-toggle-btn pwd-toggle-btn--input-bottom"
                  style={{ right: hasTypedPassword ? '32px' : '10px' }}
                  aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? <EyeOff className="lucide" /> : <Eye className="lucide" />}
                </button>
              </div>
              <div
                className={`pwd-checklist-collapse${hasTypedPassword ? ' is-open' : ''}`}
                aria-hidden={!hasTypedPassword}
              >
                <div className="pwd-checklist-inner">
                  <div
                    id="registrationPasswordHint"
                    aria-live="polite"
                    className="pwd-strength-bars"
                  >
                    {[0, 1, 2].map((idx) => {
                      const isFilled = idx < strengthMeta.activeSegments;
                      return (
                        <span key={idx} className="pwd-strength-track">
                          <span
                            className="pwd-strength-fill"
                            style={{
                              background: strengthMeta.color,
                              transform: isFilled ? 'scaleX(1)' : 'scaleX(0)'
                            }}
                          />
                        </span>
                      );
                    })}
                  </div>
                  <div className="pwd-strength-estimate" style={{ fontFamily: 'var(--font-mono)' }}>
                    Strength (estimate):{' '}
                    <strong style={{ color: strengthMeta.color }}>
                      {strengthMeta.label}
                    </strong>
                  </div>
                  <ul className="pwd-checklist-list">
                    {passwordChecks.map((rule) => (
                      <li
                        key={rule.key}
                        className={`pwd-checklist-item${rule.met ? ' is-met' : ''}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pwd-checklist-dot${rule.met ? ' is-met' : ''}`}
                        >
                          {rule.met && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="form-group">
              <div style={{ position: 'relative' }}>
                <TextInput
                  id="registrationConfirmPassword"
                  name="confirmPassword"
                  label="Confirm password"
                  isRequired
                  size="lg"
                  type={confirmPasswordVisible ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  maxLength={128}
                  startIcon={<LockKeyhole className="lucide" size={16} />}
                  status={confirmStatus}
                  statusVariant="detached"
                  value={form.confirmPassword}
                  onChange={(value) => setForm((current) => ({ ...current, confirmPassword: value }))}
                />
                <button
                  type="button"
                  className="pwd-toggle-btn pwd-toggle-btn--input-bottom"
                  style={{ right: hasTypedConfirm ? '32px' : '10px' }}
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
