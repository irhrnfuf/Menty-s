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
  UserRound
} from 'lucide-react';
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
      ? { label: 'Strong', color: '#6f9e7a', activeSegments: 3 }
      : metCount === 2
        ? { label: 'Fair', color: '#d8ad60', activeSegments: 2 }
        : { label: 'Weak', color: '#d97962', activeSegments: hasTypedPassword ? 1 : 0 };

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
        name: cleanName,
        email: cleanEmail.toLowerCase(),
        rollNo: cleanRollNo.toUpperCase(),
        department: cleanDepartment,
        course: cleanCourse,
        password: form.password
      });
      setRegisteredEmail(cleanEmail.toLowerCase());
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
          <h1>Create your student account</h1>
          <p>Enter your university details to open your student workspace</p>
        </div>

        {message && (
          <div className="auth-alert" role="alert" aria-live="assertive">
            <AlertCircle className="lucide" />
            <span>{message}</span>
          </div>
        )}

        {registeredEmail ? (
          <div className="registration-success" role="status">
            <p>Your account for <strong>{registeredEmail}</strong> is ready.</p>
            <Link to="/login" state={{ prefillEmail: registeredEmail }} className="auth-submit-btn">
              Continue to sign in <ArrowRight className="lucide" />
            </Link>
          </div>
        ) : (
          <form className="registration-form" onSubmit={handleSubmit} autoComplete="on" noValidate>
            <div className="reg-grid">
              <div className="form-group reg-span-2">
                <label htmlFor="registrationName">Full name</label>
                <div className={`input-wrap${(touched.name || submitted) && fieldErrors.name ? ' is-invalid' : ''}`}>
                  <UserRound className="input-icon lucide" size={15} />
                  <input
                    id="registrationName"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Meera Nair"
                    maxLength={80}
                    value={form.name}
                    onChange={updateField}
                    onBlur={() => markTouched('name')}
                  />
                </div>
                {(touched.name || submitted) && fieldErrors.name && (
                  <span className="reg-field-err">{fieldErrors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="registrationEmail">Student email</label>
                <div className={`input-wrap${(touched.email || submitted) && fieldErrors.email ? ' is-invalid' : ''}`}>
                  <Mail className="input-icon lucide" size={15} />
                  <input
                    id="registrationEmail"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@university.edu"
                    maxLength={254}
                    value={form.email}
                    onChange={updateField}
                    onBlur={() => markTouched('email')}
                  />
                </div>
                {(touched.email || submitted) && fieldErrors.email && (
                  <span className="reg-field-err">{fieldErrors.email}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="registrationRollNo">Student ID</label>
                <div className={`input-wrap${(touched.rollNo || submitted) && fieldErrors.rollNo ? ' is-invalid' : ''}`}>
                  <Hash className="input-icon lucide" size={15} />
                  <input
                    id="registrationRollNo"
                    name="rollNo"
                    type="text"
                    autoComplete="username"
                    placeholder="22BCA041"
                    maxLength={32}
                    value={form.rollNo}
                    onChange={(e) => setForm((current) => ({ ...current, rollNo: e.target.value.toUpperCase() }))}
                    onBlur={() => markTouched('rollNo')}
                  />
                </div>
                {(touched.rollNo || submitted) && fieldErrors.rollNo && (
                  <span className="reg-field-err">{fieldErrors.rollNo}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="registrationDepartment">Department</label>
                <div className={`input-wrap${(touched.department || submitted) && fieldErrors.department ? ' is-invalid' : ''}`}>
                  <Building2 className="input-icon lucide" size={15} />
                  <input
                    id="registrationDepartment"
                    name="department"
                    type="text"
                    autoComplete="organization"
                    placeholder="Computer Applications"
                    maxLength={100}
                    value={form.department}
                    onChange={updateField}
                    onBlur={() => markTouched('department')}
                  />
                </div>
                {(touched.department || submitted) && fieldErrors.department && (
                  <span className="reg-field-err">{fieldErrors.department}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="registrationCourse">Program</label>
                <div className={`input-wrap${(touched.course || submitted) && fieldErrors.course ? ' is-invalid' : ''}`}>
                  <BookOpen className="input-icon lucide" size={15} />
                  <input
                    id="registrationCourse"
                    name="course"
                    type="text"
                    autoComplete="organization-title"
                    placeholder="BCA Sem 4"
                    maxLength={100}
                    value={form.course}
                    onChange={updateField}
                    onBlur={() => markTouched('course')}
                  />
                </div>
                {(touched.course || submitted) && fieldErrors.course && (
                  <span className="reg-field-err">{fieldErrors.course}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="registrationPassword">Password</label>
                <div className={`input-wrap${submitted && !allPasswordRulesMet ? ' is-invalid' : ''}`}>
                  <LockKeyhole className="input-icon lucide" size={15} />
                  <input
                    id="registrationPassword"
                    name="password"
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="8+ chars, number & symbol"
                    maxLength={128}
                    value={form.password}
                    onChange={updateField}
                  />
                  <button
                    type="button"
                    className="pwd-toggle-btn"
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={passwordVisible}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setPasswordVisible((visible) => !visible)}
                  >
                    {passwordVisible ? <EyeOff className="lucide" size={15} /> : <Eye className="lucide" size={15} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="registrationConfirmPassword">Confirm password</label>
                <div className={`input-wrap${hasTypedConfirm && !passwordsMatch ? ' is-invalid' : ''}`}>
                  <LockKeyhole className="input-icon lucide" size={15} />
                  <input
                    id="registrationConfirmPassword"
                    name="confirmPassword"
                    type={confirmPasswordVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    maxLength={128}
                    value={form.confirmPassword}
                    onChange={updateField}
                  />
                  <button
                    type="button"
                    className="pwd-toggle-btn"
                    aria-label={confirmPasswordVisible ? 'Hide confirmation password' : 'Show confirmation password'}
                    aria-pressed={confirmPasswordVisible}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                  >
                    {confirmPasswordVisible ? <EyeOff className="lucide" size={15} /> : <Eye className="lucide" size={15} />}
                  </button>
                </div>
                {(hasTypedConfirm || submitted) && !passwordsMatch && (
                  <span className="reg-field-err" role="alert">Passwords do not match.</span>
                )}
              </div>

              <div
                className={`pwd-checklist-collapse reg-span-2${hasTypedPassword ? ' is-open' : ''}`}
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
                  <div className="pwd-strength-estimate">
                    Strength:{' '}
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

            <Button type="submit" className="auth-submit-btn reg-submit-btn" disabled={isSubmitting}>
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
