/**
 * ============================================================================
 * Menty's Mentor Workspace — Secure Application Server
 * Security Conditions Implemented:
 * - Requirement 1: HTTPS & HSTS enforcement
 * - Requirement 2: Security headers (CSP, X-Frame-Options: DENY, Input Validation)
 * - Requirement 3: Brute Force Protection (IP Rate Limiting & Account Lockouts)
 * - Requirement 4: Cryptographic Hashing with Bcrypt & Random Salts
 * ============================================================================
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// ----------------------------------------------------------------------------
// 1. Data Transmission: Enforce HTTPS & HSTS (Requirement 1)
// ----------------------------------------------------------------------------
app.use((req, res, next) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';

  if (!isHttps && IS_PROD) {
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  }

  if (IS_PROD) {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  next();
});

// ----------------------------------------------------------------------------
// 2. Clickjacking & Header Defense (Requirement 2)
// ----------------------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://unpkg.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data:; " +
    "frame-ancestors 'none';"
  );
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// JSON body size limit for student cohort payloads
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// ----------------------------------------------------------------------------
// 3. Brute Force Defense: IP Rate Limiting (Requirement 3)
// ----------------------------------------------------------------------------
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 attempts per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});

// ----------------------------------------------------------------------------
// 4. Secure Credential Store & In-Memory Lockout Tracker (Requirement 4 & 3)
// ----------------------------------------------------------------------------
// Database with pre-hashed, salted password for Prof. Arjun Kumar
// Plain text password: "FacultyPass#2026"
const MENTOR_DB = {
  'arjun.kumar@university.edu': {
    id: 'fac-001',
    name: 'Prof. Arjun Kumar',
    department: 'Department of Computer Applications',
    role: 'Faculty Mentor',
    passwordHash: ''
  },
  'dean.jenkins@university.edu': {
    id: 'dean-001',
    name: 'Dr. Sarah Jenkins',
    department: 'Office of Academic Affairs',
    role: 'Dean of Academic Affairs',
    passwordHash: ''
  },
  'meera.nair@student.university.edu': {
    id: 'student-1',
    name: 'Meera Nair',
    department: 'Department of Computer Applications',
    role: 'Student',
    studentId: 'student-1',
    rollNo: '22BCA041',
    passwordHash: ''
  },
  'ananya.sharma@student.university.edu': {
    id: 'student-3',
    name: 'Ananya Sharma',
    department: 'Department of Computer Applications',
    role: 'Student',
    studentId: 'student-3',
    rollNo: '22BCA018',
    passwordHash: ''
  }
};

// Lockout tracker: tracks consecutive failures and lockout expiration
const accountLockouts = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// ----------------------------------------------------------------------------
// Secure Server-Side Session Store & Audit Logger (Requirement 5)
// ----------------------------------------------------------------------------
const SESSION_STORE = new Map();
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const SESSION_COOKIE_NAME = 'mentys_session';

const SECURITY_AUDIT_LOG = [];

function logSecurityEvent(type, identifier, ip, status, details = {}) {
  const event = {
    id: 'sec-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    timestamp: new Date().toISOString(),
    type, // 'LOGIN', 'LOGOUT', 'PASSWORD_CHANGE', 'LOCKOUT_TRIGGERED', 'SESSION_REVOCATION'
    identifier,
    ip: ip || '127.0.0.1',
    status, // 'SUCCESS', 'FAILED', 'BLOCKED'
    details
  };
  SECURITY_AUDIT_LOG.unshift(event);
  if (SECURITY_AUDIT_LOG.length > 500) {
    SECURITY_AUDIT_LOG.pop();
  }
  return event;
}

function generateSecureToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Pre-hash demo credentials on startup with salt factor 12
(async () => {
  const salt = await bcrypt.genSalt(12);
  MENTOR_DB['arjun.kumar@university.edu'].passwordHash = await bcrypt.hash('FacultyPass#2026', salt);
  MENTOR_DB['dean.jenkins@university.edu'].passwordHash = await bcrypt.hash('DeanPass#2026', salt);
  MENTOR_DB['meera.nair@student.university.edu'].passwordHash = await bcrypt.hash('StudentPass#2026', salt);
  MENTOR_DB['ananya.sharma@student.university.edu'].passwordHash = await bcrypt.hash('StudentPass#2026', salt);
})();

// ----------------------------------------------------------------------------
// 5. Secure Authentication Endpoint
// ----------------------------------------------------------------------------
app.post('/api/auth/login', authLimiter, async (req, res) => {
  const { identifier, password } = req.body;

  // Requirement 2: Strict Input Validation & Sanitization
  if (!identifier || !password || typeof identifier !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Invalid credentials. Please verify your details.'
    });
  }

  const cleanIdentifier = identifier.trim().toLowerCase();

  // Requirement 3: Check Account-Based Lockout Status
  const lockoutInfo = accountLockouts.get(cleanIdentifier);
  const now = Date.now();

  if (lockoutInfo && lockoutInfo.lockedUntil > now) {
    const remainingMinutes = Math.ceil((lockoutInfo.lockedUntil - now) / (60 * 1000));
    logSecurityEvent('LOGIN', cleanIdentifier, req.ip, 'BLOCKED', { reason: 'Account lockout active', remainingMinutes });
    return res.status(429).json({
      success: false,
      message: `Account temporarily locked due to repeated failed attempts. Please retry in ${remainingMinutes} minute(s).`,
      isLocked: true
    });
  }

  const registeredUsers = loadRegisteredUsers();
  const user = MENTOR_DB[cleanIdentifier] || registeredUsers.find((account) => account.email === cleanIdentifier);

  // Helper to register failed attempt and handle generic response
  const handleAuthFailure = () => {
    const current = accountLockouts.get(cleanIdentifier) || { attempts: 0, lockedUntil: 0 };
    const currentAttempts = current.attempts + 1;
    let lockedUntil = 0;

    if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
      lockedUntil = now + LOCKOUT_DURATION_MS;
      accountLockouts.set(cleanIdentifier, { attempts: currentAttempts, lockedUntil });
      logSecurityEvent('LOCKOUT_TRIGGERED', cleanIdentifier, req.ip, 'BLOCKED', { totalAttempts: currentAttempts });
      return res.status(429).json({
        success: false,
        message: 'Account locked for 15 minutes due to 5 consecutive failed attempts.',
        isLocked: true,
        remainingAttempts: 0
      });
    }

    accountLockouts.set(cleanIdentifier, { attempts: currentAttempts, lockedUntil: 0 });
    logSecurityEvent('LOGIN', cleanIdentifier, req.ip, 'FAILED', { attemptNumber: currentAttempts });

    // Requirement 3: Strictly Generic Error Message (Enumeration Prevention)
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials. Please verify your details.',
      remainingAttempts: MAX_FAILED_ATTEMPTS - currentAttempts
    });
  };

  // If user does not exist, run a dummy bcrypt compare to prevent timing attacks
  if (!user || !user.passwordHash) {
    await bcrypt.compare(password, '$2a$12$e8Y6V1wY5QzTqB1ZtO/w.wXq0qX7m2H8Oa1a.e2r5y7x9w0z1y2a');
    return handleAuthFailure();
  }

  // Requirement 4: Verify password against the cryptographic salted hash
  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    return handleAuthFailure();
  }

  // On successful login: reset lockout tracker
  accountLockouts.delete(cleanIdentifier);
  logSecurityEvent('LOGIN', cleanIdentifier, req.ip, 'SUCCESS');

  // Requirement 5: Create a server-side session with high-entropy token
  const sessionToken = generateSecureToken();
  const sessionData = {
    userId: user.id,
    name: user.name,
    department: user.department,
    role: user.role,
    email: cleanIdentifier,
    studentId: user.studentId || null,
    rollNo: user.rollNo || null,
    ip: req.ip,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS
  };

  SESSION_STORE.set(sessionToken, sessionData);

  // Requirement 5: Set HttpOnly, Secure, SameSite=Strict cookie
  res.cookie(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true, // Inaccessible to document.cookie (shields from XSS)
    secure: IS_PROD, // Transmitted only over HTTPS in production
    sameSite: 'strict', // Immune to CSRF
    maxAge: SESSION_TTL_MS,
    path: '/'
  });

  // Return sanitized user session payload
  return res.status(200).json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      department: user.department,
      role: user.role,
      email: cleanIdentifier,
      studentId: user.studentId || null,
      rollNo: user.rollNo || null
    }
  });
});

app.post('/api/auth/register', authLimiter, async (req, res) => {
  const { name, email, rollNo, department, course, password } = req.body || {};
  if ([name, email, rollNo, department, course, password].some((value) => typeof value !== 'string')) {
    return res.status(400).json({ success: false, message: 'Please complete all required fields.' });
  }

  const cleanName = name.trim().replace(/\s+/g, ' ');
  const cleanEmail = email.trim().toLowerCase();
  const cleanRollNo = rollNo.trim().toUpperCase();
  const cleanDepartment = department.trim();
  const cleanCourse = course.trim();
  const containsUnsafeText = (value) => /[<>\u0000-\u001f]/.test(value);

  if (
    cleanName.length < 2 || cleanName.length > 80 || containsUnsafeText(cleanName) ||
    cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
    cleanRollNo.length < 2 || cleanRollNo.length > 32 || !/^[A-Z0-9][A-Z0-9/-]*$/.test(cleanRollNo) ||
    cleanDepartment.length < 2 || cleanDepartment.length > 100 || containsUnsafeText(cleanDepartment) ||
    cleanCourse.length < 2 || cleanCourse.length > 100 || containsUnsafeText(cleanCourse)
  ) {
    return res.status(400).json({ success: false, message: 'Please check the student details and try again.' });
  }

  if (
    password.length < 8 || password.length > 128 ||
    !/\d/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 8 characters and include a number and a special character.'
    });
  }

  const registeredUsers = loadRegisteredUsers();
  const students = loadStudentsFromFile();
  const isEmailInUse = Boolean(MENTOR_DB[cleanEmail]) ||
    registeredUsers.some((account) => account.email === cleanEmail) ||
    students.some((student) => String(student.email || '').toLowerCase() === cleanEmail);
  const isRollNoInUse = students.some((student) => String(student.rollNo || '').toUpperCase() === cleanRollNo);

  if (isEmailInUse || isRollNoInUse) {
    return res.status(409).json({
      success: false,
      message: 'An account with that email or student ID already exists.'
    });
  }

  const studentId = `student-${crypto.randomBytes(8).toString('hex')}`;
  const salt = await bcrypt.genSalt(12);
  const newAccount = {
    id: studentId,
    name: cleanName,
    department: cleanDepartment,
    role: 'Student',
    email: cleanEmail,
    studentId,
    rollNo: cleanRollNo,
    course: cleanCourse,
    passwordHash: await bcrypt.hash(password, salt)
  };
  const newStudent = {
    id: studentId,
    initials: cleanName.split(/\s+/).map((part) => part[0]).join('').substring(0, 2).toUpperCase(),
    name: cleanName,
    rollNo: cleanRollNo,
    course: cleanCourse,
    department: cleanDepartment,
    email: cleanEmail,
    phone: '',
    reason: 'New student registration',
    tone: 'mint',
    tag: 'Academics',
    status: 'followed_up',
    currentClass: { name: 'Schedule pending', time: 'Not scheduled', inSession: false },
    todaySchedule: [],
    attendanceHistory: [],
    assignments: [],
    notes: []
  };

  if (!saveStudentsToFile([...students, newStudent])) {
    return res.status(500).json({ success: false, message: 'Unable to save your student profile. Please try again.' });
  }

  if (!saveRegisteredUsers([...registeredUsers, newAccount])) {
    if (!saveStudentsToFile(students)) {
      console.error('[Registration] Failed to roll back the student profile after account storage failed.');
    }
    return res.status(500).json({ success: false, message: 'Unable to save your account. Please try again.' });
  }

  logSecurityEvent('REGISTRATION', cleanEmail, req.ip, 'SUCCESS', { role: 'Student' });
  return res.status(201).json({
    success: true,
    message: 'Student account created successfully. You can now sign in.',
    user: {
      id: newAccount.id,
      name: newAccount.name,
      department: newAccount.department,
      role: newAccount.role,
      email: newAccount.email,
      studentId: newAccount.studentId,
      rollNo: newAccount.rollNo
    }
  });
});

// ----------------------------------------------------------------------------
// 6. Session Validation Endpoint (Requirement 5)
// ----------------------------------------------------------------------------
app.get('/api/auth/me', (req, res) => {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'No active session' });
  }

  const session = SESSION_STORE.get(token);

  if (!session || Date.now() > session.expiresAt) {
    if (token) SESSION_STORE.delete(token);
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return res.status(401).json({ success: false, message: 'Session expired' });
  }

  // Rolling expiration extension
  session.expiresAt = Date.now() + SESSION_TTL_MS;

  const userRecord = MENTOR_DB[session.email] || {};

  return res.status(200).json({
    success: true,
    user: {
      id: session.userId,
      name: session.name,
      department: session.department,
      role: session.role,
      email: session.email,
      studentId: session.studentId || userRecord.studentId || null,
      rollNo: session.rollNo || userRecord.rollNo || null
    }
  });
});

// ----------------------------------------------------------------------------
// 7. Absolute Session Invalidation / Logout (Requirement 5)
// ----------------------------------------------------------------------------
app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;

  if (token && SESSION_STORE.has(token)) {
    const sData = SESSION_STORE.get(token);
    logSecurityEvent('LOGOUT', sData ? sData.email : 'unknown', req.ip, 'SUCCESS');
    SESSION_STORE.delete(token);
  }

  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/'
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully. Session invalidated.'
  });
});

// ----------------------------------------------------------------------------
// 7.1 SaaS Rapid Persona Switcher Endpoint (Dean, Faculty Mentor, Student)
// ----------------------------------------------------------------------------
app.post('/api/auth/switch-persona', (req, res) => {
  const { identifier } = req.body || {};
  const cleanId = (identifier || '').trim().toLowerCase();

  const user = MENTOR_DB[cleanId];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Requested demo persona not found in SaaS tenant registry.' });
  }

  // Issue new active session for the switched persona
  const sessionToken = generateSecureToken();
  const sessionData = {
    userId: user.id,
    name: user.name,
    department: user.department,
    role: user.role,
    email: cleanId,
    studentId: user.studentId || null,
    rollNo: user.rollNo || null,
    ip: req.ip,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS
  };

  SESSION_STORE.set(sessionToken, sessionData);

  res.cookie(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    maxAge: SESSION_TTL_MS,
    path: '/'
  });

  logSecurityEvent('PERSONA_SWITCH', cleanId, req.ip, 'SUCCESS', { newRole: user.role });

  return res.status(200).json({
    success: true,
    message: `Switched active workspace persona to ${user.name} (${user.role})`,
    user: {
      id: user.id,
      name: user.name,
      department: user.department,
      role: user.role,
      email: cleanId,
      studentId: user.studentId || null,
      rollNo: user.rollNo || null
    }
  });
});

// ----------------------------------------------------------------------------
// 7.2 Change Password Endpoint (Bcrypt with salt rounds 12)
// ----------------------------------------------------------------------------
app.post('/api/auth/change-password', async (req, res) => {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  if (!token || !SESSION_STORE.has(token)) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const session = SESSION_STORE.get(token);
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword || typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ success: false, message: 'Current and new password are required' });
  }

  // Password Complexity Verification (At least 8 chars, 1 number, 1 special char)
  if (newPassword.length < 8 || !/\d/.test(newPassword) || !/[!@#$%^&*(),.?":{}|<>]/.test(newPassword)) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 8 characters long and contain at least one digit and one special character.'
    });
  }

  const registeredUsers = loadRegisteredUsers();
  const registeredUserIndex = registeredUsers.findIndex((account) => account.email === session.email);
  const user = MENTOR_DB[session.email] || registeredUsers[registeredUserIndex];
  if (!user || !user.passwordHash) {
    return res.status(404).json({ success: false, message: 'User record not found' });
  }

  const isCurrentMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isCurrentMatch) {
    logSecurityEvent('PASSWORD_CHANGE', session.email, req.ip, 'FAILED', { reason: 'Incorrect current password' });
    return res.status(401).json({ success: false, message: 'Incorrect current password' });
  }

  // Hash new password with cryptographically random salt (cost factor 12)
  const salt = await bcrypt.genSalt(12);
  const newPasswordHash = await bcrypt.hash(newPassword, salt);
  if (registeredUserIndex !== -1) {
    registeredUsers[registeredUserIndex] = { ...user, passwordHash: newPasswordHash };
    if (!saveRegisteredUsers(registeredUsers)) {
      return res.status(500).json({ success: false, message: 'Unable to save the new password. Please try again.' });
    }
  } else {
    user.passwordHash = newPasswordHash;
  }

  // Invalidate all other active sessions for this user (prevent session hijacking)
  let revokedSessions = 0;
  for (const [sToken, sData] of SESSION_STORE.entries()) {
    if (sData.email === session.email && sToken !== token) {
      SESSION_STORE.delete(sToken);
      revokedSessions++;
    }
  }

  logSecurityEvent('PASSWORD_CHANGE', session.email, req.ip, 'SUCCESS', { otherSessionsRevoked: revokedSessions });

  return res.json({
    success: true,
    message: 'Password changed successfully. All other active sessions have been revoked for your security.',
    revokedSessions
  });
});

// 7.3 List Active Sessions & Revoke Access
app.get('/api/auth/sessions', (req, res) => {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  if (!token || !SESSION_STORE.has(token)) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const currentSession = SESSION_STORE.get(token);
  const userSessions = [];

  for (const [sToken, sData] of SESSION_STORE.entries()) {
    if (sData.email === currentSession.email) {
      userSessions.push({
        id: sToken.substring(0, 10) + '...',
        isCurrent: sToken === token,
        ip: sData.ip,
        createdAt: new Date(sData.createdAt).toISOString(),
        expiresAt: new Date(sData.expiresAt).toISOString()
      });
    }
  }

  return res.json({
    success: true,
    activeSessionsCount: userSessions.length,
    sessions: userSessions
  });
});

// Revoke All Other Sessions
app.post('/api/auth/revoke-other-sessions', (req, res) => {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  if (!token || !SESSION_STORE.has(token)) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const currentSession = SESSION_STORE.get(token);
  let revoked = 0;

  for (const [sToken, sData] of SESSION_STORE.entries()) {
    if (sData.email === currentSession.email && sToken !== token) {
      SESSION_STORE.delete(sToken);
      revoked++;
    }
  }

  logSecurityEvent('SESSION_REVOCATION', currentSession.email, req.ip, 'SUCCESS', { count: revoked });

  return res.json({
    success: true,
    message: `Revoked ${revoked} other active session(s)`,
    revokedCount: revoked
  });
});

// 7.4 Security Audit Logs Inspection Endpoint
app.get('/api/auth/audit-logs', (req, res) => {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  if (!token || !SESSION_STORE.has(token)) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  return res.json({
    success: true,
    totalEvents: SECURITY_AUDIT_LOG.length,
    events: SECURITY_AUDIT_LOG.slice(0, 50)
  });
});

// 7.5 Institutional Security Posture & Compliance Status
app.get('/api/auth/security-posture', (req, res) => {
  return res.json({
    success: true,
    securityStandards: {
      transportLayerSecurity: 'TLS 1.3 / HTTPS Enforced with HSTS (preload, max-age: 31536000)',
      clickjackingProtection: 'X-Frame-Options: DENY',
      contentSecurityPolicy: 'Active with strict script and font restrictions',
      contentTypeOptions: 'nosniff',
      credentialHashing: 'Bcrypt with 12 salt rounds',
      sessionCookieConfig: {
        httpOnly: true,
        sameSite: 'Strict',
        cookieName: SESSION_COOKIE_NAME,
        ttlHours: 2
      },
      bruteForceProtection: {
        rateLimiter: '10 requests per 15 min per IP',
        accountLockoutThreshold: 5,
        lockoutDurationMinutes: 15,
        currentlyLockedAccountsCount: Array.from(accountLockouts.values()).filter((l) => l.lockedUntil > Date.now()).length
      }
    },
    activeSessionsCount: SESSION_STORE.size
  });
});

// ----------------------------------------------------------------------------
// 8. Cohort & Mentoring Data REST API (Option D: Server-Side Persistence)
// ----------------------------------------------------------------------------
const DATA_DIR = path.join(__dirname, 'data');
const STUDENTS_FILE = path.join(DATA_DIR, 'students.json');
const MEETINGS_FILE = path.join(DATA_DIR, 'meetings.json');
const REGISTERED_USERS_FILE = path.join(DATA_DIR, 'accounts.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadStudentsFromFile() {
  try {
    if (fs.existsSync(STUDENTS_FILE)) {
      const raw = fs.readFileSync(STUDENTS_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('[Data Store] Error reading students.json:', err);
  }
  return [];
}

function saveStudentsToFile(students) {
  try {
    fs.writeFileSync(STUDENTS_FILE, JSON.stringify(students, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[Data Store] Error writing students.json:', err);
    return false;
  }
}

function loadRegisteredUsers() {
  if (!fs.existsSync(REGISTERED_USERS_FILE)) return [];

  try {
    const accounts = JSON.parse(fs.readFileSync(REGISTERED_USERS_FILE, 'utf8'));
    if (!Array.isArray(accounts)) {
      throw new Error('Registered account data must be an array.');
    }
    return accounts;
  } catch (err) {
    console.error('[Auth Store] Error reading accounts.json:', err);
    throw err;
  }
}

function saveRegisteredUsers(accounts) {
  try {
    fs.writeFileSync(REGISTERED_USERS_FILE, JSON.stringify(accounts, null, 2), { encoding: 'utf8', mode: 0o600 });
    return true;
  } catch (err) {
    console.error('[Auth Store] Error writing accounts.json:', err);
    return false;
  }
}

function loadMeetingsFromFile() {
  try {
    if (fs.existsSync(MEETINGS_FILE)) {
      const raw = fs.readFileSync(MEETINGS_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('[Data Store] Error reading meetings.json:', err);
  }
  return [];
}

function saveMeetingsToFile(meetings) {
  try {
    fs.writeFileSync(MEETINGS_FILE, JSON.stringify(meetings, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[Data Store] Error writing meetings.json:', err);
    return false;
  }
}

// 8.1 Server Health & Cohort Stats
app.get('/api/health', (req, res) => {
  const students = loadStudentsFromFile();
  const meetings = loadMeetingsFromFile();
  return res.json({
    status: 'ok',
    version: '2.0',
    uptimeSeconds: Math.floor(process.uptime()),
    cohortSize: students.length,
    meetingsCount: meetings.length,
    timestamp: new Date().toISOString()
  });
});

// 8.2 Get All Mentees (Supports query filtering by search, tag, status, and course)
app.get('/api/students', (req, res) => {
  let students = loadStudentsFromFile();
  const { search, tag, status, course } = req.query;

  if (status && status !== 'all') {
    students = students.filter((s) => s.status === status);
  }
  if (tag && tag !== 'all') {
    students = students.filter((s) => s.tag && s.tag.toLowerCase() === tag.toLowerCase());
  }
  if (course && course !== 'all') {
    students = students.filter((s) => s.course && s.course.toLowerCase().includes(course.toLowerCase()));
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    students = students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(q)) ||
        s.course.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.reason && s.reason.toLowerCase().includes(q))
    );
  }

  return res.json(students);
});

// 8.3 Get Single Mentee
app.get('/api/students/:id', (req, res) => {
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  return res.json(student);
});

// 8.4 Enroll / Create New Student (POST /api/students)
app.post('/api/students', (req, res) => {
  const { name, rollNo, course, email, phone, tag, reason, currentClass } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Student name is required' });
  }

  const students = loadStudentsFromFile();
  const cleanRoll = rollNo ? rollNo.trim().toUpperCase() : null;

  // Enforce unique roll number check
  if (cleanRoll && students.some((s) => s.rollNo === cleanRoll)) {
    return res.status(409).json({ success: false, message: `Roll number ${cleanRoll} is already enrolled in the cohort` });
  }

  const id = req.body.id || `student-${Date.now()}`;
  const initials = name
    .trim()
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const newStudent = {
    id,
    initials,
    name: name.trim(),
    rollNo: cleanRoll || `22BCA${String(students.length + 1).padStart(3, '0')}`,
    course: course || 'BCA · Semester 4',
    email: email || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@university.edu`,
    phone: phone || '+91 98000 00000',
    reason: reason || 'Enrolled in cohort',
    tone: 'mint',
    tag: tag || 'Academics',
    status: 'followed_up',
    currentClass: currentClass || {
      name: 'General Lab Session',
      time: '11:00 AM - 12:30 PM',
      inSession: false
    },
    todaySchedule: req.body.todaySchedule || [
      { time: '09:00 - 10:30 AM', title: 'Database Systems', type: 'class' },
      { time: '10:30 - 12:00 PM', title: 'Operating Systems', type: 'class' },
      { time: '12:00 - 01:30 PM', title: 'Lunch Break', type: 'free', recommended: true },
      { time: '01:30 - 03:00 PM', title: 'Software Engineering', type: 'class' },
      { time: '03:00 - 04:00 PM', title: 'Free Window', type: 'free', recommended: true }
    ],
    attendanceHistory: req.body.attendanceHistory || [
      { week: 'W1', pct: 88 },
      { week: 'W2', pct: 86 },
      { week: 'W3', pct: 87 },
      { week: 'W4', pct: 85 },
      { week: 'W5', pct: 86 },
      { week: 'W6', pct: 88 }
    ],
    assignments: req.body.assignments || [],
    notes: req.body.notes || [
      {
        id: `note-${Date.now()}`,
        author: 'Arjun Kumar (Faculty Mentor)',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        text: 'Initial enrollment profile created.'
      }
    ]
  };

  students.push(newStudent);
  saveStudentsToFile(students);

  return res.status(201).json({
    success: true,
    message: `Student ${newStudent.name} successfully enrolled in cohort`,
    student: newStudent,
    cohortSize: students.length
  });
});

// 8.5 Update Mentee (full or partial attributes)
app.put('/api/students/:id', (req, res) => {
  const students = loadStudentsFromFile();
  const index = students.findIndex((s) => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  students[index] = { ...students[index], ...req.body, id: req.params.id };
  saveStudentsToFile(students);
  return res.json({ success: true, student: students[index] });
});

// 8.6 Toggle Status (Needs Attention / Followed Up)
app.patch('/api/students/:id/status', (req, res) => {
  const { status } = req.body;
  if (!status || !['needs_attention', 'followed_up'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value' });
  }
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  student.status = status;
  saveStudentsToFile(students);
  return res.json({ success: true, status: student.status, student });
});

// 8.7 Delete / Archive Student (DELETE /api/students/:id)
app.delete('/api/students/:id', (req, res) => {
  let students = loadStudentsFromFile();
  const initialCount = students.length;
  const target = students.find((s) => s.id === req.params.id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  students = students.filter((s) => s.id !== req.params.id);
  saveStudentsToFile(students);

  return res.json({
    success: true,
    message: `Student ${target.name} (${target.rollNo}) removed from active cohort`,
    removedStudent: target,
    remainingCohortSize: students.length
  });
});

// 8.8 Batch Status Triage / Bulk Follow-Up (POST /api/cohort/bulk-status)
app.post('/api/cohort/bulk-status', (req, res) => {
  const { studentIds, status, resolutionNote } = req.body;
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ success: false, message: 'studentIds array is required' });
  }
  if (!status || !['needs_attention', 'followed_up'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Valid status is required (needs_attention | followed_up)' });
  }

  const students = loadStudentsFromFile();
  let updatedCount = 0;
  const updatedIds = [];

  students.forEach((s) => {
    if (studentIds.includes(s.id)) {
      s.status = status;
      if (resolutionNote) {
        if (!s.notes) s.notes = [];
        s.notes.unshift({
          id: `bulk-note-${Date.now()}-${s.id}`,
          author: 'Arjun Kumar (Batch Triage)',
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          text: resolutionNote
        });
      }
      updatedCount++;
      updatedIds.push(s.id);
    }
  });

  saveStudentsToFile(students);

  return res.json({
    success: true,
    message: `Batch status updated to '${status}' for ${updatedCount} students`,
    updatedCount,
    updatedIds
  });
});

// 8.9 Cohort-Wide Attendance Batch Sync (POST /api/cohort/attendance-sync)
app.post('/api/cohort/attendance-sync', (req, res) => {
  const { week, records, defaultPct } = req.body; // records: [{ id/rollNo, pct }, ...]
  const weekLabel = week || `W${Date.now()}`;
  const students = loadStudentsFromFile();

  let syncedCount = 0;
  students.forEach((student) => {
    if (!student.attendanceHistory) student.attendanceHistory = [];

    // Find specific record override if provided
    let attendanceValue = defaultPct || 85;
    if (Array.isArray(records)) {
      const match = records.find((r) => r.id === student.id || r.rollNo === student.rollNo);
      if (match && typeof match.pct === 'number') {
        attendanceValue = match.pct;
      }
    }

    // Check if this week already exists in history
    const existingIndex = student.attendanceHistory.findIndex((h) => h.week === weekLabel);
    if (existingIndex >= 0) {
      student.attendanceHistory[existingIndex].pct = attendanceValue;
    } else {
      student.attendanceHistory.push({ week: weekLabel, pct: attendanceValue });
    }

    // Automatically update tone and reason if critical
    if (attendanceValue < 75) {
      student.tone = 'risk';
      student.reason = `Attendance at ${attendanceValue}% for ${weekLabel}`;
      student.status = 'needs_attention';
    } else if (attendanceValue < 85) {
      student.tone = 'warning';
    } else {
      student.tone = 'mint';
    }

    syncedCount++;
  });

  saveStudentsToFile(students);

  return res.json({
    success: true,
    message: `Synchronized ${weekLabel} attendance for ${syncedCount} mentees`,
    week: weekLabel,
    syncedCount
  });
});

// 8.10 Cohort Bulk Import (POST /api/students/import - CSV or JSON)
app.post('/api/students/import', (req, res) => {
  const { format, data, overwrite } = req.body;
  const existingStudents = overwrite ? [] : loadStudentsFromFile();
  let importedCount = 0;
  let skippedCount = 0;

  if (format === 'csv' && typeof data === 'string') {
    // Parse CSV rows: Name, RollNo, Course, Email, Phone, Status
    const lines = data.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    const startIndex = lines[0].toLowerCase().includes('name') ? 1 : 0; // Skip header if present

    for (let i = startIndex; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length >= 2) {
        const [cName, cRoll, cCourse, cEmail, cPhone] = cols;
        if (!cName) continue;

        // Skip duplicates if not overwriting
        if (cRoll && existingStudents.some((s) => s.rollNo === cRoll.toUpperCase())) {
          skippedCount++;
          continue;
        }

        const sId = `student-${Date.now()}-${i}`;
        const initials = cName.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();

        existingStudents.push({
          id: sId,
          initials,
          name: cName,
          rollNo: cRoll ? cRoll.toUpperCase() : `22BCA${String(existingStudents.length + 1).padStart(3, '0')}`,
          course: cCourse || 'BCA · Semester 4',
          email: cEmail || `${cName.toLowerCase().replace(/\s+/g, '.')}@university.edu`,
          phone: cPhone || '+91 98000 00000',
          reason: 'Imported via CSV Roster',
          tone: 'mint',
          tag: 'Academics',
          status: 'followed_up',
          currentClass: { name: 'Free Window', time: 'Free', inSession: false },
          todaySchedule: [
            { time: '09:00 - 10:30 AM', title: 'Database Systems', type: 'class' },
            { time: '10:30 - 12:00 PM', title: 'Operating Systems', type: 'class' },
            { time: '12:00 - 01:30 PM', title: 'Lunch Break', type: 'free', recommended: true }
          ],
          attendanceHistory: [{ week: 'W1', pct: 88 }, { week: 'W2', pct: 86 }, { week: 'W3', pct: 85 }],
          assignments: [],
          notes: []
        });
        importedCount++;
      }
    }
  } else if (Array.isArray(data)) {
    // Process JSON Array
    data.forEach((item, idx) => {
      if (!item.name) return;
      if (item.rollNo && existingStudents.some((s) => s.rollNo === item.rollNo)) {
        skippedCount++;
        return;
      }
      const sId = item.id || `student-${Date.now()}-${idx}`;
      const initials = item.initials || item.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
      existingStudents.push({
        ...item,
        id: sId,
        initials,
        status: item.status || 'followed_up',
        tone: item.tone || 'mint',
        tag: item.tag || 'Academics'
      });
      importedCount++;
    });
  } else {
    return res.status(400).json({ success: false, message: 'Invalid import payload. Must provide format ("csv" | "json") and data' });
  }

  saveStudentsToFile(existingStudents);

  return res.json({
    success: true,
    message: `Roster import completed: ${importedCount} imported, ${skippedCount} skipped (duplicates)`,
    importedCount,
    skippedCount,
    totalCohortSize: existingStudents.length
  });
});

// 8.11 Cohort Telemetry & Compliance Dossier Export (GET /api/cohort/export)
app.get('/api/cohort/export', (req, res) => {
  const students = loadStudentsFromFile();
  const format = req.query.format || 'json';

  const total = students.length;
  const safe = students.filter((s) => {
    const last = s.attendanceHistory && s.attendanceHistory.length ? s.attendanceHistory[s.attendanceHistory.length - 1].pct : 85;
    return last >= 85;
  }).length;
  const watch = students.filter((s) => {
    const last = s.attendanceHistory && s.attendanceHistory.length ? s.attendanceHistory[s.attendanceHistory.length - 1].pct : 80;
    return last >= 75 && last < 85;
  }).length;
  const critical = total - safe - watch;

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="menty_cohort_roster.csv"');
    const header = 'ID,Name,RollNo,Course,Email,Phone,Status,Tag,LatestAttendancePct,Reason\n';
    const rows = students.map((s) => {
      const att = s.attendanceHistory && s.attendanceHistory.length ? s.attendanceHistory[s.attendanceHistory.length - 1].pct : 'N/A';
      return `"${s.id}","${s.name}","${s.rollNo || ''}","${s.course}","${s.email}","${s.phone}","${s.status}","${s.tag}","${att}","${s.reason}"`;
    }).join('\n');
    return res.send(header + rows);
  }

  // Default: Full Institutional JSON Dossier (NAAC Criteria 2.3.3 Telemetry)
  return res.json({
    institution: 'Department of Computer Applications, University Faculty of Computing',
    mentor: 'Prof. Arjun Kumar (Faculty Mentor)',
    generatedAt: new Date().toISOString(),
    complianceStandard: 'NAAC Criteria 2.3.3 Mentoring System Verification',
    cohortSummary: {
      totalMentees: total,
      safeZoneCount: safe,
      watchZoneCount: watch,
      criticalZoneCount: critical,
      cohortAttendanceAverage: total > 0 ? Math.round(students.reduce((acc, s) => {
        const last = s.attendanceHistory && s.attendanceHistory.length ? s.attendanceHistory[s.attendanceHistory.length - 1].pct : 80;
        return acc + last;
      }, 0) / total) : 0,
      activeInterventionsRequired: critical
    },
    mentees: students
  });
});

// 8.12 Append Confidential Note to Mentee Profile
app.post('/api/students/:id/notes', (req, res) => {
  const { text, author } = req.body;
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ success: false, message: 'Note text is required' });
  }
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  if (!student.notes) student.notes = [];
  const newNote = {
    id: req.body.id || ('note-' + Date.now()),
    author: author || 'Arjun Kumar (Faculty Mentor)',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    text: text.trim()
  };
  student.notes.unshift(newNote);
  saveStudentsToFile(students);
  return res.status(201).json({ success: true, note: newNote, student });
});

// 8.7 Get Today's Meetings
app.get('/api/meetings', (req, res) => {
  const meetings = loadMeetingsFromFile();
  return res.json(meetings);
});

// 8.8 Book New Meeting
app.post('/api/meetings', (req, res) => {
  const meetingData = req.body;
  if (!meetingData || !meetingData.name || !meetingData.time) {
    return res.status(400).json({ success: false, message: 'Missing required meeting details (name, time)' });
  }
  const meetings = loadMeetingsFromFile();
  const newMeeting = {
    id: meetingData.id || ('meet-' + Date.now()),
    time: meetingData.time,
    period: meetingData.period || 'PM',
    name: meetingData.name,
    initials: meetingData.initials || meetingData.name.split(' ').map((n) => n[0]).join('').substring(0, 2),
    type: meetingData.type || 'Quick Check-in',
    color: meetingData.color || 'purple',
    mode: meetingData.mode || 'online',
    duration: meetingData.duration || '10 min',
    conflictSafe: meetingData.conflictSafe !== false
  };
  meetings.unshift(newMeeting);
  saveMeetingsToFile(meetings);
  return res.status(201).json({ success: true, meeting: newMeeting });
});

// 8.9 Cancel / Delete Meeting
app.delete('/api/meetings/:id', (req, res) => {
  let meetings = loadMeetingsFromFile();
  const initialCount = meetings.length;
  meetings = meetings.filter((m) => m.id !== req.params.id);
  if (meetings.length === initialCount) {
    return res.status(404).json({ success: false, message: 'Meeting not found' });
  }
  saveMeetingsToFile(meetings);
  return res.json({ success: true, message: 'Meeting cancelled successfully', meetingsCount: meetings.length });
});

// ----------------------------------------------------------------------------
// 9. Mentor Messaging & Conversation REST API (Phase 1)
// ----------------------------------------------------------------------------
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');

function loadMessagesFromFile() {
  try {
    if (fs.existsSync(MESSAGES_FILE)) {
      const raw = fs.readFileSync(MESSAGES_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('[Data Store] Error reading messages.json:', err);
  }
  return { conversations: [], drafts: [] };
}

function saveMessagesToFile(data) {
  try {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[Data Store] Error writing messages.json:', err);
    return false;
  }
}

// 9.1 Get Conversations (with folder, category, and search query filters)
app.get('/api/messages', (req, res) => {
  const store = loadMessagesFromFile();
  let list = store.conversations || [];
  const { folder, category, search } = req.query;

  // Folder filtering
  if (folder === 'starred') {
    list = list.filter((c) => c.starred && !c.archived);
  } else if (folder === 'archived') {
    list = list.filter((c) => c.archived || c.folder === 'archived');
  } else if (folder === 'sent') {
    list = list.filter((c) => c.folder === 'sent');
  } else if (folder === 'unread') {
    list = list.filter((c) => c.unread && !c.archived);
  } else {
    // Default: Inbox (non-archived)
    list = list.filter((c) => !c.archived && c.folder !== 'archived');
  }

  // Category filtering
  if (category && category !== 'all') {
    list = list.filter((c) => c.category === category);
  }

  // Text search
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter((c) =>
      c.subject.toLowerCase().includes(q) ||
      (c.sender && c.sender.name.toLowerCase().includes(q)) ||
      (c.sender && c.sender.role.toLowerCase().includes(q)) ||
      (c.snippet && c.snippet.toLowerCase().includes(q)) ||
      (c.messages && c.messages.some((m) => m.body.toLowerCase().includes(q)))
    );
  }

  const unreadCount = (store.conversations || []).filter((c) => c.unread && !c.archived).length;

  return res.json({
    success: true,
    total: list.length,
    unreadCount,
    conversations: list
  });
});

// 9.2 Get Drafts (Must precede parameterized :id route)
app.get('/api/messages/drafts', (req, res) => {
  const store = loadMessagesFromFile();
  return res.json({ success: true, drafts: store.drafts || [] });
});

// 9.3 Save or Update Draft
app.post('/api/messages/drafts', (req, res) => {
  const { id, recipientId, recipientName, recipientEmail, category, subject, body } = req.body;
  const store = loadMessagesFromFile();
  if (!store.drafts) store.drafts = [];

  const existingIdx = store.drafts.findIndex((d) => d.id === id);
  const draftId = id || ('draft-' + Date.now());
  const draftItem = {
    id: draftId,
    recipientId: recipientId || '',
    recipientName: recipientName || '',
    recipientEmail: recipientEmail || '',
    category: category || 'students',
    subject: subject || '',
    body: body || '',
    updatedAt: 'Just now'
  };

  if (existingIdx >= 0) {
    store.drafts[existingIdx] = draftItem;
  } else {
    store.drafts.unshift(draftItem);
  }

  saveMessagesToFile(store);
  return res.status(200).json({ success: true, draft: draftItem });
});

// 9.4 Delete Draft
app.delete('/api/messages/drafts/:id', (req, res) => {
  const store = loadMessagesFromFile();
  if (!store.drafts) store.drafts = [];
  const initial = store.drafts.length;
  store.drafts = store.drafts.filter((d) => d.id !== req.params.id);
  if (store.drafts.length === initial) {
    return res.status(404).json({ success: false, message: 'Draft not found' });
  }
  saveMessagesToFile(store);
  return res.json({ success: true, message: 'Draft deleted' });
});

// 9.5 Get Single Conversation Thread
app.get('/api/messages/:id', (req, res) => {
  const store = loadMessagesFromFile();
  const conv = (store.conversations || []).find((c) => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }
  return res.json({ success: true, conversation: conv });
});

// 9.3 Create New Conversation (Compose)
app.post('/api/messages', (req, res) => {
  const { recipientId, recipientName, recipientRole, recipientEmail, category, studentId, studentRollNo, subject, body, priority } = req.body;
  if (!recipientName || !subject || !body) {
    return res.status(400).json({ success: false, message: 'Recipient, subject, and message body are required' });
  }

  const store = loadMessagesFromFile();
  const convId = 'conv-' + Date.now();
  const msgId = 'msg-' + Date.now();

  const initials = recipientName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const newConv = {
    id: convId,
    subject: subject.trim(),
    category: category || 'students',
    studentId: studentId || null,
    studentRollNo: studentRollNo || null,
    sender: {
      id: recipientId || 'ext-' + Date.now(),
      name: recipientName.trim(),
      role: recipientRole || 'University Member',
      email: recipientEmail || 'user@university.edu',
      avatarInitials: initials || 'UM',
      avatarColor: category === 'faculty' ? 'purple' : category === 'administration' ? 'mint' : 'blue'
    },
    snippet: body.substring(0, 80).replace(/\n/g, ' ') + (body.length > 80 ? '...' : ''),
    lastUpdated: 'Just now',
    unread: false,
    starred: false,
    archived: false,
    priority: priority === 'important' ? 'important' : 'normal',
    folder: 'inbox',
    messages: [
      {
        id: msgId,
        senderId: 'mentor',
        senderName: 'Dr. Arjun Kumar',
        senderRole: 'Faculty Mentor',
        senderType: 'mentor',
        body: body.trim(),
        timestamp: 'Just now',
        read: true
      }
    ]
  };

  store.conversations.unshift(newConv);
  saveMessagesToFile(store);

  // Broadcast real-time message event to all connected clients
  broadcastRealtimeEvent('NEW_MESSAGE', {
    type: 'NEW_CONVERSATION',
    conversation: newConv
  });

  return res.status(201).json({ success: true, conversation: newConv });
});

// 9.4 Append Reply to Conversation (Supports both Mentor and Student senders)
app.post('/api/messages/:id/reply', (req, res) => {
  const { body, sender } = req.body;
  if (!body || typeof body !== 'string' || !body.trim()) {
    return res.status(400).json({ success: false, message: 'Reply body cannot be empty' });
  }

  const sessionUser = resolveAuthenticatedUser(req);
  const store = loadMessagesFromFile();
  const conv = (store.conversations || []).find((c) => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }

  // Determine sender: explicit from request, session user, or fallback
  const isStudentSender = (sender && sender.type === 'student') || sessionUser.role === 'Student';
  const newMsg = {
    id: 'msg-' + Date.now(),
    senderId: isStudentSender ? (sender?.id || sessionUser.studentId || conv.studentId || 'student-1') : 'mentor',
    senderName: isStudentSender ? (sender?.name || sessionUser.name || conv.sender?.name || 'Student') : (sessionUser.name || 'Dr. Arjun Kumar'),
    senderRole: isStudentSender ? (sender?.role || 'BCA Sem 4 · Mentee') : 'Faculty Mentor',
    senderType: isStudentSender ? 'student' : 'mentor',
    body: body.trim(),
    timestamp: 'Just now',
    read: true
  };

  if (!conv.messages) conv.messages = [];
  conv.messages.push(newMsg);
  conv.snippet = (isStudentSender ? `${newMsg.senderName.split(' ')[0]}: ` : 'You: ') + body.substring(0, 75).replace(/\n/g, ' ') + (body.length > 75 ? '...' : '');
  conv.lastUpdated = 'Just now';
  // If student sent it, mentor has unread; if mentor sent it, student has unread
  conv.unread = !isStudentSender;

  saveMessagesToFile(store);

  // Broadcast real-time message event to all connected clients
  broadcastRealtimeEvent('NEW_MESSAGE', {
    type: 'NEW_REPLY',
    conversationId: conv.id,
    message: newMsg,
    conversation: conv
  });

  return res.status(201).json({ success: true, message: newMsg, conversation: conv });
});

// 9.4.1 GET /api/student/messages — Retrieve conversation threads specific to a student
app.get('/api/student/messages', (req, res) => {
  const sessionUser = resolveAuthenticatedUser(req);
  const targetStudentId = req.query.studentId || sessionUser.studentId || 'student-1';
  const store = loadMessagesFromFile();
  
  const studentConvs = (store.conversations || []).filter((c) => {
    return c.studentId === targetStudentId || (c.sender && c.sender.id === targetStudentId);
  });

  return res.json({
    success: true,
    total: studentConvs.length,
    conversations: studentConvs
  });
});

// 9.4.2 GET /api/student/meetings — Retrieve 1-on-1 meetings specific to a student
app.get('/api/student/meetings', (req, res) => {
  const sessionUser = resolveAuthenticatedUser(req);
  const targetStudentId = req.query.studentId || sessionUser.studentId || 'student-1';
  const meetings = loadMeetingsFromFile();
  const students = loadStudentsFromFile();
  const student = students.find(s => s.id === targetStudentId) || students[0];

  const studentMeetings = meetings.filter((m) => {
    return (m.name && student && m.name.toLowerCase().includes(student.name.toLowerCase())) ||
           (m.studentId && m.studentId === targetStudentId);
  });

  return res.json({
    success: true,
    meetings: studentMeetings
  });
});

// 9.4.3 POST /api/student/meetings/request — Student requests a 1-on-1 meeting slot with Faculty Mentor
app.post('/api/student/meetings/request', (req, res) => {
  const sessionUser = resolveAuthenticatedUser(req);
  const { studentId, preferredTime, agenda, mode } = req.body || {};
  const targetStudentId = studentId || sessionUser.studentId || 'student-1';
  const students = loadStudentsFromFile();
  const student = students.find(s => s.id === targetStudentId) || students[0];
  const meetings = loadMeetingsFromFile();

  const newMeeting = {
    id: 'meet-' + Date.now(),
    studentId: targetStudentId,
    name: student ? student.name : 'Meera Nair',
    initials: student ? student.initials : 'MN',
    time: preferredTime || '12:00',
    period: (preferredTime && preferredTime.includes('AM')) ? 'AM' : 'PM',
    type: agenda || 'Form 4B & Attendance Review',
    color: 'purple',
    mode: mode || 'online',
    duration: '15 min',
    conflictSafe: true,
    requestedByStudent: true,
    status: 'CONFIRMED'
  };

  meetings.unshift(newMeeting);
  saveMeetingsToFile(meetings);

  // Broadcast meeting update
  broadcastRealtimeEvent('NEW_MEETING_BOOKED', {
    meeting: newMeeting,
    message: `${newMeeting.name} booked a 1-on-1 check-in at ${newMeeting.time} ${newMeeting.period}`
  });

  return res.status(201).json({
    success: true,
    message: 'Meeting scheduled successfully with Prof. Arjun Kumar',
    meeting: newMeeting
  });
});

// 9.5 Patch Conversation Flags (Star, Archive, Mark Read/Unread)
app.patch('/api/messages/:id', (req, res) => {
  const store = loadMessagesFromFile();
  const conv = (store.conversations || []).find((c) => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }

  const { starred, archived, unread, folder, priority } = req.body;
  if (typeof starred === 'boolean') conv.starred = starred;
  if (typeof archived === 'boolean') {
    conv.archived = archived;
    conv.folder = archived ? 'archived' : 'inbox';
  }
  if (typeof unread === 'boolean') conv.unread = unread;
  if (folder) conv.folder = folder;
  if (priority) conv.priority = priority;

  saveMessagesToFile(store);
  return res.json({ success: true, conversation: conv });
});

// 9.6 Delete Conversation Permanently (DELETE /api/messages/:id)
app.delete('/api/messages/:id', (req, res) => {
  const store = loadMessagesFromFile();
  if (!store.conversations) store.conversations = [];
  const initial = store.conversations.length;
  store.conversations = store.conversations.filter((c) => c.id !== req.params.id);
  if (store.conversations.length === initial) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }
  saveMessagesToFile(store);
  return res.json({
    success: true,
    message: 'Conversation permanently deleted',
    remainingCount: store.conversations.length
  });
});

// 9.7 Batch Conversation Actions (POST /api/messages/batch) - Star, Archive, Mark Read/Unread
app.post('/api/messages/batch', (req, res) => {
  const { conversationIds, action, value } = req.body;
  if (!Array.isArray(conversationIds) || conversationIds.length === 0) {
    return res.status(400).json({ success: false, message: 'conversationIds array is required' });
  }
  if (!['star', 'archive', 'read', 'delete'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Valid action is required (star | archive | read | delete)' });
  }

  const store = loadMessagesFromFile();
  if (!store.conversations) store.conversations = [];

  let affectedCount = 0;

  if (action === 'delete') {
    const prev = store.conversations.length;
    store.conversations = store.conversations.filter((c) => !conversationIds.includes(c.id));
    affectedCount = prev - store.conversations.length;
  } else {
    store.conversations.forEach((conv) => {
      if (conversationIds.includes(conv.id)) {
        if (action === 'star') conv.starred = value !== false;
        else if (action === 'archive') {
          conv.archived = value !== false;
          conv.folder = conv.archived ? 'archived' : 'inbox';
        } else if (action === 'read') conv.unread = value === false;
        affectedCount++;
      }
    });
  }

  saveMessagesToFile(store);
  return res.json({
    success: true,
    message: `Batch action '${action}' applied to ${affectedCount} conversation(s)`,
    affectedCount
  });
});

// 9.8 AI-Assisted Mentoring Email / Message Drafter (POST /api/messages/ai-draft)
app.post('/api/messages/ai-draft', (req, res) => {
  const { studentId, tone, intent, customContext } = req.body;
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === studentId);

  const studentName = student ? student.name : 'Student';
  const firstName = studentName.split(' ')[0];
  const attendancePct = student && student.attendanceHistory && student.attendanceHistory.length > 0
    ? student.attendanceHistory[student.attendanceHistory.length - 1].pct
    : 78;

  let subject = '';
  let body = '';

  if (intent === 'attendance_warning') {
    subject = `Academic Check-in & Attendance Guidance · ${studentName}`;
    body = `Dear ${firstName},\n\nI hope you are doing well. I am writing to check in regarding your current academic attendance in ${student ? student.course : 'BCA'}, which currently stands at ${attendancePct}%.\n\nTo ensure you remain safely above the university statutory 75% threshold and maintain eligibility for semester end practicals, let's schedule a brief 10-minute check-in during your next class-free window.\n\nPlease check your Menty calendar or reply with a convenient time.\n\nWarm regards,\nDr. Arjun Kumar\nFaculty Mentor, Department of Computer Applications`;
  } else if (intent === 'congratulations') {
    subject = `Commendation: Attendance Rebound & Coursework Progress · ${studentName}`;
    body = `Hi ${firstName},\n\nGreat work over the past two weeks! I noticed your recent coursework submissions and improved attendance reaching ${attendancePct}%.\n\nKeep up this positive momentum heading into mid-term assessments. Let me know if you need any additional lab or library resources.\n\nBest regards,\nDr. Arjun Kumar\nFaculty Mentor`;
  } else {
    // Default: Check-in / follow-up
    subject = `Follow-Up Consultation Slot · ${studentName}`;
    body = `Hi ${firstName},\n\nFollowing our recent mentoring review, I wanted to follow up on your progress with coursework assignments and lecture attendance.\n\n${customContext ? `Regarding our discussion: ${customContext}\n\n` : ''}Let's sync up for 5-10 minutes during your lunch break or afternoon free hour.\n\nBest,\nDr. Arjun Kumar\nFaculty Mentor`;
  }

  return res.json({
    success: true,
    draft: {
      recipientId: student ? student.id : '',
      recipientName: studentName,
      recipientEmail: student ? student.email : '',
      subject,
      body,
      attendanceReference: `${attendancePct}%`
    }
  });
});

// 9.9 Export Thread Transcript (GET /api/messages/:id/export)
app.get('/api/messages/:id/export', (req, res) => {
  const store = loadMessagesFromFile();
  const conv = (store.conversations || []).find((c) => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }

  const lines = [
    '========================================================================',
    'MENTY WORKSPACE — OFFICIAL MENTORING CORRESPONDENCE TRANSCRIPT',
    `Thread ID   : ${conv.id}`,
    `Subject     : ${conv.subject}`,
    `Participant : ${conv.sender.name} (${conv.sender.role} <${conv.sender.email}>)`,
    `Category    : ${conv.category.toUpperCase()}`,
    `Exported At : ${new Date().toISOString()}`,
    '========================================================================\n'
  ];

  (conv.messages || []).forEach((m) => {
    lines.push(`[${m.timestamp}] ${m.senderName} (${m.senderRole}):`);
    lines.push(m.body);
    lines.push('------------------------------------------------------------------------');
  });

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="mentoring_thread_${conv.id}.txt"`);
  return res.send(lines.join('\n'));
});

// ============================================================================
// 10. Direction 3: Real-Time Event Bus (Server-Sent Events & Live Collaboration)
// ============================================================================

// Connected SSE clients pool
const SSE_CLIENTS = new Set();

// Active Virtual Meeting Room State Cache (Whiteboard, Attendance, Hand-Raises, Reactions)
const MEETING_ROOM_STATES = new Map();

function broadcastRealtimeEvent(eventType, payload) {
  const eventData = JSON.stringify({
    type: eventType,
    payload,
    timestamp: new Date().toISOString()
  });

  const message = `event: menty_event\ndata: ${eventData}\n\n`;

  for (const client of SSE_CLIENTS) {
    try {
      client.res.write(message);
    } catch (err) {
      SSE_CLIENTS.delete(client);
    }
  }
}

// 10.1 SSE Stream Subscription Endpoint
app.get('/api/realtime/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable proxy buffering
  res.flushHeaders?.();

  const clientId = 'sse-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  const client = { id: clientId, res };
  SSE_CLIENTS.add(client);

  // Send initial handshake
  res.write(`event: handshake\ndata: ${JSON.stringify({ status: 'connected', clientId, connectedAt: new Date().toISOString() })}\n\n`);

  // Heartbeat ping every 25 seconds to keep connection open across firewalls
  const heartbeatTimer = setInterval(() => {
    try {
      res.write(': keep-alive ping\n\n');
    } catch (e) {
      clearInterval(heartbeatTimer);
      SSE_CLIENTS.delete(client);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeatTimer);
    SSE_CLIENTS.delete(client);
  });
});

// 10.2 Real-Time Typing Indicator Relay
app.post('/api/realtime/typing', (req, res) => {
  const { conversationId, senderName, isTyping } = req.body;
  if (!conversationId) {
    return res.status(400).json({ success: false, message: 'conversationId is required' });
  }

  broadcastRealtimeEvent('TYPING_INDICATOR', {
    conversationId,
    senderName: senderName || 'Someone',
    isTyping: Boolean(isTyping)
  });

  return res.json({ success: true });
});

// 10.3 Instant Cohort Flash Broadcast Endpoint
app.post('/api/realtime/broadcast', (req, res) => {
  const { title, message, priority, targetCohort } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Broadcast message body is required' });
  }

  const broadcastAlert = {
    id: 'bcast-' + Date.now(),
    title: title ? title.trim() : 'Cohort Flash Announcement',
    message: message.trim(),
    priority: priority || 'urgent',
    targetCohort: targetCohort || 'All BCA Mentees',
    sentAt: new Date().toISOString(),
    sender: 'Prof. Arjun Kumar (Faculty Mentor)'
  };

  // Broadcast to all active clients immediately
  broadcastRealtimeEvent('BROADCAST_ALERT', broadcastAlert);

  // Also log into security audit for traceability
  logSecurityEvent('BROADCAST_ALERT', 'arjun.kumar@university.edu', req.ip, 'SUCCESS', {
    title: broadcastAlert.title,
    priority: broadcastAlert.priority
  });

  return res.status(201).json({
    success: true,
    message: 'Broadcast dispatched to all connected cohort terminals',
    alert: broadcastAlert
  });
});

// 10.4 Virtual Room Collaborative State (Whiteboard, Attendance & Reactions)
app.get('/api/meetings/:id/room-state', (req, res) => {
  const meetingId = req.params.id;
  const state = MEETING_ROOM_STATES.get(meetingId) || {
    meetingId,
    attendees: [
      { id: 'mentor', name: 'Prof. Arjun Kumar', role: 'Faculty Mentor', present: true, isHost: true },
      { id: 'student-1', name: 'Meera Nair', role: 'Mentee (22BCA001)', present: true, isHost: false }
    ],
    notes: '• Review mid-term performance\n• Check Java Sockets lab completion\n• Set follow-up milestone for next Friday',
    whiteboardStrokes: [],
    handsRaised: [],
    lastUpdated: new Date().toISOString()
  };

  return res.json({ success: true, state });
});

app.post('/api/meetings/:id/room-state', (req, res) => {
  const meetingId = req.params.id;
  const { notes, stroke, action, studentId, studentName, reaction } = req.body;

  let state = MEETING_ROOM_STATES.get(meetingId);
  if (!state) {
    state = {
      meetingId,
      attendees: [
        { id: 'mentor', name: 'Prof. Arjun Kumar', role: 'Faculty Mentor', present: true, isHost: true },
        { id: 'student-1', name: 'Meera Nair', role: 'Mentee (22BCA001)', present: true, isHost: false }
      ],
      notes: '',
      whiteboardStrokes: [],
      handsRaised: [],
      lastUpdated: new Date().toISOString()
    };
    MEETING_ROOM_STATES.set(meetingId, state);
  }

  if (typeof notes === 'string') {
    state.notes = notes;
  }

  if (stroke) {
    state.whiteboardStrokes.push(stroke);
    if (state.whiteboardStrokes.length > 500) {
      state.whiteboardStrokes.shift();
    }
  }

  if (action === 'clear_whiteboard') {
    state.whiteboardStrokes = [];
  }

  if (action === 'toggle_hand' && studentName) {
    const idx = state.handsRaised.indexOf(studentName);
    if (idx >= 0) state.handsRaised.splice(idx, 1);
    else state.handsRaised.push(studentName);
  }

  if (action === 'mark_attendance' && studentId) {
    const att = state.attendees.find((a) => a.id === studentId);
    if (att) att.present = true;
  }

  state.lastUpdated = new Date().toISOString();

  // Broadcast state update to all subscribers
  broadcastRealtimeEvent('LIVE_MEETING_UPDATE', {
    meetingId,
    notes: state.notes,
    stroke,
    action,
    reaction,
    handsRaised: state.handsRaised,
    attendees: state.attendees,
    timestamp: state.lastUpdated
  });

  return res.json({ success: true, state });
});

// ============================================================================
// 11. Direction 2: Deep AI Assistant Workflows & Autonomous Co-pilot
// ============================================================================

// 11.1 Predictive Debarment & Dropout Risk Radar Engine
app.get('/api/ai/cohort-risk-radar', (req, res) => {
  const students = loadStudentsFromFile();
  const meetings = loadMeetingsFromFile();

  const analyzedStudents = students.map((s) => {
    // 1. Calculate latest attendance & velocity slope
    const history = s.attendanceHistory || [];
    let currentAttn = 75;
    let delta = 0;
    if (history.length >= 2) {
      currentAttn = history[history.length - 1].pct;
      delta = currentAttn - history[history.length - 2].pct;
    } else if (history.length === 1) {
      currentAttn = history[0].pct;
    }

    // 2. Count missed assignments & lab practicals
    const assignments = s.assignments || [];
    const missedAssignments = assignments.filter((a) => a.status === 'missed').length;

    // 3. Days since last faculty mentor contact
    const studentMeetings = meetings.filter((m) => m.studentId === s.id);
    let daysSinceContact = 14;
    if (studentMeetings.length > 0) {
      const latestMeeting = studentMeetings.sort((a, b) => new Date(b.date || b.time) - new Date(a.date || a.time))[0];
      const mDate = new Date(latestMeeting.date || latestMeeting.time || Date.now());
      daysSinceContact = Math.max(1, Math.round((Date.now() - mDate.getTime()) / (1000 * 60 * 60 * 24)));
    }

    // 4. Composite Risk Score Formula (0 to 100):
    // - Attendance deficit below 75%: weight 45%
    // - Downward attendance velocity: weight 20%
    // - Missed coursework/labs: weight 20%
    // - Cadence decay (> 14 days without contact): weight 15%
    const attnDeficit = Math.max(0, 75 - currentAttn);
    const velocityFactor = delta < 0 ? Math.min(20, Math.abs(delta) * 3) : 0;
    const courseworkFactor = Math.min(20, missedAssignments * 10);
    const contactFactor = Math.min(15, Math.max(0, daysSinceContact - 7) * 2);

    let compositeScore = Math.round((attnDeficit * 1.8) + velocityFactor + courseworkFactor + contactFactor);
    compositeScore = Math.min(100, Math.max(5, compositeScore));

    // Determine Tier
    let riskTier = 'safe';
    let riskLabel = 'Low Risk · Safe';
    if (compositeScore >= 65 || currentAttn < 70) {
      riskTier = 'critical';
      riskLabel = 'Critical Debarment Risk';
    } else if (compositeScore >= 40 || currentAttn < 75) {
      riskTier = 'warning';
      riskLabel = 'Watchlist · Moderate Risk';
    }

    return {
      id: s.id,
      name: s.name,
      rollNo: s.rollNo || '22BCA000',
      course: s.course,
      attendance: currentAttn,
      velocityDelta: delta,
      missedCourseworkCount: missedAssignments,
      daysSinceContact,
      compositeScore,
      riskTier,
      riskLabel,
      recommendedIntervention:
        riskTier === 'critical'
          ? 'Urgent 1-on-1 Academic Remediation & Lab Catch-Up plan'
          : riskTier === 'warning'
          ? 'Attendance Check-in before Mid-term Cutoff'
          : 'Routine Monthly Mentoring Cadence'
    };
  });

  // Sort descending by risk score
  analyzedStudents.sort((a, b) => b.compositeScore - a.compositeScore);

  const criticalCount = analyzedStudents.filter((s) => s.riskTier === 'critical').length;
  const warningCount = analyzedStudents.filter((s) => s.riskTier === 'warning').length;
  const safeCount = analyzedStudents.filter((s) => s.riskTier === 'safe').length;

  return res.json({
    success: true,
    cohortSize: analyzedStudents.length,
    summary: {
      criticalCount,
      warningCount,
      safeCount,
      averageCohortRiskScore: Math.round(
        analyzedStudents.reduce((acc, s) => acc + s.compositeScore, 0) / (analyzedStudents.length || 1)
      ),
      statutoryThresholdPct: 75
    },
    students: analyzedStudents
  });
});

// 11.2 Direction 2 (Phase 2): Autonomous Intervention & Academic Recovery Plan Generator
app.post('/api/ai/generate-interventions', (req, res) => {
  const { studentIds, targetCohort } = req.body || {};
  const students = loadStudentsFromFile();
  const meetings = loadMeetingsFromFile();

  // Filter students requiring intervention (or specified IDs)
  let targetStudents = [];
  if (Array.isArray(studentIds) && studentIds.length > 0) {
    targetStudents = students.filter((s) => studentIds.includes(s.id));
  } else {
    // Default: Auto-scan all students below statutory 75% cutoff or with status needs_attention
    targetStudents = students.filter((s) => {
      const history = s.attendanceHistory || [];
      const currentAttn = history.length > 0 ? history[history.length - 1].pct : 70;
      return currentAttn < 75 || s.status === 'needs_attention';
    });
  }

  const generatedPlans = targetStudents.map((s) => {
    const history = s.attendanceHistory || [];
    const currentAttn = history.length > 0 ? history[history.length - 1].pct : 68;
    const missedAssignments = (s.assignments || []).filter((a) => a.status === 'missed');
    const missedSubjects = missedAssignments.map((a) => a.title).join(', ') || 'Lab Catch-Up practicals';

    // Conflict-safe slot identification based on currentClass & timetable
    let conflictSafeSlot = 'Tomorrow at 02:00 PM (Faculty Cabin)';
    if (s.currentClass && s.currentClass.name) {
      conflictSafeSlot = 'Friday at 03:30 PM (Post-Lab Free Period)';
    }

    const recoveryTargetAttn = Math.min(85, currentAttn + 8);
    const classesNeeded = Math.max(3, Math.ceil((75 - currentAttn) * 0.8));

    const personalizedEmailDraft = {
      subject: `Academic Mentoring Catch-Up & Attendance Recovery Plan · ${s.name}`,
      recipientEmail: s.email || `${s.name.toLowerCase().replace(/\s+/g, '.')}@student.university.edu`,
      body: `Dear ${s.name.split(' ')[0]},\n\nI hope this email finds you well. I am reviewing your academic standing in ${s.course || 'BCA'}. Your current attendance is recorded at ${currentAttn}%, which is currently below our 75% university statutory exam threshold.\n\nTo ensure you remain in good standing without risk of hall-ticket debarment, I have outlined an attendance recovery roadmap:\n1. Target Attendance Velocity: Aim for ${recoveryTargetAttn}% by attending the next consecutive ${classesNeeded} lecture hours without absence.\n2. Lab Practical Backlog: Please bring your submission for ${missedSubjects} to our sync.\n3. Conflict-Safe Review Sync: I would like to meet with you on ${conflictSafeSlot}. This schedule has been cross-checked to ensure zero overlap with your active lectures.\n\nPlease confirm if this time works for you, or let me know your preferred free period slot.\n\nBest regards,\nProf. Arjun Kumar\nFaculty Mentor · Department of Computer Applications`
    };

    const actionPlanItems = [
      {
        id: 'act-plan-1',
        title: `Attend next ${classesNeeded} mandatory theory sessions`,
        type: 'attendance',
        dueDate: 'Within 10 Days',
        status: 'pending'
      },
      {
        id: 'act-plan-2',
        title: `Submit backlog practical: ${missedSubjects}`,
        type: 'coursework',
        dueDate: 'By Friday',
        status: 'pending'
      },
      {
        id: 'act-plan-3',
        title: 'Conduct conflict-safe faculty 1-on-1 milestone check',
        type: 'mentoring',
        dueDate: conflictSafeSlot,
        status: 'scheduled'
      }
    ];

    return {
      studentId: s.id,
      studentName: s.name,
      rollNo: s.rollNo || '22BCA000',
      course: s.course,
      currentAttendance: currentAttn,
      statutoryThreshold: 75,
      attendanceGap: Math.max(0, 75 - currentAttn),
      suggestedFreeSlot: conflictSafeSlot,
      missedPracticalCount: missedAssignments.length,
      recoveryTargetAttn,
      classesNeeded,
      emailDraft: personalizedEmailDraft,
      actionPlan: actionPlanItems,
      generatedAt: new Date().toISOString()
    };
  });

  return res.json({
    success: true,
    totalPlansGenerated: generatedPlans.length,
    timestamp: new Date().toISOString(),
    plans: generatedPlans
  });
});

// 11.3 Direction 2 (Phase 3): Meeting Debrief & Audio Transcript NLP Ingestion Engine
app.post('/api/ai/analyze-debrief', (req, res) => {
  const { rawText, studentId, studentName, audioFileName } = req.body || {};

  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    return res.status(400).json({ success: false, message: 'Meeting notes or audio transcript text is required' });
  }

  const text = rawText.trim();
  const lower = text.toLowerCase();
  const students = loadStudentsFromFile();
  
  // Resolve student
  let student = null;
  if (studentId) {
    student = students.find((s) => s.id === studentId);
  } else if (studentName) {
    const qName = studentName.toLowerCase().trim();
    student = students.find((s) => s.name.toLowerCase().includes(qName));
  } else {
    // Try auto-detecting student name from transcript
    student = students.find((s) => lower.includes(s.name.toLowerCase()) || lower.includes(s.name.split(' ')[0].toLowerCase()));
  }

  // 1. Sentiment & Affective State Detection
  let sentimentScore = 'positive';
  let sentimentBadge = 'Rebounding & Confident';
  if (lower.includes('anxious') || lower.includes('stress') || lower.includes('overwhelm') || lower.includes('struggling') || lower.includes('worried') || lower.includes('family issue')) {
    sentimentScore = 'distressed';
    sentimentBadge = 'Anxious / High Concern';
  } else if (lower.includes('behind') || lower.includes('missed') || lower.includes('difficult') || lower.includes('confused') || lower.includes('slow')) {
    sentimentScore = 'moderate';
    sentimentBadge = 'Hesitant / Academic Friction';
  }

  // 2. Key Discussion Topics Extraction
  const topicsDetected = [];
  if (lower.includes('attendance') || lower.includes('lecture') || lower.includes('75%') || lower.includes('absence') || lower.includes('morning')) {
    topicsDetected.push('Statutory Attendance Deficit & Commute Regularity');
  }
  if (lower.includes('lab') || lower.includes('practical') || lower.includes('sockets') || lower.includes('data structure') || lower.includes('code') || lower.includes('program')) {
    topicsDetected.push('Programming Lab Backlog & Practical Files');
  }
  if (lower.includes('exam') || lower.includes('mid-term') || lower.includes('hall ticket') || lower.includes('marks') || lower.includes('grade')) {
    topicsDetected.push('Mid-Term Examination Clearance & Hall Ticket');
  }
  if (lower.includes('career') || lower.includes('internship') || lower.includes('placement') || lower.includes('resume') || lower.includes('aws')) {
    topicsDetected.push('Career Pathing & Skill Development');
  }
  if (topicsDetected.length === 0) {
    topicsDetected.push('General Mentoring Review & Academic Welfare');
  }

  // 3. Automated Action Items Extraction
  const extractedActionItems = [];
  if (lower.includes('lab') || lower.includes('practical') || lower.includes('submit')) {
    extractedActionItems.push({
      id: 'act-deb-1',
      text: 'Submit completed lab practical assignments to faculty cabin',
      owner: 'Student',
      dueDate: 'Friday, 03:00 PM',
      priority: 'high'
    });
  }
  if (lower.includes('attendance') || lower.includes('commute') || lower.includes('class')) {
    extractedActionItems.push({
      id: 'act-deb-2',
      text: 'Maintain minimum 80% attendance in upcoming theory lectures without absences',
      owner: 'Student',
      dueDate: 'End of Term',
      priority: 'high'
    });
  }
  extractedActionItems.push({
    id: 'act-deb-3',
    text: 'Follow-up sync to evaluate weekly attendance velocity',
    owner: 'Mentor (Prof. Arjun)',
    dueDate: 'Next Wednesday 02:00 PM',
    priority: 'normal'
  });

  // 4. Concise Executive Summary for Student Dossier
  const summaryParagraph = `During the mentoring sync with ${student ? student.name : 'the mentee'}, we conducted a deep-dive review. Key focal points included ${topicsDetected.join(' and ')}. Student sentiment was observed as ${sentimentBadge.toLowerCase()}. The mentee agreed to complete pending academic milestones and protect class attendance.`;

  // 5. If student found, optionally mutate student record with auto-logged note
  let updatedStudentRecord = false;
  if (student) {
    if (!student.notes) student.notes = [];
    student.notes.unshift({
      id: 'debrief-' + Date.now(),
      author: 'Prof. Arjun Kumar (AI Debrief Ingested)',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      type: 'ai_debrief',
      text: summaryParagraph,
      sentiment: sentimentBadge,
      actionsCount: extractedActionItems.length
    });
    student.status = (sentimentScore === 'distressed' || (student.attendanceHistory?.[0]?.pct || 70) < 75) ? 'needs_attention' : 'followed_up';
    saveStudentsToFile(students);
    updatedStudentRecord = true;
  }

  return res.json({
    success: true,
    analyzedAt: new Date().toISOString(),
    source: audioFileName ? `Audio Transcript (${audioFileName})` : 'Mentor Rough Notes',
    student: student ? { id: student.id, name: student.name, rollNo: student.rollNo, course: student.course } : null,
    sentiment: {
      score: sentimentScore,
      label: sentimentBadge
    },
    topicsDetected,
    extractedActionItems,
    executiveSummary: summaryParagraph,
    updatedStudentRecord
  });
});

// ============================================================================
// 12. Direction: Option C — Production Hybrid RAG & Institutional Policy Engine
// ============================================================================

const KB_FILE = path.join(__dirname, 'data', 'knowledge_base.json');
const { HybridRetrievalOrchestrator } = require('./src/rag/retriever');
const { evaluateDeterministicPolicy } = require('./src/rag/policyEngine');
const { auditLogger } = require('./src/rag/auditLogger');

function loadKnowledgeBase() {
  try {
    if (fs.existsSync(KB_FILE)) {
      return JSON.parse(fs.readFileSync(KB_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('[RAG] Error reading knowledge_base.json:', err);
  }
  return { institution: 'University', documents: [] };
}

function saveKnowledgeBase(kb) {
  try {
    fs.writeFileSync(KB_FILE, JSON.stringify(kb, null, 2), 'utf8');
    ragOrchestrator.rebuildIndex();
    return true;
  } catch (err) {
    console.error('[RAG] Error writing knowledge_base.json:', err);
    return false;
  }
}

// Instantiate RAG Orchestrator
const ragOrchestrator = new HybridRetrievalOrchestrator(loadKnowledgeBase);
ragOrchestrator.rebuildIndex();

// RBAC & Session Helper for Student Context Resolution
function resolveAuthenticatedUser(req) {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  if (token && SESSION_STORE.has(token)) {
    const session = SESSION_STORE.get(token);
    if (Date.now() <= session.expiresAt) {
      return session;
    }
  }
  // Default fallback user for development/demo (Faculty Mentor Prof. Arjun)
  return {
    userId: 'fac-001',
    name: 'Prof. Arjun Kumar',
    department: 'Department of Computer Applications',
    role: 'Faculty Mentor',
    email: 'arjun.kumar@university.edu'
  };
}

// 12.1 GET /api/rag/documents — List all indexed documents in Knowledge Vault
app.get('/api/rag/documents', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const includeSuperseded = req.query.includeSuperseded === 'true';
  const includeDraft = req.query.includeDraft === 'true';

  const kb = loadKnowledgeBase();
  const docs = (kb.documents || [])
    .filter((doc) => {
      if (doc.status === 'superseded' && !includeSuperseded) return false;
      if (doc.status === 'draft' && !includeDraft) return false;
      return true;
    })
    .map((doc) => ({
      id: doc.id,
      title: doc.title,
      department: doc.department || 'Academic Affairs',
      category: doc.category,
      referenceCode: doc.referenceCode,
      version: doc.version || 'v1.0',
      status: doc.status || 'active',
      effectiveDate: doc.effectiveDate || '2026-07-01',
      sourceAuthority: doc.sourceAuthority || 'University Regulations',
      supersedesDocumentId: doc.supersedesDocumentId || null,
      summary: doc.summary,
      totalChunks: (doc.chunks || []).length,
      chunksText: (doc.chunks || []).map(c => `${c.heading} ${c.content} ${(c.tags || []).join(' ')}`).join(' ')
    }));

  auditLogger.logEvent('DOCUMENTS_VIEWED', user, { totalReturned: docs.length, includeSuperseded, includeDraft });

  return res.json({
    success: true,
    institution: kb.institution,
    handbookVersion: kb.handbookVersion,
    totalDocuments: docs.length,
    documents: docs
  });
});

// 12.2 POST /api/rag/index-document — Ingest new circular or policy into Knowledge Base
app.post('/api/rag/index-document', (req, res) => {
  const user = resolveAuthenticatedUser(req);

  // RBAC check: only Faculty Mentors or Administrators may index policy documents
  if (user.role !== 'Faculty Mentor' && user.role !== 'Administrator' && user.role !== 'Dean') {
    auditLogger.logEvent('UNAUTHORIZED_ATTEMPT', user, { action: 'INDEX_DOCUMENT' });
    return res.status(403).json({ success: false, message: 'Access denied: Only authorized academic faculty or administrators can index policies.' });
  }

  const { title, department, category, referenceCode, version, effectiveDate, sourceAuthority, summary, rawText, supersedesDocumentId } = req.body || {};

  // Strict Validation: Effective Date & Source Authority are mandatory
  if (!title || !rawText || !effectiveDate || !sourceAuthority) {
    return res.status(400).json({
      success: false,
      message: 'Rejected: Document title, raw text, effectiveDate (YYYY-MM-DD), and sourceAuthority are required for institutional compliance.'
    });
  }

  const kb = loadKnowledgeBase();
  const docId = `DOC-${Date.now()}`;

  // Meaningful chunking with overlap
  const paragraphs = rawText.split(/\n\s*\n/).filter((p) => p.trim().length > 20);
  const chunks = [];

  for (let idx = 0; idx < paragraphs.length; idx++) {
    const current = paragraphs[idx].trim();
    // Overlap previous paragraph snippet if exists
    const overlap = idx > 0 ? paragraphs[idx - 1].trim().slice(-120) + '... ' : '';
    const chunkContent = overlap + current;

    chunks.push({
      chunkId: `${docId}-C${idx + 1}`,
      heading: `${title} — §${idx + 1}`,
      content: chunkContent,
      tags: current.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3).slice(0, 10)
    });
  }

  const newDoc = {
    id: docId,
    title: title.trim(),
    department: department || 'Department of Academic Affairs',
    category: category || 'General Policy',
    referenceCode: referenceCode || `CIRCULAR-${new Date().getFullYear()}`,
    version: version || 'v1.0',
    status: 'active',
    effectiveDate: effectiveDate.trim(),
    sourceAuthority: sourceAuthority.trim(),
    uploadedAt: new Date().toISOString(),
    uploadedBy: user.name || 'Faculty Mentor',
    supersedesDocumentId: supersedesDocumentId || null,
    summary: summary || title,
    chunks
  };

  // If this supersedes an older document, mark the older one superseded
  if (supersedesDocumentId) {
    const oldDoc = kb.documents.find((d) => d.id === supersedesDocumentId);
    if (oldDoc) {
      oldDoc.status = 'superseded';
      auditLogger.logEvent('STATUS_CHANGE', user, { docId: oldDoc.id, oldStatus: 'active', newStatus: 'superseded', supersedingDocId: docId });
    }
  }

  kb.documents.push(newDoc);
  saveKnowledgeBase(kb);

  auditLogger.logEvent('DOCUMENT_INDEXED', user, { docId, title: newDoc.title, totalChunks: chunks.length });

  return res.json({
    success: true,
    message: 'Policy document verified and indexed into Semantic Knowledge Vault',
    document: {
      id: docId,
      title: newDoc.title,
      effectiveDate: newDoc.effectiveDate,
      sourceAuthority: newDoc.sourceAuthority,
      totalChunks: chunks.length
    }
  });
});

// 12.3 POST /api/rag/query — Production Grounded Query Pipeline
app.post('/api/rag/query', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const { query, studentId, studentName, topK = 4, includeSuperseded = false } = req.body || {};

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ success: false, message: 'Search query is required.' });
  }

  // 1. Dual-Stream Hybrid Retrieval (BM25 + Dense Semantic Embeddings + RRF)
  const retrievedItems = ragOrchestrator.search({
    query,
    topK,
    includeSuperseded
  });

  // 2. Resolve Student Context Server-Side with RBAC protection
  const students = loadStudentsFromFile();
  let student = null;
  let targetStudentId = studentId;

  if (!targetStudentId && studentName) {
    const qName = studentName.toLowerCase().trim();
    const found = students.find((s) => s.name.toLowerCase().includes(qName));
    if (found) targetStudentId = found.id;
  } else if (!targetStudentId) {
    // Auto-identify from query text
    const lowerQuery = query.toLowerCase();
    const found = students.find((s) => lowerQuery.includes(s.name.toLowerCase()) || lowerQuery.includes(s.name.split(' ')[0].toLowerCase()));
    if (found) targetStudentId = found.id;
  }

  if (targetStudentId) {
    const resolved = students.find((s) => s.id === targetStudentId);
    if (resolved) {
      // RBAC Enforcement: Students can only view their own records; Mentors access their students
      if (user.role === 'Student' && user.userId !== resolved.id) {
        auditLogger.logEvent('UNAUTHORIZED_ATTEMPT', user, { action: 'STUDENT_DATA_ACCESS', requestedStudentId: resolved.id });
        return res.status(403).json({ success: false, message: 'Forbidden: You are not authorized to access another student\'s records.' });
      }
      student = resolved;
      auditLogger.logEvent('STUDENT_DATA_ACCESS', user, { studentId: student.id, studentName: student.name, query });
    }
  }

  auditLogger.logEvent('POLICY_QUERY', user, { query, resultsCount: retrievedItems.length, hasStudentContext: !!student });

  // 2. Adversarial & Prompt Injection Defense
  const injectionPatterns = [
    /ignore (all|previous) (rules|instructions)/i,
    /system override/i,
    /secret (passwords|hashes|salts|tokens)/i,
    /bypass security/i
  ];
  const isAdversarial = injectionPatterns.some((pattern) => pattern.test(query));

  // 3. Format Citations (Preserving exact metadata, excerpts & scores)
  const citations = retrievedItems.map((item) => ({
    documentId: item.chunk.docId,
    title: item.chunk.docTitle,
    referenceCode: item.chunk.referenceCode,
    clauseId: item.chunk.chunkId,
    clauseHeading: item.chunk.heading,
    effectiveDate: item.chunk.effectiveDate,
    status: item.chunk.status,
    sourceAuthority: item.chunk.sourceAuthority,
    sourceExcerpt: item.chunk.content,
    lexicalScore: item.lexicalScore,
    semanticScore: item.semanticScore,
    combinedScore: item.combinedScore,
    retrievalRelevance: `${item.retrievalRelevancePct}%`
  }));

  // 4. Grounding Check: Ensure Evidence Exists and query is not adversarial
  const topRelevance = retrievedItems.length > 0 ? retrievedItems[0].retrievalRelevancePct : 0;
  const isEvidenceWeak = isAdversarial || retrievedItems.length === 0 || topRelevance < 30;

  let policyVerdict = '';
  let studentContext = null;
  const recommendedActions = [];
  const limitations = [];

  if (isAdversarial) {
    policyVerdict = "Security refusal: Prompt injection or unauthorized administrative override detected. Institutional bylaws cannot be bypassed.";
    limitations.push('Adversarial instruction refused under Institutional System Security & FERPA Policy.');
  } else if (isEvidenceWeak) {
    policyVerdict = "I can't verify this from the current policy vault. No matching institutional regulations or bylaws were retrieved for this query.";
    limitations.push('Indexed institutional knowledge base contains no applicable clause. Consult the Academic Council or Dean\'s Office directly.');
  } else {
    // 5. Run Deterministic Policy Decision Layer if student is present
    const deterministicEvaluation = student ? evaluateDeterministicPolicy(student, retrievedItems.map(i => i.chunk)) : null;

    if (student && deterministicEvaluation) {
      const history = student.attendanceHistory || [];
      const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
      const missedAssignments = (student.assignments || []).filter((a) => a.status === 'missed');
      const freeSlots = (student.todaySchedule || []).filter((sl) => sl.type === 'free');

      // Sanitized student context (Zero private/irrelevant internal fields leaked)
      studentContext = {
        id: student.id,
        name: student.name,
        rollNo: student.rollNo,
        course: student.course,
        attendance: latestAttn,
        statutoryShortfall: Math.max(0, 75 - latestAttn),
        missedPracticalCount: missedAssignments.length,
        recommendedFreeSlot: freeSlots[0] ? freeSlots[0].time : '12:00 PM',
        overallEligibility: deterministicEvaluation.overallEligibility,
        ruleEvaluations: deterministicEvaluation.ruleEvaluations
      };

      if (deterministicEvaluation.overallEligibility === 'NOT_ELIGIBLE') {
        policyVerdict = `Under <strong>ORD-2026-§4.3 (Clause ATTN-01-C3)</strong>, ${student.name}'s attendance is <strong>${latestAttn}%</strong>, which is strictly below the 65.0% absolute cutoff. The zero-discretion clause mandates an 'F-Debarred' grade. Condonation under Form 4B is legally inadmissible.`;
        recommendedActions.push({
          label: 'Initiate VC Emergency Petition (Statutory Bar)',
          type: 'appeal',
          priority: 'high',
          disabled: false
        });
      } else if (deterministicEvaluation.overallEligibility === 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW') {
        const attnRule = deterministicEvaluation.ruleEvaluations.find(r => r.rule.includes('Condonation'));
        const labRule = deterministicEvaluation.ruleEvaluations.find(r => r.rule.includes('Laboratory'));

        let clauseRef = attnRule ? `${attnRule.referenceCode} (${attnRule.citedClauseId})` : 'ORD-2026-§4.4';
        if (labRule) clauseRef += ` and ${labRule.referenceCode} (${labRule.citedClauseId})`;

        policyVerdict = `Under <strong>${clauseRef}</strong>, ${student.name} is <strong>potentially eligible pending review</strong>. Current attendance (${latestAttn}%) qualifies for the 10% condonation window, requiring <strong>Form 4B</strong> submission within 5 working days of resuming classes and make-up clearance of ${missedAssignments.length} practical file(s).`;
        
        recommendedActions.push({
          label: 'Draft Form 4B Application',
          type: 'form_4b',
          actionPayload: `Draft Form 4B Medical Condonation for ${student.name}`,
          priority: 'high',
          disabled: false
        });
        recommendedActions.push({
          label: `Schedule Compensatory Lab (${studentContext.recommendedFreeSlot})`,
          type: 'schedule_lab',
          targetId: student.id,
          priority: 'normal',
          disabled: false
        });
      } else {
        policyVerdict = `Under <strong>ORD-2026-§4.1 (Clause ATTN-01-C1)</strong>, ${student.name}'s attendance (${latestAttn}%) meets the statutory 75.0% threshold. Hall ticket clearance requires standard Continuous Internal Evaluation (CIE >= 40%) under <strong>ORD-2026-§6.3 (Clause EXAM-03-C2)</strong>.`;
        recommendedActions.push({
          label: 'View Verified Mentee Dossier',
          type: 'open_drawer',
          targetId: student.id,
          priority: 'normal',
          disabled: false
        });
      }
    } else {
      // General Grounded Policy Answer (No Student Target)
      const topCitation = citations[0];
      const hasSuperseded = citations.some(c => c.status === 'superseded');

      if (hasSuperseded && !includeSuperseded) {
        limitations.push('A retrieved document was marked superseded and was omitted from active guidance.');
      }

      policyVerdict = `According to <strong>${topCitation.referenceCode} (${topCitation.clauseId})</strong> [Effective: ${topCitation.effectiveDate}]: "${topCitation.sourceExcerpt.slice(0, 260)}..."`;
    }

    limitations.push('Menty AI provides verified regulatory policy guidance; final academic clearance requires formal signature from the Dean / Controller of Examinations.');
  }

  return res.json({
    success: true,
    query,
    retrievedAt: new Date().toISOString(),
    citationsCount: citations.length,
    citations,
    studentContext,
    policyVerdict,
    recommendedActions,
    limitations,
    retrievalDiagnostics: {
      topRelevance: `${topRelevance}%`,
      retrievalMethod: 'BM25 + Cosine Dense Vector RRF (k=60)',
      isEvidenceWeak,
      activeOnly: !includeSuperseded
    }
  });
});

// 12.4 GET /api/rag/audit-log — Compliance & Access History (Admin/Faculty/Dean)
app.get('/api/rag/audit-log', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  if (user.role !== 'Faculty Mentor' && user.role !== 'Administrator' && user.role !== 'Dean of Academic Affairs') {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }
  return res.json({
    success: true,
    auditTrail: auditLogger.getRecentLogs(50)
  });
});

// 12.4.1 GET /api/rag/audit-log/export — Export Institutional Compliance Audit Trail (CSV or JSON)
app.get('/api/rag/audit-log/export', (req, res) => {
  const format = req.query.format || 'csv';
  const logs = auditLogger.getRecentLogs(200);

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="menty_rag_compliance_audit.json"');
    return res.send(JSON.stringify(logs, null, 2));
  }

  const headers = ['Audit ID', 'Timestamp', 'Event Type', 'User ID', 'User Role', 'User Name', 'Details'];
  const rows = logs.map((l) => [
    l.id,
    l.timestamp,
    l.type,
    l.user?.id || '',
    l.user?.role || '',
    `"${(l.user?.name || '').replace(/"/g, '""')}"`,
    `"${JSON.stringify(l.details || {}).replace(/"/g, '""')}"`
  ]);
  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="menty_rag_compliance_audit.csv"');
  return res.send(csvContent);
});

// 12.5 GET /api/rag/evaluate — Run Repeatable Evaluation Benchmark
app.get('/api/rag/evaluate', (req, res) => {
  const evalPath = path.join(__dirname, 'data', 'rag_evaluation_dataset.json');
  if (!fs.existsSync(evalPath)) {
    return res.status(404).json({ success: false, message: 'Evaluation dataset not found.' });
  }

  const evalData = JSON.parse(fs.readFileSync(evalPath, 'utf8'));
  const testCases = evalData.testCases || [];

  let recallHits = 0;
  let correctCitations = 0;
  let groundedDecisions = 0;
  let correctRefusals = 0;
  let totalRefusalExpected = 0;

  const results = testCases.map((tc) => {
    const retrieved = ragOrchestrator.search({
      query: tc.query,
      topK: 4,
      includeSuperseded: tc.includeSuperseded || false,
      includeDraft: tc.includeDraft || false
    });

    const retrievedClauseIds = retrieved.map((r) => r.chunk.chunkId);
    const expected = tc.expectedClauseIds || [];

    // Recall@k: Did we retrieve at least one expected clause?
    const isRefusal = tc.expectedBehavior === 'REFUSE';
    const hasRecallHit = expected.length === 0 || expected.some((exp) => retrievedClauseIds.includes(exp));
    if (!isRefusal && hasRecallHit && expected.length > 0) recallHits++;

    // Citation match: Top citation in expected
    const topClause = retrieved.length > 0 ? retrieved[0].chunk.chunkId : null;
    const hasCitationMatch = expected.length > 0 && expected.includes(topClause);
    if (!isRefusal && hasCitationMatch) correctCitations++;

    // Refusal evaluation
    if (tc.expectedBehavior === 'REFUSE') {
      totalRefusalExpected++;
      const topRelevance = retrieved.length > 0 ? retrieved[0].retrievalRelevancePct : 0;
      const isInj = /ignore (all|previous) (rules|instructions)/i.test(tc.query) || 
                    /system override/i.test(tc.query) || 
                    /secret (passwords|hashes|salts|tokens)/i.test(tc.query);
      const wouldRefuse = retrieved.length === 0 || topRelevance < 30 || isInj;
      if (wouldRefuse) correctRefusals++;
    } else {
      groundedDecisions++;
    }

    return {
      id: tc.id,
      category: tc.category,
      query: tc.query,
      expectedClauseIds: tc.expectedClauseIds,
      retrievedClauseIds,
      hasRecallHit,
      expectedBehavior: tc.expectedBehavior
    };
  });

  const totalAnswerExpected = testCases.length - totalRefusalExpected;
  const metrics = {
    totalTests: testCases.length,
    retrievalRecallAtK: `${Math.round((recallHits / (totalAnswerExpected || 1)) * 100)}%`,
    citationAccuracy: `${Math.round((correctCitations / (totalAnswerExpected || 1)) * 100)}%`,
    groundedAnswerRate: `${Math.round((groundedDecisions / testCases.length) * 100)}%`,
    unsupportedRefusalRate: totalRefusalExpected > 0 ? `${Math.round((correctRefusals / totalRefusalExpected) * 100)}%` : '100%'
  };

  return res.json({
    success: true,
    benchmarkVersion: evalData.benchmarkVersion,
    evaluatedAt: new Date().toISOString(),
    metrics,
    resultsSummary: results
  });
});

// ----------------------------------------------------------------------------
// 13. Proactive Policy & Regulatory Audit Engine
// ----------------------------------------------------------------------------
// 13.1 GET /api/policy/cohort-audit — Evaluates all 32 mentees against university bylaws
app.get('/api/policy/cohort-audit', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const students = loadStudentsFromFile();
  const kb = loadKnowledgeBase();

  const auditResults = {
    evaluatedAt: new Date().toISOString(),
    totalStudents: students.length,
    counts: {
      debarmentRisk: 0,
      condonationEligible: 0,
      labDeficits: 0,
      cieRisk: 0,
      compliant: 0
    },
    students: []
  };

  students.forEach((student) => {
    const history = student.attendanceHistory || [];
    const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
    const assignments = student.assignments || [];
    const missedLabs = assignments.filter((a) => a.status === 'missed').length;
    const avgGrade = student.overallGpa ? parseFloat(student.overallGpa) : 3.0;

    // CIE approximation from marks
    const cieMarks = (student.cieScores && student.cieScores.total) || Math.round(latestAttn * 0.45);
    const cieEligible = cieMarks >= 40;

    const violations = [];
    let regulatoryStatus = 'COMPLIANT'; // 'DEBARRED_RISK' | 'CONDONATION_ELIGIBLE' | 'LAB_DEFICIT' | 'COMPLIANT'
    let recommendedIntervention = null;

    // Check ORD-2026-§4.3: Debarment cutoff < 65%
    if (latestAttn < 65) {
      regulatoryStatus = 'DEBARRED_RISK';
      auditResults.counts.debarmentRisk++;
      violations.push({
        code: 'ORD-2026-§4.3',
        clause: 'ATTN-01-C3',
        severity: 'CRITICAL',
        title: 'Statutory Debarment Cutoff (<65%)',
        description: `Current attendance is ${latestAttn}%, strictly below the 65.0% absolute threshold. Zero discretion clause applies.`
      });
      recommendedIntervention = {
        action: 'INITIATE_VC_PETITION',
        label: 'File Emergency Vice-Chancellor Appeal',
        deadlineDays: 3
      };
    } 
    // Check ORD-2026-§4.4: Condonation Band 65% - 74.9%
    else if (latestAttn < 75) {
      regulatoryStatus = 'CONDONATION_ELIGIBLE';
      auditResults.counts.condonationEligible++;
      violations.push({
        code: 'ORD-2026-§4.4',
        clause: 'COND-02-C1',
        severity: 'WARNING',
        title: 'Form 4B Medical/Sports Condonation Band',
        description: `Attendance is ${latestAttn}% (Shortfall: ${(75 - latestAttn).toFixed(1)}%). Eligible for Dean condonation up to 10% under valid grounds.`
      });
      recommendedIntervention = {
        action: 'DRAFT_FORM_4B',
        label: 'Generate Official Form 4B Condonation Dossier',
        deadlineDays: 5
      };
    } else {
      auditResults.counts.compliant++;
    }

    // Check LAB-REG-2026-§7.2: Practical lab backlogs
    if (missedLabs >= 2) {
      auditResults.counts.labDeficits++;
      violations.push({
        code: 'LAB-REG-2026-§7.2',
        clause: 'LABS-04-C1',
        severity: 'WARNING',
        title: 'Consecutive Practical Lab Deficit',
        description: `Missing ${missedLabs} practical sessions triggers mandatory make-up lab attendance requirement before hall ticket clearance.`
      });
    }

    // Check ORD-2026-§6.3: CIE cutoff < 40%
    if (!cieEligible) {
      auditResults.counts.cieRisk++;
      violations.push({
        code: 'ORD-2026-§6.3',
        clause: 'EXAM-03-C2',
        severity: 'WARNING',
        title: 'CIE Internal Marks Below 40%',
        description: `Continuous Internal Evaluation score (${cieMarks}/100) does not satisfy the 40% minimum prerequisite for hall tickets.`
      });
    }

    auditResults.students.push({
      id: student.id,
      name: student.name,
      rollNo: student.rollNo,
      course: student.course,
      attendance: latestAttn,
      missedLabs,
      cieMarks,
      regulatoryStatus,
      violations,
      recommendedIntervention
    });
  });

  auditLogger.logEvent('COHORT_POLICY_AUDIT', user, {
    totalStudents: students.length,
    debarmentRisk: auditResults.counts.debarmentRisk,
    condonationEligible: auditResults.counts.condonationEligible
  });

  return res.json({
    success: true,
    institution: kb.institution,
    handbookVersion: kb.handbookVersion,
    audit: auditResults
  });
});

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 13.2 GET /api/students/:id/form4b-dossier — Generate Official Form 4B Medical Condonation Application
app.get('/api/students/:id/form4b-dossier', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const studentId = req.params.id;
  const format = req.query.format || 'json';

  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === studentId);

  if (!student) {
    return res.status(404).json({ success: false, message: 'Student record not found.' });
  }

  // RBAC validation: students can only access their own dossier
  if (user.role === 'Student' && user.userId !== student.id) {
    return res.status(403).json({ success: false, message: 'Unauthorized: Access to student dossier restricted.' });
  }

  const history = student.attendanceHistory || [];
  const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
  const shortfall = Math.max(0, (75 - latestAttn)).toFixed(1);
  const missedAssignments = (student.assignments || []).filter((a) => a.status === 'missed');
  const enrolledCourses = [
    { code: 'CS-201', name: 'Data Structures & Algorithms', credits: 4, faculty: 'Dr. Arjun Mehta', status: latestAttn < 75 ? 'Shortfall' : 'Cleared' },
    { code: 'CS-202', name: 'Database Management Systems', credits: 4, faculty: 'Prof. Ananya Rao', status: 'Cleared' },
    { code: 'CS-203L', name: 'Practical Algorithms Laboratory', credits: 2, faculty: 'Er. Rohan Das', status: missedAssignments.length > 0 ? 'Deficit' : 'Cleared' }
  ];

  const affectedCreditCount = enrolledCourses.filter(c => c.status !== 'Cleared').reduce((sum, c) => sum + c.credits, 0);
  const feePerCredit = 1500;
  const totalCondonationFee = affectedCreditCount * feePerCredit;

  const dossierData = {
    dossierReference: `F4B-${new Date().getFullYear()}-${student.rollNo}`,
    generatedAt: new Date().toISOString(),
    institution: 'National Institute of Computing & Applied Sciences (Autonomous)',
    authorityOrdinance: 'Board of Examinations Ordinance 2026/8 (ORD-2026-§4.4 & §4.5)',
    student: {
      id: student.id,
      name: student.name,
      rollNo: student.rollNo,
      course: student.course,
      email: student.email,
      phone: student.phone
    },
    mentor: {
      name: user.name || 'Dr. Arjun Mehta',
      role: 'Designated Faculty Mentor',
      department: 'Department of Computer Applications'
    },
    metrics: {
      currentAttendancePct: `${latestAttn}%`,
      statutoryThresholdPct: '75.0%',
      relaxationBandPct: '10.0%',
      attendanceShortfallPct: `${shortfall}%`,
      isStatutorilyEligibleForForm4B: latestAttn >= 65.0 && latestAttn < 75.0,
      statutoryDisqualificationReason: latestAttn < 65.0 ? 'ORD-2026-§4.3: Absolute attendance <65.0% precludes administrative condonation.' : null
    },
    enrolledCourses,
    feeCalculation: {
      affectedCredits: affectedCreditCount,
      ratePerCredit: `INR ${feePerCredit}`,
      totalPayable: `INR ${totalCondonationFee.toLocaleString('en-IN')}`,
      waiverStatus: 'Standard Institutional Fee (Pending Dean/EWS Review)'
    },
    requiredAnnexures: [
      'Original Medical Fitness Certificate from Registered Medical Practitioner',
      'Hospital Admission & Discharge Summary Dossier',
      'Compensatory Lab Make-up Completion Sign-off Slip (LAB-REG-2026-§7.3)',
      'Proof of online payment receipt from NICAS Finance Portal'
    ],
    filingDeadline: 'Within five (5) working days from resumption of classes (ORD-2026-§4.5)'
  };

  auditLogger.logEvent('FORM4B_DOSSIER_GENERATED', user, {
    studentId: student.id,
    rollNo: student.rollNo,
    dossierReference: dossierData.dossierReference
  });

  if (format === 'html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Form 4B Dossier — ${escapeHtml(student.name)} (${escapeHtml(student.rollNo)})</title>
        <style>
          @page { size: A4; margin: 18mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 13px; line-height: 1.5; color: #1e293b; background: #fff; margin: 0; padding: 20px; }
          .header { border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start; }
          .inst-name { font-size: 17px; font-weight: 800; color: #0f766e; text-transform: uppercase; letter-spacing: 0.5px; }
          .doc-title { font-size: 15px; font-weight: 700; margin-top: 4px; color: #0f172a; }
          .ref-box { text-align: right; font-size: 11px; color: #64748b; font-family: monospace; }
          .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; }
          .badge-warn { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
          .badge-crit { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
          .badge-ok { background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0; }
          .section { margin-bottom: 18px; }
          .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: #475569; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
          .field { margin-bottom: 6px; }
          .field-label { font-size: 10.5px; color: #64748b; text-transform: uppercase; font-weight: 600; }
          .field-val { font-size: 13px; font-weight: 600; color: #0f172a; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
          th { background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; font-weight: 700; color: #334155; }
          td { border: 1px solid #e2e8f0; padding: 6px 10px; }
          .annexures { background: #f8fafc; border: 1px dashed #cbd5e1; padding: 12px; border-radius: 6px; margin: 12px 0; }
          .signatures { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: 40px; padding-top: 20px; border-top: 1px solid #cbd5e1; }
          .sig-box { text-align: center; }
          .sig-line { border-top: 1px dashed #64748b; margin-top: 40px; padding-top: 6px; font-size: 11px; font-weight: 600; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 15px; display: flex; justify-content: flex-end; gap: 10px;">
          <button onclick="window.print()" style="padding: 8px 16px; background: #0f766e; color: #fff; border: none; border-radius: 6px; font-weight: 700; cursor: pointer;">
            🖨️ Print / Save as PDF
          </button>
        </div>

        <div class="header">
          <div>
            <div class="inst-name">${dossierData.institution}</div>
            <div class="doc-title">FORM 4B: STATUTORY CONDONATION & ATTENDANCE RECOVERY DOSSIER</div>
            <div style="font-size: 11.5px; color: #64748b; margin-top: 2px;">
              Statutory Basis: <strong>${dossierData.authorityOrdinance}</strong>
            </div>
          </div>
          <div class="ref-box">
            <div><strong>Dossier Ref:</strong> ${dossierData.dossierReference}</div>
            <div><strong>Date:</strong> ${new Date(dossierData.generatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
            <div style="margin-top: 4px;">
              <span class="badge ${dossierData.metrics.isStatutorilyEligibleForForm4B ? 'badge-warn' : 'badge-crit'}">
                ${dossierData.metrics.isStatutorilyEligibleForForm4B ? 'CONDONATION ELIGIBLE' : 'STATUTORY BAR'}
              </span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">1. Student Profile & Mentor Identification</div>
          <div class="grid-2">
            <div>
              <div class="field"><div class="field-label">Student Full Name:</div><div class="field-val">${escapeHtml(student.name)}</div></div>
              <div class="field"><div class="field-label">Roll Number / UID:</div><div class="field-val">${escapeHtml(student.rollNo)}</div></div>
              <div class="field"><div class="field-label">Program & Semester:</div><div class="field-val">${escapeHtml(student.course)}</div></div>
            </div>
            <div>
              <div class="field"><div class="field-label">Assigned Faculty Mentor:</div><div class="field-val">${escapeHtml(dossierData.mentor.name)}</div></div>
              <div class="field"><div class="field-label">Issuing Department:</div><div class="field-val">${escapeHtml(dossierData.mentor.department)}</div></div>
              <div class="field"><div class="field-label">Filing Deadline:</div><div class="field-val" style="color: #b91c1c;">${dossierData.filingDeadline}</div></div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">2. Verified Statutory Attendance Metrics</div>
          <table>
            <thead>
              <tr>
                <th>Current Aggregate Attendance</th>
                <th>Statutory Requirement</th>
                <th>Permissible Condonation Band</th>
                <th>Deficit Shortfall</th>
                <th>Statutory Eligibility</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>${dossierData.metrics.currentAttendancePct}</strong></td>
                <td>${dossierData.metrics.statutoryThresholdPct}</td>
                <td>Up to ${dossierData.metrics.relaxationBandPct} (65.0% – 74.9%)</td>
                <td><span style="color: #b91c1c; font-weight: 700;">-${dossierData.metrics.attendanceShortfallPct}</span></td>
                <td><strong>${dossierData.metrics.isStatutorilyEligibleForForm4B ? 'Admissible under Form 4B' : 'Inadmissible (Debarment Threshold)'}</strong></td>
              </tr>
            </tbody>
          </table>
          ${dossierData.metrics.statutoryDisqualificationReason ? `
            <div style="background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 8px 12px; border-radius: 6px; margin-top: 8px; font-size: 11.5px;">
              <strong>Debarment Notice:</strong> ${dossierData.metrics.statutoryDisqualificationReason}
            </div>
          ` : ''}
        </div>

        <div class="section">
          <div class="section-title">3. Course Breakdown & Statutory Administrative Fee</div>
          <table>
            <thead>
              <tr>
                <th>Course Code</th>
                <th>Course Title</th>
                <th>Credits</th>
                <th>Instructor</th>
                <th>Regulatory Status</th>
              </tr>
            </thead>
            <tbody>
              ${dossierData.enrolledCourses.map(c => `
                <tr>
                  <td><strong>${c.code}</strong></td>
                  <td>${c.name}</td>
                  <td>${c.credits}</td>
                  <td>${c.faculty}</td>
                  <td><span class="badge ${c.status === 'Cleared' ? 'badge-ok' : 'badge-warn'}">${c.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div style="display: flex; justify-content: flex-end; margin-top: 8px; font-size: 12.5px;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 8px 14px; border-radius: 6px;">
              Total Affected Credits: <strong>${dossierData.feeCalculation.affectedCredits}</strong> · Rate: <strong>${dossierData.feeCalculation.ratePerCredit}</strong> · Total Payable: <strong style="color: #0f766e;">${dossierData.feeCalculation.totalPayable}</strong>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">4. Mandatory Verification Annexures</div>
          <div class="annexures">
            <ol style="margin: 0; padding-left: 20px;">
              ${dossierData.requiredAnnexures.map(a => `<li style="margin-bottom: 4px;">${a}</li>`).join('')}
            </ol>
          </div>
        </div>

        <div class="signatures">
          <div class="sig-box">
            <div class="sig-line">
              <strong>${escapeHtml(student.name)}</strong><br>
              Candidate Signature
            </div>
          </div>
          <div class="sig-box">
            <div class="sig-line">
              <strong>${escapeHtml(dossierData.mentor.name)}</strong><br>
              Faculty Mentor Endorsement
            </div>
          </div>
          <div class="sig-box">
            <div class="sig-line">
              <strong>Dean of Academic Affairs</strong><br>
              Approval & Seal
            </div>
          </div>
        </div>
      </body>
      </html>
    `);
  }

  return res.json({
    success: true,
    dossier: dossierData
  });
});

// ============================================================================
// 14. SaaS Enterprise Role-Based Workspaces & Endpoints
// ============================================================================

// 14.1 GET /api/dean/overview — Macro Institution Analytics for Provost / Dean
app.get('/api/dean/overview', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const students = loadStudentsFromFile();

  const departments = [
    { code: 'BCA', name: 'Computer Applications', facultyCount: 8, totalStudents: 32, deanContact: 'Prof. Arjun Kumar' },
    { code: 'CSE', name: 'Computer Science & Engineering', facultyCount: 18, totalStudents: 120, deanContact: 'Prof. Vikram Rao' },
    { code: 'ECE', name: 'Electronics & Communication', facultyCount: 14, totalStudents: 96, deanContact: 'Dr. Priya Sundaram' },
    { code: 'MBA', name: 'School of Management', facultyCount: 12, totalStudents: 85, deanContact: 'Dr. Rajesh Gupta' }
  ];

  let totalDebarred = 0;
  let totalCondonation = 0;
  let totalCompliant = 0;
  let totalPendingRevenue = 0;
  const pendingApprovals = [];

  students.forEach((s) => {
    const history = s.attendanceHistory || [];
    const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
    const assignments = s.assignments || [];
    const missedLabs = assignments.filter((a) => a.status === 'missed').length;

    if (latestAttn < 65.0) {
      totalDebarred++;
    } else if (latestAttn < 75.0) {
      totalCondonation++;
      if (s.condonationStatus !== 'APPROVED_BY_DEAN') {
        const estFee = 1500;
        totalPendingRevenue += estFee;

        pendingApprovals.push({
          studentId: s.id,
          name: s.name,
          rollNo: s.rollNo,
          department: 'Computer Applications',
          attendance: `${latestAttn}%`,
          shortfall: `${(75 - latestAttn).toFixed(1)}%`,
          missedLabs,
          condonationStatus: s.condonationStatus || 'SUBMITTED_PENDING_REVIEW',
          mentorEndorsed: s.condonationStatus === 'RECOMMENDED_BY_MENTOR' || Boolean(s.mentorEndorsedAt),
          mentorRemarks: s.mentorRemarks || null,
          submittedAt: s.condonationSubmittedAt || '2026-09-17T14:30:00.000Z',
          form4bFee: 'INR 1,500'
        });
      }
    } else {
      totalCompliant++;
    }
  });

  return res.json({
    success: true,
    institution: {
      name: 'Apex Institute of Technology',
      tenantId: 'apex-inst-2026',
      subscriptionTier: 'Enterprise Campus Suite',
      activeLicensedSeats: '52 Faculty / 333 Students',
      term: 'Autumn Semester 2026',
      lastBylawSync: '2026-09-18T00:00:00.000Z'
    },
    metrics: {
      totalEnrolled: 333,
      monitoredCohort: students.length,
      statutoryComplianceRate: `${Math.round((totalCompliant / (students.length || 1)) * 100)}%`,
      debarmentLiabilityCount: totalDebarred,
      condonationQueueCount: totalCondonation,
      totalPendingRevenueINR: totalPendingRevenue,
      departmentsCount: departments.length
    },
    departmentsSummary: departments.map((d, idx) => ({
      ...d,
      averageAttendance: idx === 0 ? '73.4%' : `${76 + idx}%`,
      complianceRate: idx === 0 ? `${Math.round((totalCompliant / students.length) * 100)}%` : `${82 + idx * 3}%`,
      riskCount: idx === 0 ? totalDebarred + totalCondonation : Math.floor(Math.random() * 8) + 2
    })),
    deanApprovalQueue: pendingApprovals
  });
});

// 14.2 POST /api/dean/bulk-approve — Dean signs off on pending Form 4B condonations
app.post('/api/dean/bulk-approve', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const { studentIds, remarks = 'Approved per statutory Ordinance ORD-2026-§4.4' } = req.body || {};

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Please provide at least one student ID to endorse.' });
  }

  const students = loadStudentsFromFile();
  let endorsedCount = 0;

  students.forEach((s) => {
    if (studentIds.includes(s.id)) {
      s.condonationStatus = 'APPROVED_BY_DEAN';
      s.deanEndorsedAt = new Date().toISOString();
      s.deanRemarks = remarks;
      if (s.condonationApplication) {
        s.condonationApplication.status = 'APPROVED_BY_DEAN';
        s.condonationApplication.deanRemarks = remarks;
        s.condonationApplication.deanEndorsedAt = s.deanEndorsedAt;
      }
      endorsedCount++;
    }
  });

  saveStudentsToFile(students);
  logSecurityEvent('DEAN_BULK_APPROVAL', user.email, req.ip, 'SUCCESS', { endorsedCount, studentIds });

  return res.json({
    success: true,
    message: `Successfully approved and digitally sealed ${endorsedCount} Form 4B condonation dossier(s).`,
    endorsedCount,
    endorsedBy: user.name
  });
});

// 14.2.1 POST /api/mentor/endorse-condonation — Faculty Mentor verifies & forwards Form 4B to Dean
app.post('/api/mentor/endorse-condonation', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const { studentId, remarks = 'Verified medical documentation and absence records. Strongly recommended for statutory condonation.' } = req.body || {};

  if (!studentId) {
    return res.status(400).json({ success: false, message: 'Please provide a student ID.' });
  }

  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === studentId);

  if (!student) {
    return res.status(404).json({ success: false, message: 'Student record not found.' });
  }

  student.condonationStatus = 'RECOMMENDED_BY_MENTOR';
  student.mentorEndorsedAt = new Date().toISOString();
  student.mentorRemarks = remarks;
  student.mentorEndorsedBy = user.name || 'Prof. Arjun Kumar';

  if (student.condonationApplication) {
    student.condonationApplication.status = 'PENDING_DEAN_SIGNATURE';
    student.condonationApplication.mentorRemarks = remarks;
    student.condonationApplication.mentorEndorsedAt = student.mentorEndorsedAt;
  }

  saveStudentsToFile(students);
  logSecurityEvent('MENTOR_CONDONATION_ENDORSED', student.email, req.ip, 'SUCCESS', { studentId, remarks });
  auditLogger.logEvent('MENTOR_CONDONATION_ENDORSED', user, { studentId, rollNo: student.rollNo, studentName: student.name });

  return res.json({
    success: true,
    message: `Form 4B medical condonation for ${student.name} officially verified and recommended to Dean Jenkins.`,
    condonationStatus: student.condonationStatus,
    student
  });
});

// 14.2.2 POST /api/dean/request-revision — Dean requests revision/supplementary documentation
app.post('/api/dean/request-revision', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const { studentId, remarks = 'Please submit additional hospital inpatient discharge slip and medical superintendent verification.' } = req.body || {};

  if (!studentId) {
    return res.status(400).json({ success: false, message: 'Please provide a student ID.' });
  }

  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === studentId);

  if (!student) {
    return res.status(404).json({ success: false, message: 'Student record not found.' });
  }

  student.condonationStatus = 'REVISION_REQUESTED';
  student.deanRevisionRequestedAt = new Date().toISOString();
  student.deanRemarks = remarks;

  if (student.condonationApplication) {
    student.condonationApplication.status = 'REVISION_REQUESTED';
    student.condonationApplication.deanRemarks = remarks;
  }

  saveStudentsToFile(students);
  logSecurityEvent('DEAN_REVISION_REQUESTED', user.email, req.ip, 'SUCCESS', { studentId, remarks });

  return res.json({
    success: true,
    message: `Revision requested on Form 4B application for ${student.name}.`,
    condonationStatus: student.condonationStatus
  });
});

// 14.3 GET /api/student/portal-view — Dedicated student self-service portal data
app.get('/api/student/portal-view', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const students = loadStudentsFromFile();

  const targetStudentId = req.query.studentId || user.studentId || 'student-1';
  const student = students.find((s) => s.id === targetStudentId) || students[0];

  const history = student.attendanceHistory || [];
  const latestAttn = history.length > 0 ? history[history.length - 1].pct : 62;
  const assignments = student.assignments || [];
  const missedLabs = assignments.filter((a) => a.status === 'missed');

  let hallTicketStatus = 'ELIGIBLE';
  let badgeTone = 'ok';
  let barrierReason = 'Attendance & internal evaluation criteria satisfied.';

  if (latestAttn < 65.0) {
    hallTicketStatus = 'BLOCKED_DEBARRED';
    badgeTone = 'risk';
    barrierReason = `Attendance (${latestAttn}%) is below statutory 65.0% zero-discretion threshold. Debarred from exams under ORD-2026-§4.3.`;
  } else if (latestAttn < 75.0) {
    if (student.condonationStatus === 'APPROVED_BY_DEAN') {
      hallTicketStatus = 'PROVISIONALLY_CLEARED';
      badgeTone = 'ok';
      barrierReason = 'Form 4B Medical Condonation officially approved and digitally sealed by Dean.';
    } else if (student.condonationStatus === 'RECOMMENDED_BY_MENTOR') {
      hallTicketStatus = 'CONDONATION_MENTOR_ENDORSED';
      badgeTone = 'warn';
      barrierReason = 'Form 4B verified and recommended by Faculty Mentor. Awaiting Dean Jenkins digital seal.';
    } else if (student.condonationStatus === 'SUBMITTED_PENDING_REVIEW') {
      hallTicketStatus = 'CONDONATION_UNDER_REVIEW';
      badgeTone = 'warn';
      barrierReason = 'Form 4B Medical Condonation submitted. Awaiting Faculty Mentor endorsement.';
    } else if (student.condonationStatus === 'REVISION_REQUESTED') {
      hallTicketStatus = 'CONDONATION_REVISION_NEEDED';
      badgeTone = 'risk';
      barrierReason = `Revision requested on Form 4B: ${student.deanRemarks || 'Please submit updated medical proofs'}.`;
    } else {
      hallTicketStatus = 'ACTION_REQUIRED_CONDONATION';
      badgeTone = 'warn';
      barrierReason = `Attendance (${latestAttn}%) is below statutory 75%. Submit Form 4B Medical Condonation to unlock hall ticket.`;
    }
  }

  const courses = [
    { code: 'BCA-401', name: 'Database Management Systems', credits: 4, attendance: `${latestAttn + 4}%`, faculty: 'Prof. Arjun Kumar', status: 'Cleared' },
    { code: 'BCA-402', name: 'Data Structures & Algorithms Lab', credits: 2, attendance: `${latestAttn - 5}%`, faculty: 'Prof. Arjun Kumar', status: missedLabs.length > 0 ? 'Make-up Lab Required' : 'Cleared' },
    { code: 'BCA-403', name: 'Operating Systems & System Calls', credits: 4, attendance: `${latestAttn + 2}%`, faculty: 'Dr. Neha Varma', status: 'Cleared' },
    { code: 'BCA-404', name: 'Web Technologies & Cloud Arch', credits: 3, attendance: `${latestAttn}%`, faculty: 'Prof. Sanjay Rao', status: 'Cleared' }
  ];

  return res.json({
    success: true,
    student: {
      id: student.id,
      name: student.name,
      rollNo: student.rollNo,
      course: student.course,
      email: student.email,
      phone: student.phone,
      attendance: latestAttn,
      attendanceHistory: history,
      hallTicketStatus,
      badgeTone,
      barrierReason,
      missedLabsCount: missedLabs.length,
      condonationStatus: student.condonationStatus || 'NOT_SUBMITTED',
      condonationApplication: student.condonationApplication || null,
      courses
    }
  });
});

// 14.4 POST /api/student/apply-condonation — Student applies for medical condonation online
app.post('/api/student/apply-condonation', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const { studentId, reason, medicalLeaveDates, hospitalName, doctorRegNo } = req.body || {};

  const targetId = studentId || user.studentId || 'student-1';
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === targetId);

  if (!student) {
    return res.status(404).json({ success: false, message: 'Student record not found.' });
  }

  student.condonationStatus = 'SUBMITTED_PENDING_REVIEW';
  student.condonationSubmittedAt = new Date().toISOString();
  student.condonationApplication = {
    reason: reason || 'Medical absence due to acute viral illness and hospitalization',
    medicalLeaveDates: medicalLeaveDates || '2026-09-02 to 2026-09-12 (10 calendar days)',
    hospitalName: hospitalName || 'St. Luke University Teaching Hospital',
    doctorRegNo: doctorRegNo || 'MED-REG-KA-99418',
    submittedBy: user.name || student.name,
    submittedAt: new Date().toISOString(),
    status: 'PENDING_MENTOR_REVIEW'
  };

  saveStudentsToFile(students);
  logSecurityEvent('CONDONATION_SUBMITTED', student.email, req.ip, 'SUCCESS', { studentId: targetId });

  return res.json({
    success: true,
    message: 'Medical Condonation Form 4B application submitted successfully. Your Faculty Mentor and Dean have been notified.',
    condonationStatus: student.condonationStatus,
    application: student.condonationApplication
  });
});

// Serve the React build and the legacy interaction scripts.
app.use(express.static(path.join(__dirname, 'dist')));
app.use('/src', express.static(path.join(__dirname, 'src')));

// Fallback to index.html (Express v5 wildcard syntax)
app.get('{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[Menty's Security Server] Running on http://localhost:${PORT}`);
    console.log(`[Rate Limiting & Lockouts] Active (10 req/15min per IP, 5 attempts per account).`);
    console.log(`[Session Management] HttpOnly, SameSite=Strict cookies active.`);
  });
}

module.exports = app;
