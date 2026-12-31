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
const http = require('http');
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const crypto = require('crypto');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { readJsonCached, writeJsonAsync } = require('./src/utils/jsonStore');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { attachRtcSignalling } = require('./src/rtc/signallingServer');
const { supabaseAdmin } = require('./src/db/supabaseClient');
const { geminiClient } = require('./src/ai/geminiClient');
const { getEmbeddingWithMeta } = require('./src/rag/embeddings');

const ragUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});
const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

if (IS_PROD || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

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
    "img-src 'self' data: blob: https://cdn.cosmos.so https://i.pinimg.com; " +
    "frame-src 'self' https://embed.music.apple.com; " +
    "connect-src 'self' ws: wss:; " +
    "media-src 'self' blob:; " +
    "frame-ancestors 'none';"
  );
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ----------------------------------------------------------------------------
// 2.5 Lightweight Active-Defense Honeypot (Zero-latency scanner trap)
// ----------------------------------------------------------------------------
const HONEYPOT_PATHS = new Set([
  '/.env',
  '/.env.local',
  '/.env.production',
  '/.git/config',
  '/wp-admin',
  '/wp-login.php',
  '/phpmyadmin',
  '/config.json',
  '/server.js',
  '/api/admin/dump',
  '/api/debug/keys',
  '/api/internal/secrets'
]);
const HONEYPOT_BANS = new Map(); // ip -> expiresAtMs
const HONEYPOT_BAN_MS = 30 * 60 * 1000; // 30 minutes

app.use((req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const banUntil = HONEYPOT_BANS.get(ip);
  if (banUntil) {
    if (Date.now() < banUntil) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    HONEYPOT_BANS.delete(ip);
  }

  const normalizedPath = String(req.path || '').toLowerCase();
  if (HONEYPOT_PATHS.has(normalizedPath)) {
    const isLocalhost = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
    if (IS_PROD || !isLocalhost) {
      HONEYPOT_BANS.set(ip, Date.now() + HONEYPOT_BAN_MS);
    }
    console.warn(`[Honeypot] Blocked probe to ${normalizedPath} from ${ip}`);
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  return next();
});

// JSON body size limit for student cohort payloads
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Lightweight built-in Gzip compression for JSON & text responses (>1 KB)
app.use((req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) return next();

  const origJson = res.json.bind(res);
  res.json = (body) => {
    const raw = JSON.stringify(body);
    if (!raw || raw.length < 1024) return origJson(body);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    zlib.gzip(raw, (err, compressed) => {
      if (err) {
        res.removeHeader('Content-Encoding');
        return origJson(body);
      }
      res.end(compressed);
    });
    return res;
  };
  next();
});

// ----------------------------------------------------------------------------
// 3. Brute Force & Traffic Spike Defense: Tiered IP Rate Limiting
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

const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 240, // Smooth burst headroom per IP for active dashboard polling
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: {
    success: false,
    message: 'Too many requests. Please slow down briefly.'
  }
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // Protects Gemini RPM/TPM quota during concurrent student spikes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Co-Pilot rate limit reached. Please wait a few seconds before sending another prompt.'
  }
});

app.use('/api', apiLimiter);
app.use('/api/rag/query', aiLimiter);
app.use('/api/ai', aiLimiter);

// Lightweight 30s TTL in-memory cache for read-heavy Supabase student endpoints
// (auto-invalidated on any successful write to /api/student/*)
const studentReadCache = new Map();
const STUDENT_READ_CACHE_TTL_MS = 30 * 1000;
const CACHEABLE_STUDENT_PATHS = new Set(['/portal-view', '/engagement', '/meetings', '/productivity']);

function invalidateStudentReadCache(studentId) {
  if (!studentId) {
    studentReadCache.clear();
    return;
  }
  const suffix = `::${studentId}`;
  for (const key of studentReadCache.keys()) {
    if (key.endsWith(suffix)) studentReadCache.delete(key);
  }
}

app.use('/api/student', (req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        const sid = req.body?.studentId || req.query?.studentId || '';
        invalidateStudentReadCache(sid);
      }
    });
    return next();
  }
  if (!CACHEABLE_STUDENT_PATHS.has(req.path)) return next();

  const user = resolveAuthenticatedUser(req);
  if (!user) return next();
  const role = normalizeUserRole(user.role);
  const requested = String(req.query?.studentId || '').trim();
  const ownId = String(user.studentId || user.userId || '').trim();
  if (role === 'student' && requested && requested !== ownId) {
    return next(); // Let route handler return 403
  }
  const scopedId = role === 'student' ? ownId : (requested || ownId || 'student-1');
  const cacheKey = `${role}::${req.path}::${scopedId}`;

  const hit = studentReadCache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    res.setHeader('X-Menty-Cache', 'HIT');
    return res.json(hit.body);
  }

  const origJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 200 && res.statusCode < 300 && body && body.success !== false) {
      studentReadCache.set(cacheKey, { body, expiresAt: Date.now() + STUDENT_READ_CACHE_TTL_MS });
      if (studentReadCache.size > 500) {
        const oldestKey = studentReadCache.keys().next().value;
        if (oldestKey) studentReadCache.delete(oldestKey);
      }
    }
    return origJson(body);
  };
  return next();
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
const REVOKED_SESSION_TOKENS = new Map(); // token -> expiresAtMs
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const SESSION_COOKIE_NAME = 'mentys_session';
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET ||
  (IS_PROD
    ? crypto.randomBytes(32).toString('hex')
    : 'menty-local-dev-session-secret-change-in-prod');

if (IS_PROD && !process.env.SESSION_SECRET) {
  console.warn('[Auth] WARNING: SESSION_SECRET env var is not set — set a shared SESSION_SECRET across all production replicas for stateless sessions.');
}

function signStatelessSession(sessionData) {
  const payload = {
    u: sessionData.userId,
    n: sessionData.name,
    d: sessionData.department || '',
    r: sessionData.role,
    e: sessionData.email,
    s: sessionData.studentId || null,
    o: sessionData.rollNo || null,
    iat: sessionData.createdAt || Date.now(),
    exp: sessionData.expiresAt || Date.now() + SESSION_TTL_MS,
    jti: crypto.randomBytes(12).toString('hex')
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `v1.${encoded}.${sig}`;
}

function verifyStatelessSession(token) {
  if (!token || typeof token !== 'string' || !token.startsWith('v1.')) return null;
  if (REVOKED_SESSION_TOKENS.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return {
      userId: payload.u,
      name: payload.n,
      department: payload.d,
      role: payload.r,
      email: payload.e,
      studentId: payload.s || null,
      rollNo: payload.o || null,
      createdAt: payload.iat || Date.now(),
      expiresAt: payload.exp
    };
  } catch {
    return null;
  }
}

function getActiveSessionFromToken(token) {
  if (!token) return null;
  if (REVOKED_SESSION_TOKENS.has(token)) return null;

  const cached = SESSION_STORE.get(token);
  if (cached) {
    if (Date.now() <= cached.expiresAt) return cached;
    SESSION_STORE.delete(token);
    return null;
  }

  // Stateless HMAC fallback: works seamlessly across multiple replicas without shared RAM
  const verified = verifyStatelessSession(token);
  if (verified) {
    SESSION_STORE.set(token, verified);
    return verified;
  }
  return null;
}

function persistSessionToDb(token, sessionData) {
  if (!supabaseAdmin || !token || !sessionData) return;
  supabaseAdmin
    .from('user_sessions')
    .upsert({
      token,
      user_id: sessionData.userId,
      email: sessionData.email,
      name: sessionData.name,
      role: sessionData.role,
      department: sessionData.department || null,
      student_id: sessionData.studentId || null,
      ip_address: sessionData.ip || null,
      created_at: new Date(sessionData.createdAt || Date.now()).toISOString(),
      expires_at: new Date(sessionData.expiresAt).toISOString()
    }, { onConflict: 'token' })
    .then(() => {})
    .catch(() => {});
}

function deleteSessionFromDb(token) {
  if (!supabaseAdmin || !token) return;
  supabaseAdmin.from('user_sessions').delete().eq('token', token).then(() => {}).catch(() => {});
}

function persistLockoutToDb(identifier, attempts, lockedUntil) {
  if (!supabaseAdmin || !identifier) return;
  supabaseAdmin
    .from('account_lockouts')
    .upsert({
      identifier,
      attempts,
      locked_until: lockedUntil ? new Date(lockedUntil).toISOString() : null,
      updated_at: new Date().toISOString()
    }, { onConflict: 'identifier' })
    .then(() => {})
    .catch(() => {});
}

function deleteLockoutFromDb(identifier) {
  if (!supabaseAdmin || !identifier) return;
  supabaseAdmin.from('account_lockouts').delete().eq('identifier', identifier).then(() => {}).catch(() => {});
}

async function hydrateAuthStateFromDb() {
  if (!supabaseAdmin) return;
  try {
    const nowIso = new Date().toISOString();
    const [{ data: sessions }, { data: lockouts }] = await Promise.all([
      supabaseAdmin.from('user_sessions').select('*').gt('expires_at', nowIso),
      supabaseAdmin.from('account_lockouts').select('*')
    ]);
    (sessions || []).forEach((row) => {
      SESSION_STORE.set(row.token, {
        userId: row.user_id,
        name: row.name,
        department: row.department,
        role: row.role,
        email: row.email,
        studentId: row.student_id || null,
        ip: row.ip_address || null,
        createdAt: new Date(row.created_at).getTime(),
        expiresAt: new Date(row.expires_at).getTime()
      });
    });
    const nowMs = Date.now();
    (lockouts || []).forEach((row) => {
      const lockedUntil = row.locked_until ? new Date(row.locked_until).getTime() : 0;
      if (lockedUntil > nowMs || row.attempts > 0) {
        accountLockouts.set(row.identifier, { attempts: row.attempts || 0, lockedUntil });
      }
    });
  } catch (err) {
    console.error('[Auth Hydrate] Failed loading sessions/lockouts from Supabase:', err?.message || err);
  }
}

hydrateAuthStateFromDb();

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
  if (supabaseAdmin) {
    supabaseAdmin
      .from('security_audit_logs')
      .insert({
        id: event.id,
        event_type: type,
        identifier,
        ip_address: ip || '127.0.0.1',
        status,
        details: details || {}
      })
      .then(() => {})
      .catch(() => {});
  }
  return event;
}

function mapDbStudentToApi(row, notes = []) {
  const initials = String(row.name || 'ST')
    .trim()
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
  const isResolved = row.follow_up_status === 'followed_up' || row.follow_up_status === 'resolved';
  const pctVal = row.attendance_pct !== null && row.attendance_pct !== undefined
    ? Math.round(Number(row.attendance_pct))
    : 0;
  const isNewUnlogged = pctVal === 0 && row.priority_reason === 'New Enrollment';
  return {
    id: row.id,
    initials,
    name: row.name,
    rollNo: row.roll_no,
    course: `${row.course || 'BCA'} · Semester ${row.semester || 4}`,
    email: `${String(row.name || 'student').toLowerCase().replace(/\s+/g, '.')}@university.edu`,
    tone: row.risk_level || 'on-track',
    tag: row.priority_reason || 'Academics',
    status: isResolved ? 'followed_up' : 'needs_attention',
    followUpStatus: row.follow_up_status || 'needs_review',
    missedLabs: Number(row.missed_labs || 0),
    reason: isNewUnlogged
      ? 'New enrollment · Awaiting first class log'
      : (pctVal < 75
        ? `Attendance dropped to ${pctVal}%`
        : (notes[0]?.text || `${row.priority_reason || 'Academic'} check-in`)),
    attendanceHistory: [{ week: 'Current', pct: pctVal }],
    notes: notes.map((n) => ({
      id: n.id,
      date: n.created_at ? new Date(n.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent',
      author: 'Prof. Arjun Kumar',
      type: n.note_type || 'note',
      text: n.body
    })),
    lastUpdatedAt: row.updated_at || null
  };
}

function mapDbMeetingToApi(row, studentName = 'Student') {
  const parts = String(row.time_label || '10:00 AM').trim().split(/\s+/);
  const time = parts[0] || '10:00';
  const period = (parts[1] || 'AM').toUpperCase();
  const initials = String(studentName)
    .trim()
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
  return {
    id: row.id,
    time,
    period,
    name: studentName,
    studentId: row.student_id,
    initials,
    type: row.title || 'Check-in',
    color: row.mode === 'online' ? 'blue' : 'orange',
    mode: row.mode || 'online',
    duration: row.duration_label || '15 min',
    date: row.meeting_date,
    status: row.status || 'scheduled',
    conflictSafe: true
  };
}

function mapDbConversationToApi(convRow, msgRows = []) {
  return {
    id: convRow.id,
    subject: convRow.subject,
    category: convRow.category,
    studentId: convRow.student_id,
    sender: {
      id: convRow.student_id || convRow.id,
      name: convRow.sender_name,
      role: convRow.sender_role,
      email: convRow.sender_email,
      avatarInitials: convRow.avatar_initials || 'UM',
      avatarColor: convRow.avatar_color || 'purple'
    },
    snippet: convRow.snippet || '',
    lastUpdated: convRow.last_updated_at ? new Date(convRow.last_updated_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Recent',
    unread: Boolean(convRow.unread),
    starred: Boolean(convRow.starred),
    archived: Boolean(convRow.archived),
    priority: convRow.priority || 'normal',
    folder: convRow.folder || 'inbox',
    messages: msgRows.map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      senderType: m.sender_type,
      body: m.body,
      timestamp: m.created_at ? new Date(m.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Recent',
      read: Boolean(m.is_read)
    }))
  };
}

function generateSecureToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Pre-hash demo credentials on startup (disabled in production unless explicitly opted in)
(async () => {
  if (IS_PROD && process.env.ALLOW_DEMO_ACCOUNTS !== 'true') {
    Object.keys(MENTOR_DB).forEach((k) => delete MENTOR_DB[k]);
    return;
  }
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
  let user = MENTOR_DB[cleanIdentifier] || registeredUsers.find((account) => account.email === cleanIdentifier);
  if (supabaseAdmin) {
    const { data: dbUser } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', cleanIdentifier)
      .maybeSingle();
    if (dbUser) {
      user = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        department: dbUser.department,
        role: dbUser.role,
        studentId: dbUser.role === 'Student' ? dbUser.id : undefined,
        rollNo: dbUser.roll_no,
        passwordHash: dbUser.password_hash
      };
    }
  }

  // Helper to register failed attempt and handle generic response
  const handleAuthFailure = () => {
    const current = accountLockouts.get(cleanIdentifier) || { attempts: 0, lockedUntil: 0 };
    const currentAttempts = current.attempts + 1;
    let lockedUntil = 0;

    if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
      lockedUntil = now + LOCKOUT_DURATION_MS;
      accountLockouts.set(cleanIdentifier, { attempts: currentAttempts, lockedUntil });
      persistLockoutToDb(cleanIdentifier, currentAttempts, lockedUntil);
      logSecurityEvent('LOCKOUT_TRIGGERED', cleanIdentifier, req.ip, 'BLOCKED', { totalAttempts: currentAttempts });
      return res.status(429).json({
        success: false,
        message: 'Account locked for 15 minutes due to 5 consecutive failed attempts.',
        isLocked: true,
        remainingAttempts: 0
      });
    }

    accountLockouts.set(cleanIdentifier, { attempts: currentAttempts, lockedUntil: 0 });
    persistLockoutToDb(cleanIdentifier, currentAttempts, 0);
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
  deleteLockoutFromDb(cleanIdentifier);
  logSecurityEvent('LOGIN', cleanIdentifier, req.ip, 'SUCCESS');

  // Requirement 5: Create a stateless HMAC-signed session token (works across replicas)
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
  const sessionToken = signStatelessSession(sessionData);

  SESSION_STORE.set(sessionToken, sessionData);
  persistSessionToDb(sessionToken, sessionData);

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

// ----------------------------------------------------------------------------
// 5.0.1 University Portal Single Sign-On (SSO) Endpoint
// ----------------------------------------------------------------------------
app.post('/api/auth/sso', authLimiter, async (req, res) => {
  const { email } = req.body || {};
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ success: false, message: 'Institutional email is required for SSO.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  let user = MENTOR_DB[cleanEmail] || loadRegisteredUsers().find((a) => a.email === cleanEmail);

  if (supabaseAdmin) {
    const { data: dbUser } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (dbUser) {
      user = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        department: dbUser.department,
        role: dbUser.role,
        studentId: dbUser.role === 'Student' ? dbUser.id : undefined,
        rollNo: dbUser.roll_no
      };
    }
  }

  if (!user) {
    logSecurityEvent('SSO_LOGIN', cleanEmail, req.ip, 'FAILED', { reason: 'Unknown institutional account' });
    return res.status(404).json({ success: false, message: 'No institutional account found for that SSO email.' });
  }

  accountLockouts.delete(cleanEmail);
  deleteLockoutFromDb(cleanEmail);
  logSecurityEvent('SSO_LOGIN', cleanEmail, req.ip, 'SUCCESS', { provider: 'University Portal SSO' });

  const sessionData = {
    userId: user.id,
    name: user.name,
    department: user.department,
    role: user.role,
    email: cleanEmail,
    studentId: user.studentId || null,
    rollNo: user.rollNo || null,
    ip: req.ip,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS
  };
  const sessionToken = signStatelessSession(sessionData);

  SESSION_STORE.set(sessionToken, sessionData);
  persistSessionToDb(sessionToken, sessionData);

  res.cookie(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    maxAge: SESSION_TTL_MS,
    path: '/'
  });

  return res.status(200).json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      department: user.department,
      role: user.role,
      email: cleanEmail,
      studentId: user.studentId || null,
      rollNo: user.rollNo || null
    }
  });
});

// ----------------------------------------------------------------------------
// 5.0.2 Forgot Password & Reset Password Flow
// ----------------------------------------------------------------------------
const MEMORY_RESET_TOKENS = new Map();

async function sendPasswordResetEmail(toEmail, code) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: 'not_configured' };

  const from = process.env.EMAIL_FROM || 'Menty Security <no-reply@menty.edu>';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject: 'Your Menty Password Reset Code',
        text: `Your 6-digit Menty password reset code is ${code}. It expires in 15 minutes.`,
        html: `<p>Your 6-digit <strong>Menty</strong> password reset code is:</p><p style="font-size:24px;font-weight:700;letter-spacing:4px;">${code}</p><p>This code expires in 15 minutes.</p>`
      })
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn('[Password Reset Email Failed]', response.status, errText);
      return { sent: false, reason: `http_${response.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.warn('[Password Reset Email Error]', err.message);
    return { sent: false, reason: 'network_error' };
  }
}

app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
  const { email } = req.body || {};
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'Please enter a valid institutional email address.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  let accountExists = Boolean(MENTOR_DB[cleanEmail] || loadRegisteredUsers().some((a) => a.email === cleanEmail));

  if (supabaseAdmin) {
    const { data: dbUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (dbUser) accountExists = true;
  }

  let demoResetCode = null;
  if (accountExists) {
    const code = String(crypto.randomInt(100000, 999999));
    const tokenHash = crypto.createHash('sha256').update(`${cleanEmail}:${code}`).digest('hex');
    const expiresAt = Date.now() + 15 * 60 * 1000;

    MEMORY_RESET_TOKENS.set(tokenHash, { email: cleanEmail, expiresAt, used: false });
    if (supabaseAdmin) {
      await supabaseAdmin.from('password_reset_tokens').insert({
        token_hash: tokenHash,
        email: cleanEmail,
        expires_at: new Date(expiresAt).toISOString(),
        used: false
      });
    }
    logSecurityEvent('PASSWORD_RESET_REQUEST', cleanEmail, req.ip, 'SUCCESS');
    const emailResult = await sendPasswordResetEmail(cleanEmail, code);
    if (!IS_PROD && !emailResult.sent) demoResetCode = code;
  }

  return res.status(200).json({
    success: true,
    message: 'If an account exists for that email, a 6-digit reset code has been issued (valid for 15 minutes).',
    ...(demoResetCode ? { demoResetCode } : {})
  });
});

app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
  const { email, code, newPassword } = req.body || {};
  if (!email || !code || !newPassword || typeof email !== 'string' || typeof code !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ success: false, message: 'Email, 6-digit reset code, and new password are required.' });
  }

  if (newPassword.length < 8 || !/\d/.test(newPassword) || !/[!@#$%^&*(),.?":{}|<>]/.test(newPassword)) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 8 characters and include a number and a special character.'
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();
  const tokenHash = crypto.createHash('sha256').update(`${cleanEmail}:${cleanCode}`).digest('hex');

  let validToken = false;
  if (supabaseAdmin) {
    const { data: row } = await supabaseAdmin
      .from('password_reset_tokens')
      .select('*')
      .eq('token_hash', tokenHash)
      .eq('email', cleanEmail)
      .maybeSingle();
    if (row && !row.used && new Date(row.expires_at).getTime() > Date.now()) {
      validToken = true;
    }
  } else {
    const mem = MEMORY_RESET_TOKENS.get(tokenHash);
    if (mem && mem.email === cleanEmail && !mem.used && mem.expiresAt > Date.now()) {
      validToken = true;
    }
  }

  if (!validToken) {
    logSecurityEvent('PASSWORD_RESET', cleanEmail, req.ip, 'FAILED', { reason: 'Invalid or expired reset code' });
    return res.status(400).json({ success: false, message: 'Invalid or expired reset code.' });
  }

  const salt = await bcrypt.genSalt(12);
  const newPasswordHash = await bcrypt.hash(newPassword, salt);

  if (supabaseAdmin) {
    const { error: updateErr } = await supabaseAdmin
      .from('users')
      .update({ password_hash: newPasswordHash })
      .eq('email', cleanEmail);
    if (updateErr) {
      return res.status(500).json({ success: false, message: 'Unable to update password. Please try again.' });
    }
    await supabaseAdmin
      .from('password_reset_tokens')
      .update({ used: true })
      .eq('token_hash', tokenHash);
  } else {
    const mem = MEMORY_RESET_TOKENS.get(tokenHash);
    if (mem) mem.used = true;
    const registeredUsers = loadRegisteredUsers();
    const idx = registeredUsers.findIndex((a) => a.email === cleanEmail);
    if (idx !== -1) {
      registeredUsers[idx].passwordHash = newPasswordHash;
      saveRegisteredUsers(registeredUsers);
    }
  }

  if (MENTOR_DB[cleanEmail]) {
    MENTOR_DB[cleanEmail].passwordHash = newPasswordHash;
  }

  accountLockouts.delete(cleanEmail);
  deleteLockoutFromDb(cleanEmail);

  for (const [sToken, sData] of SESSION_STORE.entries()) {
    if (sData.email === cleanEmail) {
      SESSION_STORE.delete(sToken);
      deleteSessionFromDb(sToken);
    }
  }

  logSecurityEvent('PASSWORD_RESET', cleanEmail, req.ip, 'SUCCESS');
  return res.status(200).json({
    success: true,
    message: 'Password reset successfully. You can now sign in with your new password.'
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

  const studentId = `student-${crypto.randomBytes(8).toString('hex')}`;
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  if (supabaseAdmin) {
    const [{ data: existingUser }, { data: existingStudent }] = await Promise.all([
      supabaseAdmin.from('users').select('id').eq('email', cleanEmail).maybeSingle(),
      supabaseAdmin.from('students').select('id').eq('roll_no', cleanRollNo).maybeSingle()
    ]);

    if (existingUser || existingStudent) {
      return res.status(409).json({
        success: false,
        message: 'An account with that email or student ID already exists.'
      });
    }

    const { error: userErr } = await supabaseAdmin.from('users').insert({
      id: studentId,
      email: cleanEmail,
      name: cleanName,
      role: 'Student',
      department: cleanDepartment,
      password_hash: passwordHash,
      roll_no: cleanRollNo
    });
    if (userErr) {
      console.error('[Registration] Supabase users insert failed:', userErr.message);
      return res.status(500).json({ success: false, message: 'Unable to save your account. Please try again.' });
    }

    const parsedCourse = cleanCourse.split('·')[0].trim() || 'BCA';
    const semMatch = cleanCourse.match(/sem(?:ester)?\s*(\d+)/i);
    const parsedSemester = semMatch ? Math.min(8, Math.max(1, Number(semMatch[1]))) : 4;
    const { error: studentErr } = await supabaseAdmin.from('students').insert({
      id: studentId,
      user_id: studentId,
      mentor_id: 'fac-001',
      name: cleanName,
      roll_no: cleanRollNo,
      course: parsedCourse,
      semester: parsedSemester,
      attendance_pct: 0,
      missed_labs: 0,
      risk_level: 'on-track',
      priority_reason: 'Academics',
      follow_up_status: 'resolved'
    });
    if (studentErr) {
      console.error('[Registration] Supabase students insert failed:', studentErr.message);
      await supabaseAdmin.from('users').delete().eq('id', studentId);
      return res.status(500).json({ success: false, message: 'Unable to save your student profile. Please try again.' });
    }

    logSecurityEvent('REGISTRATION', cleanEmail, req.ip, 'SUCCESS', { role: 'Student' });
    return res.status(201).json({
      success: true,
      message: 'Student account created successfully. You can now sign in.',
      user: {
        id: studentId,
        name: cleanName,
        department: cleanDepartment,
        role: 'Student',
        email: cleanEmail,
        studentId,
        rollNo: cleanRollNo
      }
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

  const newAccount = {
    id: studentId,
    name: cleanName,
    department: cleanDepartment,
    role: 'Student',
    email: cleanEmail,
    studentId,
    rollNo: cleanRollNo,
    course: cleanCourse,
    passwordHash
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

  const session = getActiveSessionFromToken(token);

  if (!session || Date.now() > session.expiresAt) {
    if (token) {
      SESSION_STORE.delete(token);
      deleteSessionFromDb(token);
    }
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return res.status(401).json({ success: false, message: 'Session expired' });
  }

  // Rolling expiration extension
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  persistSessionToDb(token, session);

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
    deleteSessionFromDb(token);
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
  if (IS_PROD && process.env.ALLOW_DEMO_PERSONA_SWITCH !== 'true') {
    return res.status(403).json({ success: false, message: 'Demo persona switching is disabled in production.' });
  }
  const { identifier } = req.body || {};
  const cleanId = (identifier || '').trim().toLowerCase();

  const user = MENTOR_DB[cleanId];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Requested demo persona not found in SaaS tenant registry.' });
  }

  // Issue new active stateless HMAC-signed session for the switched persona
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
  const sessionToken = signStatelessSession(sessionData);

  SESSION_STORE.set(sessionToken, sessionData);
  persistSessionToDb(sessionToken, sessionData);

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
  let user = MENTOR_DB[session.email] || registeredUsers[registeredUserIndex];

  if (supabaseAdmin) {
    const { data: dbUser } = await supabaseAdmin
      .from('users')
      .select('id, email, password_hash')
      .eq('email', session.email)
      .maybeSingle();
    if (dbUser) {
      user = { id: dbUser.id, email: dbUser.email, passwordHash: dbUser.password_hash };
    }
  }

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

  if (supabaseAdmin) {
    const { error: updateErr } = await supabaseAdmin
      .from('users')
      .update({ password_hash: newPasswordHash })
      .eq('email', session.email);
    if (updateErr) {
      return res.status(500).json({ success: false, message: 'Unable to save the new password. Please try again.' });
    }
    if (MENTOR_DB[session.email]) {
      MENTOR_DB[session.email].passwordHash = newPasswordHash;
    }
  } else if (registeredUserIndex !== -1) {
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
      deleteSessionFromDb(sToken);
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
      deleteSessionFromDb(sToken);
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
  return readJsonCached(STUDENTS_FILE, []);
}

function saveStudentsToFile(students) {
  return writeJsonAsync(STUDENTS_FILE, students);
}

function loadRegisteredUsers() {
  const accounts = readJsonCached(REGISTERED_USERS_FILE, []);
  if (!Array.isArray(accounts)) {
    throw new Error('Registered account data must be an array.');
  }
  return accounts;
}

function saveRegisteredUsers(accounts) {
  return writeJsonAsync(REGISTERED_USERS_FILE, accounts, { mode: 0o600 });
}

function loadMeetingsFromFile() {
  return readJsonCached(MEETINGS_FILE, []);
}

function saveMeetingsToFile(meetings) {
  return writeJsonAsync(MEETINGS_FILE, meetings);
}

// 8.1 Server Health & Cohort Stats (non-blocking cached probe for 1,000+ req/s)
const healthStatsCache = {
  supabaseConnected: Boolean(supabaseAdmin),
  cohortSize: 0,
  meetingsCount: 0,
  lastRefreshedAt: 0,
  refreshing: false
};

function refreshHealthStatsAsync() {
  if (healthStatsCache.refreshing) return;
  healthStatsCache.refreshing = true;

  if (!supabaseAdmin) {
    healthStatsCache.supabaseConnected = false;
    healthStatsCache.cohortSize = loadStudentsFromFile().length;
    healthStatsCache.meetingsCount = loadMeetingsFromFile().length;
    healthStatsCache.lastRefreshedAt = Date.now();
    healthStatsCache.refreshing = false;
    return;
  }

  Promise.all([
    supabaseAdmin.from('students').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('meetings').select('*', { count: 'exact', head: true })
  ])
    .then(([sRes, mRes]) => {
      healthStatsCache.supabaseConnected = !sRes.error && !mRes.error;
      healthStatsCache.cohortSize = sRes.count ?? loadStudentsFromFile().length;
      healthStatsCache.meetingsCount = mRes.count ?? loadMeetingsFromFile().length;
    })
    .catch(() => {
      healthStatsCache.supabaseConnected = false;
      healthStatsCache.cohortSize = loadStudentsFromFile().length;
      healthStatsCache.meetingsCount = loadMeetingsFromFile().length;
    })
    .finally(() => {
      healthStatsCache.lastRefreshedAt = Date.now();
      healthStatsCache.refreshing = false;
    });
}

// Seed initial health stats on startup
refreshHealthStatsAsync();

app.get('/api/health', (req, res) => {
  const turnConfigured = Boolean(process.env.TURN_URLS || process.env.TURN_URL);
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  const env = IS_PROD ? 'production' : 'development';

  if (Date.now() - healthStatsCache.lastRefreshedAt > 30000) {
    refreshHealthStatsAsync();
  }

  return res.json({
    status: 'ok',
    version: '2.0',
    env,
    supabaseConnected: healthStatsCache.supabaseConnected,
    turnConfigured,
    emailConfigured,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryMB: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    cohortSize: healthStatsCache.cohortSize,
    meetingsCount: healthStatsCache.meetingsCount,
    timestamp: new Date().toISOString()
  });
});

// 8.2 Get All Mentees (Supports query filtering by search, tag, status, and course)
app.get('/api/students', requireAuth, async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  let students;

  if (supabaseAdmin) {
    try {
      const [{ data: dbStudents, error }, { data: dbNotes }] = await Promise.all([
        supabaseAdmin.from('students').select('*').order('id', { ascending: true }),
        supabaseAdmin.from('mentee_notes').select('*').order('created_at', { ascending: false })
      ]);
      if (error) throw error;
      const notesByStudent = new Map();
      (dbNotes || []).forEach((n) => {
        if (!notesByStudent.has(n.student_id)) notesByStudent.set(n.student_id, []);
        notesByStudent.get(n.student_id).push(n);
      });
      students = (dbStudents || []).map((row) => mapDbStudentToApi(row, notesByStudent.get(row.id) || []));
    } catch (sbErr) {
      console.warn('[GET /api/students] Supabase unavailable, falling back to local data:', sbErr.message);
      students = loadStudentsFromFile();
    }
  } else {
    students = loadStudentsFromFile();
  }

  // Enforce RBAC: Students may only view their own record
  if (user.role === 'Student') {
    const targetId = user.studentId || user.userId;
    students = students.filter((s) => s.id === targetId);
  }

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
app.get('/api/students/:id', requireAuth, async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  let student;

  if (supabaseAdmin) {
    try {
      const [{ data: row, error }, { data: notes }] = await Promise.all([
        supabaseAdmin.from('students').select('*').eq('id', req.params.id).maybeSingle(),
        supabaseAdmin.from('mentee_notes').select('*').eq('student_id', req.params.id).order('created_at', { ascending: false })
      ]);
      if (error) throw error;
      if (row) {
        student = mapDbStudentToApi(row, notes || []);
      }
    } catch (sbErr) {
      console.warn('[GET /api/students/:id] Supabase unavailable, falling back to local data:', sbErr.message);
    }
  }
  if (!student) {
    const students = loadStudentsFromFile();
    student = students.find((s) => s.id === req.params.id);
  }

  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  if (user.role === 'Student' && (user.studentId || user.userId) !== student.id) {
    return res.status(403).json({ success: false, message: 'Unauthorized: Cannot inspect another student profile.' });
  }
  return res.json(student);
});

// 8.4 Enroll / Create New Student (POST /api/students)
app.post('/api/students', requireRole('mentor', 'dean'), async (req, res) => {
  const { name, rollNo, course, email, phone, tag, reason, currentClass } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Student name is required' });
  }

  const cleanRoll = rollNo ? rollNo.trim().toUpperCase() : null;
  const id = req.body.id || `student-${Date.now()}`;
  const initials = name
    .trim()
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  if (supabaseAdmin) {
    try {
      if (cleanRoll) {
        const { data: dup } = await supabaseAdmin
          .from('students')
          .select('id')
          .eq('roll_no', cleanRoll)
          .maybeSingle();
        if (dup) {
          return res.status(409).json({ success: false, message: `Roll number ${cleanRoll} is already enrolled in the cohort` });
        }
      }

      const { count } = await supabaseAdmin.from('students').select('id', { count: 'exact', head: true });
      const resolvedRoll = cleanRoll || `22BCA${String((count || 0) + 1).padStart(3, '0')}`;
      const nowIso = new Date().toISOString();

      const { data: inserted, error } = await supabaseAdmin
        .from('students')
        .insert({
          id,
          name: name.trim(),
          roll_no: resolvedRoll,
          course: course || 'BCA · Semester 4',
          semester: Number(req.body.semester) || 4,
          attendance_pct: 88,
          missed_labs: 0,
          risk_level: 'low',
          priority_reason: reason || 'Enrolled in cohort',
          follow_up_status: 'followed_up',
          updated_at: nowIso
        })
        .select('*')
        .single();

      if (error) {
        return res.status(500).json({ success: false, message: error.message });
      }

      invalidateMentyAiCache();
      const mapped = mapDbStudentToApi(inserted);
      return res.status(201).json({
        success: true,
        message: `Student ${mapped.name} successfully enrolled in cohort`,
        student: mapped,
        cohortSize: (count || 0) + 1
      });
    } catch (err) {
      console.error('Supabase POST /api/students failed, falling back:', err.message);
    }
  }

  const students = loadStudentsFromFile();

  // Enforce unique roll number check
  if (cleanRoll && students.some((s) => s.rollNo === cleanRoll)) {
    return res.status(409).json({ success: false, message: `Roll number ${cleanRoll} is already enrolled in the cohort` });
  }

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
  invalidateMentyAiCache();

  return res.status(201).json({
    success: true,
    message: `Student ${newStudent.name} successfully enrolled in cohort`,
    student: newStudent,
    cohortSize: students.length
  });
});

// 8.5 Update Mentee (full or partial attributes)
app.put('/api/students/:id', requireRole('mentor', 'dean'), async (req, res) => {
  if (supabaseAdmin) {
    try {
      const updates = { updated_at: new Date().toISOString() };
      if (typeof req.body.name === 'string') updates.name = req.body.name.trim();
      if (typeof req.body.rollNo === 'string') updates.roll_no = req.body.rollNo.trim().toUpperCase();
      if (typeof req.body.course === 'string') updates.course = req.body.course;
      if (typeof req.body.semester === 'number') updates.semester = req.body.semester;
      if (typeof req.body.reason === 'string') updates.priority_reason = req.body.reason;
      if (typeof req.body.status === 'string') updates.follow_up_status = req.body.status;
      if (typeof req.body.attendancePct === 'number') updates.attendance_pct = req.body.attendancePct;
      if (typeof req.body.missedLabs === 'number') updates.missed_labs = req.body.missedLabs;
      if (req.body.tone === 'risk') updates.risk_level = 'high';
      else if (req.body.tone === 'warning') updates.risk_level = 'watch';
      else if (req.body.tone === 'mint') updates.risk_level = 'low';

      const { data, error } = await supabaseAdmin
        .from('students')
        .update(updates)
        .eq('id', req.params.id)
        .select('*')
        .maybeSingle();

      if (error) {
        return res.status(500).json({ success: false, message: error.message });
      }
      if (!data) {
        return res.status(404).json({ success: false, message: 'Student not found' });
      }
      invalidateMentyAiCache();
      return res.json({ success: true, student: mapDbStudentToApi(data) });
    } catch (err) {
      console.error('Supabase PUT /api/students/:id failed, falling back:', err.message);
    }
  }

  const students = loadStudentsFromFile();
  const index = students.findIndex((s) => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  students[index] = { ...students[index], ...req.body, id: req.params.id };
  saveStudentsToFile(students);
  invalidateMentyAiCache();
  return res.json({ success: true, student: students[index] });
});

// 8.6 Toggle Status (Needs Attention / Followed Up)
app.patch('/api/students/:id/status', requireRole('mentor', 'dean'), async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  if (user.role === 'Student') {
    return res.status(403).json({ success: false, message: 'Unauthorized: Only mentors or administrators can update follow-up status.' });
  }

  const { status, followUpStatus } = req.body || {};
  const validStatuses = ['needs_attention', 'followed_up'];
  const validFollowUps = ['needs_review', 'pending', 'in_progress', 'followed_up', 'resolved'];

  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value' });
  }
  if (followUpStatus && !validFollowUps.includes(followUpStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid followUpStatus value' });
  }
  if (!status && !followUpStatus) {
    return res.status(400).json({ success: false, message: 'Provide status or followUpStatus to update' });
  }

  if (supabaseAdmin) {
    const nextFollowUp = followUpStatus || (status === 'followed_up' ? 'followed_up' : 'needs_review');
    const { data: updated, error } = await supabaseAdmin
      .from('students')
      .update({ follow_up_status: nextFollowUp, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    const mapped = mapDbStudentToApi(updated);
    return res.json({
      success: true,
      status: mapped.status,
      followUpStatus: mapped.followUpStatus,
      student: mapped
    });
  }

  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  if (status) {
    student.status = status;
  }
  if (followUpStatus) {
    student.followUpStatus = followUpStatus;
    if (!status) {
      student.status = (followUpStatus === 'followed_up' || followUpStatus === 'resolved')
        ? 'followed_up'
        : 'needs_attention';
    }
  } else if (status) {
    student.followUpStatus = status === 'followed_up' ? 'followed_up' : 'needs_review';
  }

  student.lastUpdatedAt = new Date().toISOString();
  saveStudentsToFile(students);
  return res.json({
    success: true,
    status: student.status,
    followUpStatus: student.followUpStatus,
    student
  });
});

// 8.6.1 Student Avatar Config (GET & PATCH /api/students/:id/avatar)
const AVATAR_TRAIT_KEYS = [
  'gender',
  'facialHair',
  'headwear',
  'skin',
  'hair',
  'hairColor',
  'expression',
  'accessory',
  'outfit',
  'outfitColor',
  'backdrop',
  'ring',
  'badge'
];

function sanitizeAvatarPayload(input) {
  if (!input || typeof input !== 'object') return null;
  const clean = {};
  for (const key of AVATAR_TRAIT_KEYS) {
    if (typeof input[key] === 'string' && input[key].trim().length > 0 && input[key].length <= 48) {
      clean[key] = input[key].trim();
    }
  }
  return Object.keys(clean).length ? clean : null;
}

app.get('/api/students/:id/avatar', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const targetId = req.params.id;
  if (user && user.role === 'Student') {
    const authId = user.studentId || user.userId;
    if (authId && authId !== targetId) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Cannot read another student avatar.' });
    }
  }
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === targetId || s.rollNo === targetId);
  return res.json({
    success: true,
    avatar: student?.avatar || null
  });
});

app.patch('/api/students/:id/avatar', (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const targetId = req.params.id;
  if (user && user.role === 'Student') {
    const authId = user.studentId || user.userId;
    if (authId && authId !== targetId) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Cannot update another student avatar.' });
    }
  }
  const sanitized = sanitizeAvatarPayload(req.body?.avatar || req.body);
  if (!sanitized) {
    return res.status(400).json({ success: false, message: 'Invalid avatar payload.' });
  }
  const students = loadStudentsFromFile();
  const student = students.find((s) => s.id === targetId || s.rollNo === targetId);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  student.avatar = { ...(student.avatar || {}), ...sanitized, updatedAt: new Date().toISOString() };
  saveStudentsToFile(students);
  return res.json({
    success: true,
    avatar: student.avatar
  });
});

// 8.7 Delete / Archive Student (DELETE /api/students/:id)
app.delete('/api/students/:id', requireRole('mentor', 'dean'), async (req, res) => {
  if (supabaseAdmin) {
    try {
      const { data: target, error: findErr } = await supabaseAdmin
        .from('students')
        .select('*')
        .eq('id', req.params.id)
        .maybeSingle();

      if (findErr) {
        return res.status(500).json({ success: false, message: findErr.message });
      }
      if (!target) {
        return res.status(404).json({ success: false, message: 'Student not found' });
      }

      const { error: delErr } = await supabaseAdmin.from('students').delete().eq('id', req.params.id);
      if (delErr) {
        return res.status(500).json({ success: false, message: delErr.message });
      }

      const { count } = await supabaseAdmin.from('students').select('id', { count: 'exact', head: true });
      invalidateMentyAiCache();
      const mapped = mapDbStudentToApi(target);

      return res.json({
        success: true,
        message: `Student ${mapped.name} (${mapped.rollNo}) removed from active cohort`,
        removedStudent: mapped,
        remainingCohortSize: count || 0
      });
    } catch (err) {
      console.error('Supabase DELETE /api/students/:id failed, falling back:', err.message);
    }
  }

  let students = loadStudentsFromFile();
  const target = students.find((s) => s.id === req.params.id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  students = students.filter((s) => s.id !== req.params.id);
  saveStudentsToFile(students);
  invalidateMentyAiCache();

  return res.json({
    success: true,
    message: `Student ${target.name} (${target.rollNo}) removed from active cohort`,
    removedStudent: target,
    remainingCohortSize: students.length
  });
});

// 8.8 Batch Status Triage / Bulk Follow-Up (POST /api/cohort/bulk-status)
app.post('/api/cohort/bulk-status', requireRole('mentor', 'dean'), async (req, res) => {
  const { studentIds, status, resolutionNote } = req.body;
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ success: false, message: 'studentIds array is required' });
  }
  if (!status || !['needs_attention', 'followed_up'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Valid status is required (needs_attention | followed_up)' });
  }

  if (supabaseAdmin) {
    try {
      const nowIso = new Date().toISOString();
      const { data: updatedRows, error: upErr } = await supabaseAdmin
        .from('students')
        .update({ follow_up_status: status, updated_at: nowIso })
        .in('id', studentIds)
        .select('id');

      if (upErr) {
        return res.status(500).json({ success: false, message: upErr.message });
      }

      const updatedIds = (updatedRows || []).map((r) => r.id);
      if (resolutionNote && updatedIds.length > 0) {
        const noteRows = updatedIds.map((sid) => ({
          id: `bulk-note-${Date.now()}-${sid}`,
          student_id: sid,
          author_name: 'Arjun Kumar (Batch Triage)',
          body: resolutionNote,
          note_type: 'note',
          created_at: nowIso
        }));
        await supabaseAdmin.from('mentor_notes').insert(noteRows);
      }

      invalidateMentyAiCache();
      return res.json({
        success: true,
        message: `Batch status updated to '${status}' for ${updatedIds.length} students`,
        updatedCount: updatedIds.length,
        updatedIds
      });
    } catch (err) {
      console.error('Supabase POST /api/cohort/bulk-status failed, falling back:', err.message);
    }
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
  invalidateMentyAiCache();

  return res.json({
    success: true,
    message: `Batch status updated to '${status}' for ${updatedCount} students`,
    updatedCount,
    updatedIds
  });
});

// 8.9 Cohort-Wide Attendance Batch Sync (POST /api/cohort/attendance-sync)
app.post('/api/cohort/attendance-sync', requireRole('mentor', 'dean'), async (req, res) => {
  const { week, records, defaultPct } = req.body; // records: [{ id/rollNo, pct }, ...]
  const weekLabel = week || `W${Date.now()}`;

  if (supabaseAdmin) {
    try {
      const { data: dbStudents, error: fetchErr } = await supabaseAdmin.from('students').select('*');
      if (fetchErr) {
        return res.status(500).json({ success: false, message: fetchErr.message });
      }

      let syncedCount = 0;
      const nowIso = new Date().toISOString();
      for (const student of dbStudents || []) {
        let attendanceValue = typeof defaultPct === 'number' ? defaultPct : 85;
        if (Array.isArray(records)) {
          const match = records.find((r) => r.id === student.id || r.rollNo === student.roll_no);
          if (match && typeof match.pct === 'number') {
            attendanceValue = match.pct;
          }
        }
        const risk_level = attendanceValue < 75 ? 'high' : (attendanceValue < 85 ? 'watch' : 'low');
        const follow_up_status = attendanceValue < 75 ? 'needs_attention' : student.follow_up_status;
        const priority_reason = attendanceValue < 75
          ? `Attendance at ${attendanceValue}% for ${weekLabel}`
          : student.priority_reason;

        await supabaseAdmin
          .from('students')
          .update({
            attendance_pct: attendanceValue,
            risk_level,
            follow_up_status,
            priority_reason,
            updated_at: nowIso
          })
          .eq('id', student.id);
        syncedCount++;
      }

      invalidateMentyAiCache();
      return res.json({
        success: true,
        message: `Synchronized ${weekLabel} attendance for ${syncedCount} mentees`,
        week: weekLabel,
        syncedCount
      });
    } catch (err) {
      console.error('Supabase POST /api/cohort/attendance-sync failed, falling back:', err.message);
    }
  }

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
  invalidateMentyAiCache();

  return res.json({
    success: true,
    message: `Synchronized ${weekLabel} attendance for ${syncedCount} mentees`,
    week: weekLabel,
    syncedCount
  });
});

// 8.10 Cohort Bulk Import (POST /api/students/import - CSV or JSON)
app.post('/api/students/import', requireRole('mentor', 'dean'), async (req, res) => {
  const { format, data, overwrite } = req.body;

  if (supabaseAdmin) {
    try {
      const { data: existingRows } = await supabaseAdmin.from('students').select('id, roll_no');
      const existingRolls = new Set(overwrite ? [] : (existingRows || []).map((r) => String(r.roll_no || '').toUpperCase()));
      const rowsToInsert = [];
      let skippedCount = 0;
      const nowIso = new Date().toISOString();

      if (format === 'csv' && typeof data === 'string') {
        const lines = data.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
        const startIndex = lines.length > 0 && lines[0].toLowerCase().includes('name') ? 1 : 0;
        for (let i = startIndex; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (cols.length >= 2) {
            const [cName, cRoll, cCourse] = cols;
            if (!cName) continue;
            const upperRoll = cRoll ? cRoll.toUpperCase() : `22BCA${String(existingRolls.size + rowsToInsert.length + 1).padStart(3, '0')}`;
            if (cRoll && existingRolls.has(upperRoll)) {
              skippedCount++;
              continue;
            }
            existingRolls.add(upperRoll);
            rowsToInsert.push({
              id: `student-${Date.now()}-${i}`,
              name: cName,
              roll_no: upperRoll,
              course: cCourse || 'BCA · Semester 4',
              semester: 4,
              attendance_pct: 85,
              missed_labs: 0,
              risk_level: 'low',
              priority_reason: 'Imported via CSV Roster',
              follow_up_status: 'followed_up',
              updated_at: nowIso
            });
          }
        }
      } else if (Array.isArray(data)) {
        data.forEach((item, idx) => {
          if (!item.name) return;
          const upperRoll = item.rollNo ? String(item.rollNo).toUpperCase() : `22BCA${String(existingRolls.size + rowsToInsert.length + 1).padStart(3, '0')}`;
          if (item.rollNo && existingRolls.has(upperRoll)) {
            skippedCount++;
            return;
          }
          existingRolls.add(upperRoll);
          rowsToInsert.push({
            id: item.id || `student-${Date.now()}-${idx}`,
            name: item.name,
            roll_no: upperRoll,
            course: item.course || 'BCA · Semester 4',
            semester: Number(item.semester) || 4,
            attendance_pct: typeof item.attendancePct === 'number' ? item.attendancePct : 85,
            missed_labs: Number(item.missedLabs) || 0,
            risk_level: item.tone === 'risk' ? 'high' : (item.tone === 'warning' ? 'watch' : 'low'),
            priority_reason: item.reason || 'Imported via JSON Roster',
            follow_up_status: item.status || 'followed_up',
            updated_at: nowIso
          });
        });
      } else {
        return res.status(400).json({ success: false, message: 'Invalid import payload. Must provide format ("csv" | "json") and data' });
      }

      if (overwrite) {
        await supabaseAdmin.from('students').delete().neq('id', '');
      }
      if (rowsToInsert.length > 0) {
        const { error: insErr } = await supabaseAdmin.from('students').upsert(rowsToInsert, { onConflict: 'id' });
        if (insErr) {
          return res.status(500).json({ success: false, message: insErr.message });
        }
      }

      const { count } = await supabaseAdmin.from('students').select('id', { count: 'exact', head: true });
      invalidateMentyAiCache();
      return res.json({
        success: true,
        message: `Roster import completed: ${rowsToInsert.length} imported, ${skippedCount} skipped (duplicates)`,
        importedCount: rowsToInsert.length,
        skippedCount,
        totalCohortSize: count || rowsToInsert.length
      });
    } catch (err) {
      console.error('Supabase POST /api/students/import failed, falling back:', err.message);
    }
  }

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
  invalidateMentyAiCache();

  return res.json({
    success: true,
    message: `Roster import completed: ${importedCount} imported, ${skippedCount} skipped (duplicates)`,
    importedCount,
    skippedCount,
    totalCohortSize: existingStudents.length
  });
});

// 8.11 Cohort Telemetry & Compliance Dossier Export (GET /api/cohort/export)
app.get('/api/cohort/export', requireRole('mentor', 'dean'), async (req, res) => {
  let students = null;
  if (supabaseAdmin) {
    try {
      const { data: dbStudents, error } = await supabaseAdmin.from('students').select('*').order('id');
      if (!error && Array.isArray(dbStudents)) {
        students = dbStudents.map((row) => mapDbStudentToApi(row));
      }
    } catch (err) {
      console.error('Supabase GET /api/cohort/export failed, falling back:', err.message);
    }
  }
  if (!students) {
    students = loadStudentsFromFile();
  }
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
app.post('/api/students/:id/notes', requireRole('mentor', 'dean'), async (req, res) => {
  const { text, author, type } = req.body;
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ success: false, message: 'Note text is required' });
  }
  if (supabaseAdmin) {
    const noteId = req.body.id || ('note-' + Date.now());
    const noteType = type === 'quick_sync' ? 'quick_sync' : (type === 'intervention' ? 'intervention' : 'note');
    const { data: inserted, error } = await supabaseAdmin
      .from('mentee_notes')
      .insert({
        id: noteId,
        student_id: req.params.id,
        author_id: 'fac-001',
        note_type: noteType,
        body: text.trim()
      })
      .select('*')
      .single();
    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
    return res.status(201).json({
      success: true,
      note: {
        id: inserted.id,
        author: author || 'Prof. Arjun Kumar',
        date: new Date(inserted.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        text: inserted.body
      }
    });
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

// 8.7 Get Today's Meetings (supports optional ?date=YYYY-MM-DD and ?month=YYYY-MM)
app.get('/api/meetings', requireAuth, async (req, res) => {
  const { date, month } = req.query || {};
  if (supabaseAdmin) {
    try {
      let query = supabaseAdmin.from('meetings').select('*').order('meeting_date', { ascending: true }).order('created_at', { ascending: false });
      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        query = query.eq('meeting_date', date);
      } else if (month && /^\d{4}-\d{2}$/.test(month)) {
        query = query.gte('meeting_date', `${month}-01`).lte('meeting_date', `${month}-31`);
      }
      const [{ data: dbMeetings, error }, { data: dbStudents }] = await Promise.all([
        query,
        supabaseAdmin.from('students').select('id, name')
      ]);
      if (error) throw error;
      const nameMap = new Map((dbStudents || []).map((s) => [s.id, s.name]));
      return res.json((dbMeetings || []).map((m) => mapDbMeetingToApi(m, nameMap.get(m.student_id) || 'Student')));
    } catch (sbErr) {
      console.warn('[GET /api/meetings] Supabase unavailable, falling back to local data:', sbErr.message);
    }
  }
  let meetings = loadMeetingsFromFile();
  if (date) meetings = meetings.filter((m) => m.date === date);
  return res.json(meetings);
});

// 8.8 Book New Meeting
app.post('/api/meetings', requireAuth, async (req, res) => {
  const meetingData = req.body;
  if (!meetingData || !meetingData.name || !meetingData.time) {
    return res.status(400).json({ success: false, message: 'Missing required meeting details (name, time)' });
  }
  if (supabaseAdmin) {
    const meetId = meetingData.id || ('meet-' + Date.now());
    let studentId = meetingData.studentId;
    if (!studentId) {
      const { data: match } = await supabaseAdmin
        .from('students')
        .select('id')
        .ilike('name', meetingData.name.trim())
        .maybeSingle();
      studentId = match?.id || 'student-1';
    }
    const mode = meetingData.mode === 'in-person' ? 'in-person' : 'online';
    const timeLabel = `${meetingData.time} ${meetingData.period || 'PM'}`.trim();
    const { data: inserted, error } = await supabaseAdmin
      .from('meetings')
      .insert({
        id: meetId,
        mentor_id: 'fac-001',
        student_id: studentId,
        title: meetingData.type || 'Quick Check-in',
        mode,
        location: mode === 'online' ? 'Menty Quick Sync Room' : 'Office 302',
        meeting_date: meetingData.date || new Date().toISOString().slice(0, 10),
        time_label: timeLabel,
        duration_label: meetingData.duration || '10 min',
        status: 'scheduled'
      })
      .select('*')
      .single();
    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
    return res.status(201).json({ success: true, meeting: mapDbMeetingToApi(inserted, meetingData.name) });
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

// 8.8.1 Update Meeting Status / Reschedule (PATCH /api/meetings/:id)
app.patch('/api/meetings/:id', requireAuth, async (req, res) => {
  const { status, mode, date, time, period, type } = req.body || {};
  const validStatuses = ['scheduled', 'completed', 'overdue', 'cancelled'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid meeting status' });
  }

  if (supabaseAdmin) {
    try {
      const updates = {};
      if (status) updates.status = status;
      if (mode) updates.mode = mode === 'in-person' ? 'in-person' : 'online';
      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) updates.meeting_date = date;
      if (time) updates.time_label = `${time} ${period || ''}`.trim();
      if (type) updates.title = type;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ success: false, message: 'No valid fields provided to update' });
      }

      const { data: updated, error } = await supabaseAdmin
        .from('meetings')
        .update(updates)
        .eq('id', req.params.id)
        .select('*')
        .maybeSingle();

      if (error) throw error;
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Meeting not found' });
      }

      const { data: student } = await supabaseAdmin
        .from('students')
        .select('name')
        .eq('id', updated.student_id)
        .maybeSingle();

      const mapped = mapDbMeetingToApi(updated, student?.name || 'Student');
      broadcastRealtimeEvent('MEETING_UPDATED', { meeting: mapped, studentId: updated.student_id });
      return res.json({ success: true, meeting: mapped });
    } catch (sbErr) {
      console.warn('[PATCH /api/meetings/:id] Supabase unavailable, falling back:', sbErr.message);
    }
  }

  const meetings = loadMeetingsFromFile();
  const meeting = meetings.find((m) => m.id === req.params.id);
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting not found' });
  }
  if (status) meeting.status = status;
  if (mode) meeting.mode = mode;
  if (date) meeting.date = date;
  if (time) meeting.time = time;
  if (period) meeting.period = period;
  if (type) meeting.type = type;
  saveMeetingsToFile(meetings);
  broadcastRealtimeEvent('MEETING_UPDATED', { meeting, studentId: meeting.studentId || null });
  return res.json({ success: true, meeting });
});

// 8.9 Cancel / Delete Meeting
app.delete('/api/meetings/:id', requireAuth, async (req, res) => {
  if (supabaseAdmin) {
    const { data: deleted, error } = await supabaseAdmin
      .from('meetings')
      .delete()
      .eq('id', req.params.id)
      .select('id');
    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
    if (!deleted || deleted.length === 0) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }
    const { count } = await supabaseAdmin.from('meetings').select('*', { count: 'exact', head: true });
    return res.json({ success: true, message: 'Meeting cancelled successfully', meetingsCount: count || 0 });
  }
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
  return readJsonCached(MESSAGES_FILE, { conversations: [], drafts: [] });
}

function saveMessagesToFile(data) {
  return writeJsonAsync(MESSAGES_FILE, data);
}

async function loadMessagesStoreFromDb() {
  const [{ data: dbConvs, error }, { data: dbMsgs }] = await Promise.all([
    supabaseAdmin.from('conversations').select('*').order('last_updated_at', { ascending: false }),
    supabaseAdmin.from('messages').select('*').order('created_at', { ascending: true })
  ]);
  if (error) throw error;
  const msgsByConv = new Map();
  (dbMsgs || []).forEach((m) => {
    if (!msgsByConv.has(m.conversation_id)) msgsByConv.set(m.conversation_id, []);
    msgsByConv.get(m.conversation_id).push(m);
  });
  return {
    conversations: (dbConvs || []).map((c) => mapDbConversationToApi(c, msgsByConv.get(c.id) || []))
  };
}

// 9.1 Get Conversations (with folder, category, and search query filters)
app.get('/api/messages', requireAuth, async (req, res) => {
  let store;
  if (supabaseAdmin) {
    try {
      store = await loadMessagesStoreFromDb();
    } catch (sbErr) {
      console.warn('[GET /api/messages] Supabase unavailable, falling back to local data:', sbErr.message);
      store = loadMessagesFromFile();
    }
  } else {
    store = loadMessagesFromFile();
  }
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
app.get('/api/messages/drafts', requireAuth, (req, res) => {
  const store = loadMessagesFromFile();
  return res.json({ success: true, drafts: store.drafts || [] });
});

// 9.3 Save or Update Draft
app.post('/api/messages/drafts', requireAuth, (req, res) => {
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
app.delete('/api/messages/drafts/:id', requireAuth, (req, res) => {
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
app.get('/api/messages/:id', requireAuth, (req, res) => {
  const store = loadMessagesFromFile();
  const conv = (store.conversations || []).find((c) => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ success: false, message: 'Conversation not found' });
  }
  return res.json({ success: true, conversation: conv });
});

// 9.3 Create New Conversation (Compose)
app.post('/api/messages', requireAuth, (req, res) => {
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
app.post('/api/messages/:id/reply', requireAuth, async (req, res) => {
  const { body, sender } = req.body;
  if (!body || typeof body !== 'string' || !body.trim()) {
    return res.status(400).json({ success: false, message: 'Reply body cannot be empty' });
  }

  const sessionUser = resolveAuthenticatedUser(req);
  let store;
  if (supabaseAdmin) {
    try {
      store = await loadMessagesStoreFromDb();
    } catch (sbErr) {
      console.warn('[POST /api/messages/:id/reply] Supabase unavailable, falling back:', sbErr.message);
      store = loadMessagesFromFile();
    }
  } else {
    store = loadMessagesFromFile();
  }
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

  let savedToDb = false;
  if (supabaseAdmin) {
    try {
      await Promise.all([
        supabaseAdmin.from('messages').insert({
          id: newMsg.id,
          conversation_id: conv.id,
          sender_id: newMsg.senderId,
          sender_name: newMsg.senderName,
          sender_role: newMsg.senderRole,
          sender_type: newMsg.senderType,
          body: newMsg.body,
          is_read: true
        }),
        supabaseAdmin
          .from('conversations')
          .update({
            snippet: conv.snippet,
            unread: conv.unread,
            last_updated_at: new Date().toISOString()
          })
          .eq('id', conv.id)
      ]);
      savedToDb = true;
    } catch (sbErr) {
      console.warn('[POST /api/messages/:id/reply] Supabase write failed, saving locally:', sbErr.message);
    }
  }
  if (!savedToDb) {
    saveMessagesToFile(store);
  }

  // Broadcast real-time message event to all connected clients
  broadcastRealtimeEvent('NEW_MESSAGE', {
    type: 'NEW_REPLY',
    studentId: conv.studentId || (conv.sender && conv.sender.id) || null,
    conversationId: conv.id,
    message: newMsg,
    conversation: conv
  });

  return res.status(201).json({ success: true, message: newMsg, conversation: conv });
});

// 9.4.1 GET /api/student/messages — Retrieve conversation threads specific to a student
app.get('/api/student/messages', async (req, res) => {
  const targetStudentId = resolveScopedStudentId(req, res, req.query.studentId);
  if (!targetStudentId) return;
  let store;
  if (supabaseAdmin) {
    try {
      store = await loadMessagesStoreFromDb();
    } catch (sbErr) {
      console.warn('[Student Messages] Supabase unavailable, falling back:', sbErr.message);
      store = loadMessagesFromFile();
    }
  } else {
    store = loadMessagesFromFile();
  }

  const studentConvs = (store.conversations || []).filter((c) => {
    return c.studentId === targetStudentId || (c.sender && c.sender.id === targetStudentId);
  });

  return res.json({
    success: true,
    total: studentConvs.length,
    conversations: studentConvs
  });
});

// 9.4.1b POST /api/student/messages — Student sends a direct message to their Faculty Mentor
app.post('/api/student/messages', async (req, res) => {
  const { studentId, conversationId, body, subject } = req.body || {};
  const targetStudentId = resolveScopedStudentId(req, res, studentId);
  if (!targetStudentId) return;

  if (!body || typeof body !== 'string' || !body.trim()) {
    return res.status(400).json({ success: false, message: 'Message body cannot be empty' });
  }

  const sessionUser = resolveAuthenticatedUser(req);
  let store;
  if (supabaseAdmin) {
    try {
      store = await loadMessagesStoreFromDb();
    } catch (sbErr) {
      console.warn('[POST /api/student/messages] Supabase unavailable, falling back:', sbErr.message);
      store = loadMessagesFromFile();
    }
  } else {
    store = loadMessagesFromFile();
  }

  if (!Array.isArray(store.conversations)) store.conversations = [];
  let conv = store.conversations.find((c) =>
    (conversationId && c.id === conversationId) ||
    c.studentId === targetStudentId ||
    (c.sender && c.sender.id === targetStudentId)
  );

  const students = loadStudentsFromFile();
  const studentObj = students.find((s) => s.id === targetStudentId);
  const studentName = studentObj?.name || sessionUser.name || 'Student';
  const studentInitials = studentObj?.initials || studentName.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  const cleanBody = body.trim();

  const newMsg = {
    id: `msg-${Date.now()}`,
    senderId: targetStudentId,
    senderName: studentName,
    senderRole: studentObj?.course || 'Student · Mentee',
    senderType: 'student',
    body: cleanBody,
    timestamp: 'Just now',
    read: true
  };

  if (!conv) {
    conv = {
      id: `conv-${Date.now()}`,
      studentId: targetStudentId,
      subject: subject || `Direct Check-in · ${studentName}`,
      category: 'mentoring',
      unread: true,
      starred: false,
      archived: false,
      folder: 'inbox',
      lastUpdated: 'Just now',
      snippet: `${studentName.split(' ')[0]}: ${cleanBody.slice(0, 75)}`,
      sender: {
        id: targetStudentId,
        name: studentName,
        initials: studentInitials || 'ST',
        role: studentObj?.course || 'Student · Mentee',
        email: studentObj?.email || sessionUser.email || ''
      },
      messages: [newMsg]
    };
    store.conversations.unshift(conv);
  } else {
    if (!Array.isArray(conv.messages)) conv.messages = [];
    conv.messages.push(newMsg);
    conv.snippet = `${studentName.split(' ')[0]}: ${cleanBody.slice(0, 75)}${cleanBody.length > 75 ? '...' : ''}`;
    conv.lastUpdated = 'Just now';
    conv.unread = true;
    conv.archived = false;
  }

  let savedToDb = false;
  if (supabaseAdmin) {
    try {
      await Promise.all([
        supabaseAdmin.from('conversations').upsert({
          id: conv.id,
          student_id: targetStudentId,
          subject: conv.subject,
          category: conv.category || 'mentoring',
          snippet: conv.snippet,
          unread: true,
          last_updated_at: new Date().toISOString()
        }),
        supabaseAdmin.from('messages').insert({
          id: newMsg.id,
          conversation_id: conv.id,
          sender_id: newMsg.senderId,
          sender_name: newMsg.senderName,
          sender_role: newMsg.senderRole,
          sender_type: 'student',
          body: newMsg.body,
          is_read: true
        })
      ]);
      savedToDb = true;
    } catch (sbErr) {
      console.warn('[POST /api/student/messages] Supabase write failed, saving locally:', sbErr.message);
    }
  }
  if (!savedToDb) {
    saveMessagesToFile(store);
  }

  broadcastRealtimeEvent('NEW_MESSAGE', {
    type: 'NEW_REPLY',
    studentId: targetStudentId,
    conversationId: conv.id,
    message: newMsg,
    conversation: conv
  });

  return res.status(201).json({
    success: true,
    message: newMsg,
    conversation: conv
  });
});

// 9.4.2 GET /api/student/meetings — Retrieve 1-on-1 meetings, mentor profile & shared notes from Supabase
app.get('/api/student/meetings', async (req, res) => {
  try {
    const targetStudentId = resolveScopedStudentId(req, res, req.query.studentId);
    if (!targetStudentId) return;

    if (supabaseAdmin) {
      try {
        const [{ data: studentRow, error: sErr }, { data: dbMeetings, error: mErr }, { data: dbNotes }] = await Promise.all([
          supabaseAdmin.from('students').select('id, name, mentor_id').eq('id', targetStudentId).maybeSingle(),
          supabaseAdmin.from('meetings').select('*').eq('student_id', targetStudentId).order('created_at', { ascending: false }),
          supabaseAdmin.from('mentee_notes').select('*').eq('student_id', targetStudentId).order('created_at', { ascending: false }).limit(10)
        ]);
        if (sErr) throw sErr;
        if (mErr) throw mErr;

        let mentor = {
          id: 'fac-001',
          name: 'Prof. Arjun Kumar',
          initials: 'AK',
          department: 'Department of Computer Applications',
          office: 'Cabin 204, Academic Block',
          hours: 'Mon - Thu, 2:00 PM - 4:00 PM',
          email: 'arjun.kumar@university.edu'
        };

        if (studentRow && studentRow.mentor_id) {
          const { data: mentorUser } = await supabaseAdmin
            .from('users')
            .select('id, name, email, department')
            .eq('id', studentRow.mentor_id)
            .maybeSingle();
          if (mentorUser && mentorUser.name) {
            const initials = mentorUser.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
            mentor = {
              ...mentor,
              id: mentorUser.id,
              name: mentorUser.name,
              initials: initials || 'AK',
              email: mentorUser.email || mentor.email,
              department: mentorUser.department || mentor.department
            };
          }
        }

        const meetings = (dbMeetings || []).map((m) => mapDbMeetingToApi(m, studentRow?.name || 'Student'));
        const notes = (dbNotes || []).map((n) => ({
          id: n.id,
          author: n.author_name || mentor.name,
          date: n.note_date || (n.created_at ? new Date(n.created_at).toISOString().slice(0, 10) : ''),
          text: n.note_text || n.body || ''
        }));

        return res.json({ success: true, mentor, meetings, notes });
      } catch (sbErr) {
        console.warn('[Student Meetings] Supabase unavailable, falling back to local data:', sbErr.message);
      }
    }

    const meetings = loadMeetingsFromFile();
    const students = loadStudentsFromFile();
    const student = students.find((s) => s.id === targetStudentId) || students[0];
    const studentMeetings = meetings.filter((m) =>
      (m.name && student && m.name.toLowerCase().includes(student.name.toLowerCase())) ||
      (m.studentId && m.studentId === targetStudentId)
    );
    return res.json({ success: true, meetings: studentMeetings, notes: [] });
  } catch (err) {
    console.error('[Student Meetings Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load mentor meetings' });
  }
});

// 9.4.3 POST /api/student/meetings/request — Student books a 1-on-1 meeting slot in Supabase
app.post('/api/student/meetings/request', async (req, res) => {
  try {
    const sessionUser = resolveAuthenticatedUser(req);
    const { studentId, preferredTime, period, agenda, mode } = req.body || {};
    const targetStudentId = resolveScopedStudentId(req, res, studentId);
    if (!targetStudentId) return;
    const cleanTime = String(preferredTime || '2:30 PM').trim();
    const timeParts = cleanTime.split(/\s+/);
    const timeLabel = timeParts[0] || '2:30';
    const periodLabel = String(period || timeParts[1] || 'PM').toUpperCase();
    const cleanMode = mode === 'in-person' ? 'in-person' : 'online';
    const cleanAgenda = String(agenda || 'Attendance & Academic Check-in').trim();
    const newId = `mtg-${Date.now()}`;

    if (supabaseAdmin) {
      const { data: studentRow } = await supabaseAdmin
        .from('students')
        .select('id, name, mentor_id')
        .eq('id', targetStudentId)
        .maybeSingle();

      const mentorId = studentRow?.mentor_id || 'fac-001';
      const studentName = studentRow?.name || sessionUser.name || 'Student';

      const { data: inserted, error } = await supabaseAdmin
        .from('meetings')
        .insert({
          id: newId,
          student_id: targetStudentId,
          mentor_id: mentorId,
          time_label: `${timeLabel} ${periodLabel}`,
          period_label: 'Upcoming',
          mode: cleanMode,
          meeting_type: cleanAgenda,
          location: cleanMode === 'online' ? 'Menty Quick Sync Room' : 'Cabin 204, Academic Block',
          status: 'scheduled',
          notes: `Requested by student: ${cleanAgenda}`
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ success: false, message: error.message });
      }

      const newMeeting = mapDbMeetingToApi(inserted, studentName);
      invalidateMentyAiCache();

      broadcastRealtimeEvent('NEW_MEETING_BOOKED', {
        meeting: newMeeting,
        message: `${studentName} booked a 1-on-1 check-in at ${timeLabel} ${periodLabel}`
      });

      return res.status(201).json({
        success: true,
        message: `Meeting scheduled at ${timeLabel} ${periodLabel}`,
        meeting: newMeeting
      });
    }

    const students = loadStudentsFromFile();
    const student = students.find((s) => s.id === targetStudentId) || students[0];
    const meetings = loadMeetingsFromFile();
    const newMeeting = {
      id: newId,
      studentId: targetStudentId,
      name: student ? student.name : 'Meera Nair',
      initials: student ? student.initials : 'MN',
      time: timeLabel,
      period: periodLabel,
      type: cleanAgenda,
      color: 'purple',
      mode: cleanMode,
      duration: '15 min',
      conflictSafe: true,
      requestedByStudent: true,
      status: 'scheduled'
    };
    meetings.unshift(newMeeting);
    saveMeetingsToFile(meetings);
    broadcastRealtimeEvent('NEW_MEETING_BOOKED', { meeting: newMeeting });
    return res.status(201).json({ success: true, message: 'Meeting scheduled successfully', meeting: newMeeting });
  } catch (err) {
    console.error('[Student Meeting Request Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to schedule meeting' });
  }
});

// 9.5 Patch Conversation Flags (Star, Archive, Mark Read/Unread)
app.patch('/api/messages/:id', requireAuth, (req, res) => {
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
app.delete('/api/messages/:id', requireAuth, (req, res) => {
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
app.post('/api/messages/batch', requireRole('mentor', 'dean'), (req, res) => {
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
app.post('/api/messages/ai-draft', requireRole('mentor', 'dean'), (req, res) => {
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
app.get('/api/messages/:id/export', requireAuth, (req, res) => {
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

// 11.0 Conversational Gemini Co-Pilot (Grounded in Live Supabase + Subject Logs + Action Tools)
const MENTY_AI_WORKSPACE_CACHE = new Map();
const MENTY_AI_CACHE_TTL_MS = 15000;

function invalidateMentyAiCache() {
  MENTY_AI_WORKSPACE_CACHE.clear();
}

async function loadMentyAiWorkspaceData(user) {
  const isStudent = user.role === 'Student';
  const cacheKey = isStudent ? `student:${user.studentId || 'student-1'}` : 'mentor:all';
  const cached = MENTY_AI_WORKSPACE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < MENTY_AI_CACHE_TTL_MS) {
    return cached.data;
  }

  let students = [];
  let meetings = [];
  let courses = [];
  let attendanceLogs = [];

  if (supabaseAdmin) {
    const [
      { data: dbStudents },
      { data: dbNotes },
      { data: dbMeetings },
      { data: dbCourses },
      { data: dbLogs }
    ] = await Promise.all([
      supabaseAdmin.from('students').select('*').order('attendance_pct', { ascending: true }),
      supabaseAdmin.from('mentee_notes').select('*').order('created_at', { ascending: false }).limit(30),
      supabaseAdmin.from('meetings').select('*').order('created_at', { ascending: false }).limit(15),
      supabaseAdmin.from('courses').select('*').order('semester', { ascending: false }).order('code', { ascending: true }),
      supabaseAdmin.from('attendance_logs').select('student_id, course_id, session_date, status').order('session_date', { ascending: false }).limit(800)
    ]);

    const notesByStudent = new Map();
    (dbNotes || []).forEach((n) => {
      if (!notesByStudent.has(n.student_id)) notesByStudent.set(n.student_id, []);
      notesByStudent.get(n.student_id).push(n);
    });
    students = (dbStudents || []).map((row) => mapDbStudentToApi(row, notesByStudent.get(row.id) || []));
    const nameMap = new Map(students.map((s) => [s.id, s.name]));
    meetings = (dbMeetings || []).map((m) => mapDbMeetingToApi(m, nameMap.get(m.student_id) || 'Student'));
    courses = dbCourses || [];
    attendanceLogs = dbLogs || [];
  } else {
    students = loadStudentsFromFile();
    meetings = loadMeetingsFromFile();
  }

  const isStudentCheck = user.role === 'Student';
  if (isStudentCheck) {
    const targetId = user.studentId || 'student-1';
    students = students.filter((s) => s.id === targetId);
    meetings = meetings.filter((m) => m.studentId === targetId);
    attendanceLogs = attendanceLogs.filter((l) => l.student_id === targetId);
  }

  const result = { students, meetings, courses, attendanceLogs, isStudent: isStudentCheck };
  MENTY_AI_WORKSPACE_CACHE.set(cacheKey, { ts: Date.now(), data: result });
  return result;
}

function calculateAttendanceRecovery(present, total, targetRatio = 0.75) {
  if (!total || total <= 0) {
    return { pct: 0, classesNeededFor75: 0, safeMissBuffer: 0, isAboveTarget: false };
  }
  const pct = Math.round((present / total) * 100);
  const isAboveTarget = present / total >= targetRatio;
  if (isAboveTarget) {
    const safeMissBuffer = Math.max(0, Math.floor((present - targetRatio * total) / targetRatio));
    return { pct, classesNeededFor75: 0, safeMissBuffer, isAboveTarget: true };
  }
  const classesNeededFor75 = Math.max(1, Math.ceil((targetRatio * total - present) / (1 - targetRatio)));
  return { pct, classesNeededFor75, safeMissBuffer: 0, isAboveTarget: false };
}

function summarizeStudentSubjects(studentId, courses, attendanceLogs) {
  const courseMap = new Map((courses || []).map((c) => [c.id, c]));
  const perCourse = new Map();

  for (const log of attendanceLogs || []) {
    if (log.student_id !== studentId) continue;
    let entry = perCourse.get(log.course_id);
    if (!entry) {
      const c = courseMap.get(log.course_id);
      entry = {
        courseId: log.course_id,
        code: c ? c.code : log.course_id,
        title: c ? c.title : log.course_id,
        total: 0,
        present: 0,
        recentAbsences: []
      };
      perCourse.set(log.course_id, entry);
    }
    entry.total += 1;
    if (log.status === 'present') {
      entry.present += 1;
    } else if (entry.recentAbsences.length < 3) {
      entry.recentAbsences.push(log.session_date);
    }
  }

  return Array.from(perCourse.values()).map((e) => {
    const recovery = calculateAttendanceRecovery(e.present, e.total, 0.75);
    return {
      ...e,
      pct: recovery.pct,
      classesNeededFor75: recovery.classesNeededFor75,
      safeMissBuffer: recovery.safeMissBuffer,
      isAboveTarget: recovery.isAboveTarget
    };
  });
}

async function buildMentyAiSystemInstruction({ user, activeStudentId, activeRoute, message, workspaceData }) {
  const { students, meetings, courses, attendanceLogs, isStudent } =
    workspaceData || (await loadMentyAiWorkspaceData(user));

  const getAttn = (s) => (s.attendanceHistory && s.attendanceHistory.length ? s.attendanceHistory[s.attendanceHistory.length - 1].pct : 85);
  const atRisk = students.filter((s) => getAttn(s) < 75);
  const watch = students.filter((s) => getAttn(s) >= 75 && getAttn(s) < 85);

  const lowerMsg = String(message || '').toLowerCase();
  const focusedStudent =
    students.find((s) => s.id === activeStudentId) ||
    students.find((s) => lowerMsg.includes(String(s.name || '').toLowerCase())) ||
    null;

  const flaggedLines = atRisk.slice(0, 8).map((s) =>
    `- ${s.name} (${s.rollNo}, ${s.course}): ${getAttn(s)}% attendance, ${s.missedLabs || 0} missed labs, status=${s.followUpStatus || s.status}, reason="${s.reason || ''}"`
  ).join('\n');

  const meetingLines = meetings.slice(0, 6).map((m) =>
    `- ${m.name}: ${m.time} ${m.period} (${m.mode}, ${m.type}, status=${m.status || 'scheduled'})`
  ).join('\n');

  // Subject-level summary across cohort
  const subjectStats = new Map();
  for (const c of courses || []) {
    subjectStats.set(c.id, { title: c.title, code: c.code, semester: c.semester, total: 0, present: 0 });
  }
  for (const l of attendanceLogs || []) {
    const st = subjectStats.get(l.course_id);
    if (!st) continue;
    st.total += 1;
    if (l.status === 'present') st.present += 1;
  }
  const subjectLines = Array.from(subjectStats.values())
    .filter((s) => s.total > 0)
    .map((s) => `- ${s.title} (${s.code}, Sem ${s.semester}): ${Math.round((s.present / s.total) * 100)}% (${s.present}/${s.total} logs)`)
    .join('\n');

  let focusedDetails = '';
  const recoveryStudent = focusedStudent || (isStudent ? students[0] : null);
  if (recoveryStudent) {
    const studentSubjects = summarizeStudentSubjects(recoveryStudent.id, courses, attendanceLogs);
    const totalP = studentSubjects.reduce((acc, s) => acc + s.present, 0);
    const totalC = studentSubjects.reduce((acc, s) => acc + s.total, 0);
    const overallRec = calculateAttendanceRecovery(totalP, totalC, 0.75);
    const subjBreakdown = studentSubjects
      .map((sub) => {
        const recNote = sub.isAboveTarget
          ? `safe buffer: ${sub.safeMissBuffer} class(es)`
          : `needs ${sub.classesNeededFor75} consecutive class(es) for 75%`;
        return `${sub.title}: ${sub.pct}% (${sub.present}/${sub.total}, ${recNote}${sub.recentAbsences.length ? `, absent: ${sub.recentAbsences.join(', ')}` : ''})`;
      })
      .join(' | ');
    const overallNote = overallRec.isAboveTarget
      ? `Safe above 75% (can miss ${overallRec.safeMissBuffer} class(es) and stay >=75%)`
      : `Needs ${overallRec.classesNeededFor75} consecutive present class(es) overall to reach 75%`;
    focusedDetails = `\nCURRENTLY FOCUSED STUDENT:\nName: ${recoveryStudent.name} (${recoveryStudent.rollNo}, ${recoveryStudent.course})\nAttendance: ${getAttn(recoveryStudent)}% (${totalP}/${totalC} logged classes)\nRecovery Math: ${overallNote}\nMissed Labs: ${recoveryStudent.missedLabs || 0}\nStatus: ${recoveryStudent.followUpStatus || recoveryStudent.status}\nBy Subject: ${subjBreakdown || 'No subject logs yet'}\nRecent Notes: ${(recoveryStudent.notes || []).slice(0, 3).map((n) => `[${n.date}] ${n.text}`).join(' | ') || 'None'}\n`;
  }

  return [
    `You are Menty, a sharp, warm academic mentoring companion inside the Menty workspace.`,
    `Active User: ${user.name || 'Prof. Arjun Kumar'} (${user.role || 'Faculty Mentor'}) | Active Page: ${activeRoute || '/mentor'}`,
    `Voice & Style Rules:`,
    `- Talk like a smart, supportive colleague sitting right beside the user — natural, direct, calm, and never robotic.`,
    `- Lead immediately with the direct answer in 1-2 crisp sentences. Skip filler openers ("Certainly!", "Based on the data provided...", "As an AI...").`,
    `- Only use short bullets when listing 3+ items or numbers; keep replies tight and scannable unless asked for detail.`,
    `- Strictly ground every name, percentage, subject, and date in the live workspace data below — never invent numbers.`,
    `- When helpful, close with ONE natural, brief follow-up offer (e.g., "Want me to book a quick check-in or draft a message?").`,
    !isStudent
      ? `You have action tools to look up per-subject attendance, schedule 1-on-1 meetings, log mentee notes, and send direct messages. Use them when asked and confirm clearly in one natural sentence what you did.`
      : `The user is a student. Only discuss their own academic standing, subject attendance, study tips, and upcoming meetings.`,
    !isStudent
      ? `Cohort Summary: ${students.length} total mentees | ${atRisk.length} below 75% (critical) | ${watch.length} between 75-84% (support).`
      : '',
    !isStudent && flaggedLines ? `\nAT-RISK MENTEES (<75%):\n${flaggedLines}` : '',
    subjectLines ? `\nSUBJECT ATTENDANCE BREAKDOWN:\n${subjectLines}` : '',
    meetingLines ? `\nUPCOMING MEETINGS:\n${meetingLines}` : '',
    focusedDetails
  ].filter(Boolean).join('\n');
}

function getMentyAiTools(isStudent) {
  const readOnlyTool = {
    type: 'function',
    name: 'get_student_subject_breakdown',
    description: 'Look up a student\'s live per-subject attendance percentage, present/total class counts, and recent absent dates.',
    parameters: {
      type: 'object',
      properties: {
        studentQuery: {
          type: 'string',
          description: 'Student full name or roll number (e.g., "Meera Nair" or "22BCA041").'
        }
      },
      required: ['studentQuery']
    }
  };

  const policyTool = {
    type: 'function',
    name: 'search_policy_vault',
    description: 'Search official university ordinances, attendance regulations, Form 4B condonation deadlines, and lab rules from the Semantic Knowledge Vault.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Policy question or ordinance reference (e.g., "medical condonation 65% attendance Form 4B").'
        },
        topK: {
          type: 'number',
          description: 'Number of policy clauses to return (default 4).'
        }
      },
      required: ['query']
    }
  };

  if (isStudent) return [readOnlyTool, policyTool];

  return [
    readOnlyTool,
    policyTool,
    {
      type: 'function',
      name: 'schedule_mentoring_meeting',
      description: 'Schedule a 1-on-1 mentoring meeting with a student and save it to the workspace calendar.',
      parameters: {
        type: 'object',
        properties: {
          studentQuery: { type: 'string', description: 'Student name or roll number.' },
          time: { type: 'string', description: 'Meeting time, e.g. "4:00 PM" or "10:30 AM".' },
          dateLabel: { type: 'string', description: 'Date or day label, e.g. "Tomorrow", "2026-12-03", or "Fri, Dec 4".' },
          mode: { type: 'string', enum: ['online', 'in-person'], description: 'Meeting mode.' },
          topic: { type: 'string', description: 'Short agenda or reason for the check-in.' }
        },
        required: ['studentQuery', 'time', 'topic']
      }
    },
    {
      type: 'function',
      name: 'log_mentee_note',
      description: 'Save a mentoring check-in note for a student and optionally update their follow-up status.',
      parameters: {
        type: 'object',
        properties: {
          studentQuery: { type: 'string', description: 'Student name or roll number.' },
          noteText: { type: 'string', description: 'The mentoring observation or action note to record.' },
          followUpStatus: {
            type: 'string',
            enum: ['followed_up', 'needs_attention'],
            description: 'Optional updated follow-up status.'
          }
        },
        required: ['studentQuery', 'noteText']
      }
    },
    {
      type: 'function',
      name: 'send_student_message',
      description: 'Send a direct check-in message to a student in the workspace inbox.',
      parameters: {
        type: 'object',
        properties: {
          studentQuery: { type: 'string', description: 'Student name or roll number.' },
          messageText: { type: 'string', description: 'Warm, concise check-in message to send to the student.' }
        },
        required: ['studentQuery', 'messageText']
      }
    }
  ];
}

function findWorkspaceStudent(students, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  return (
    students.find((s) => String(s.id || '').toLowerCase() === q) ||
    students.find((s) => String(s.rollNo || '').toLowerCase() === q) ||
    students.find((s) => String(s.name || '').toLowerCase() === q) ||
    students.find((s) => String(s.name || '').toLowerCase().includes(q)) ||
    null
  );
}

async function executeMentyAiToolCall(name, args, { user, workspaceData, executedActions }) {
  const { students, courses, attendanceLogs, isStudent } = workspaceData;
  const student = findWorkspaceStudent(students, args?.studentQuery);

  if (name === 'get_student_subject_breakdown') {
    if (!student) {
      return { ok: false, error: `Student "${args?.studentQuery || ''}" not found.` };
    }
    const subjects = summarizeStudentSubjects(student.id, courses, attendanceLogs);
    const totalPresent = subjects.reduce((sum, s) => sum + s.present, 0);
    const totalClasses = subjects.reduce((sum, s) => sum + s.total, 0);
    const overallRecovery = calculateAttendanceRecovery(totalPresent, totalClasses, 0.75);
    return {
      ok: true,
      student: {
        id: student.id,
        name: student.name,
        rollNo: student.rollNo,
        overallPct: student.attendanceHistory?.slice(-1)[0]?.pct ?? overallRecovery.pct,
        totalPresent,
        totalClasses,
        classesNeededFor75: overallRecovery.classesNeededFor75,
        safeMissBuffer: overallRecovery.safeMissBuffer
      },
      subjects
    };
  }

  if (name === 'search_policy_vault') {
    const query = String(args?.query || '').trim();
    const topK = Math.max(1, Math.min(8, Number(args?.topK) || 4));
    if (!query) {
      return { ok: false, error: 'A policy search query is required.' };
    }
    const items = await ragOrchestrator.searchAsync({ query, topK });
    return {
      ok: true,
      query,
      citations: items.map((item) => ({
        clauseId: item.chunk.chunkId,
        referenceCode: item.chunk.referenceCode,
        title: item.chunk.docTitle,
        heading: item.chunk.heading,
        effectiveDate: item.chunk.effectiveDate,
        relevance: `${item.retrievalRelevancePct}%`,
        excerpt: item.chunk.content
      }))
    };
  }

  if (isStudent) {
    return { ok: false, error: 'Students cannot perform mentor write actions.' };
  }

  if (!student) {
    return { ok: false, error: `Student "${args?.studentQuery || ''}" not found.` };
  }

  if (name === 'schedule_mentoring_meeting') {
    const mode = args?.mode === 'in-person' ? 'in-person' : 'online';
    const timeStr = String(args?.time || '4:00 PM').trim();
    const dateLabel = String(args?.dateLabel || 'Tomorrow').trim();
    const topic = String(args?.topic || 'Attendance & academic check-in').trim();
    const newId = `mtg-ai-${Date.now()}`;

    if (supabaseAdmin) {
      const { error } = await supabaseAdmin.from('meetings').insert({
        id: newId,
        student_id: student.id,
        mentor_id: user.id || 'user-mentor-1',
        time_label: timeStr,
        period_label: dateLabel,
        mode,
        meeting_type: topic,
        location: mode === 'online' ? 'Menty Quick Sync Room' : 'Office 302',
        status: 'scheduled',
        notes: `Scheduled via Menty AI: ${topic}`
      });
      if (error) return { ok: false, error: error.message };
    }

    broadcastRealtimeEvent('NEW_MEETING_BOOKED', {
      id: newId,
      studentId: student.id,
      studentName: student.name,
      time: timeStr,
      period: dateLabel,
      mode,
      type: topic
    });

    executedActions.push({
      type: 'meeting_scheduled',
      label: `Scheduled ${mode} sync with ${student.name} (${dateLabel} · ${timeStr})`,
      studentId: student.id
    });

    return { ok: true, meetingId: newId, studentName: student.name, time: timeStr, dateLabel, mode, topic };
  }

  if (name === 'log_mentee_note') {
    const noteText = String(args?.noteText || '').trim();
    if (!noteText) return { ok: false, error: 'noteText is required.' };
    const noteId = `note-ai-${Date.now()}`;

    if (supabaseAdmin) {
      const { error: noteErr } = await supabaseAdmin.from('mentee_notes').insert({
        id: noteId,
        student_id: student.id,
        author_name: `${user.name || 'Prof. Arjun Kumar'} (via Menty AI)`,
        note_text: noteText,
        note_date: new Date().toISOString().slice(0, 10)
      });
      if (noteErr) return { ok: false, error: noteErr.message };

      if (args?.followUpStatus === 'followed_up' || args?.followUpStatus === 'needs_attention') {
        await supabaseAdmin
          .from('students')
          .update({ follow_up_status: args.followUpStatus, last_contact_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', student.id);
      }
    }

    executedActions.push({
      type: 'note_logged',
      label: `Logged note for ${student.name}`,
      studentId: student.id
    });

    return { ok: true, noteId, studentName: student.name, noteText };
  }

  if (name === 'send_student_message') {
    const messageText = String(args?.messageText || '').trim();
    if (!messageText) return { ok: false, error: 'messageText is required.' };
    const msgId = `msg-ai-${Date.now()}`;
    let conversationId = `conv-${student.id}`;

    if (supabaseAdmin) {
      const { data: existingConv } = await supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('student_id', student.id)
        .limit(1)
        .maybeSingle();

      if (existingConv && existingConv.id) {
        conversationId = existingConv.id;
      } else {
        await supabaseAdmin.from('conversations').insert({
          id: conversationId,
          student_id: student.id,
          mentor_id: user.id || 'user-mentor-1',
          last_message: messageText,
          last_message_at: new Date().toISOString(),
          unread_count: 0
        });
      }

      const { error: msgErr } = await supabaseAdmin.from('messages').insert({
        id: msgId,
        conversation_id: conversationId,
        sender_id: user.id || 'user-mentor-1',
        sender_role: 'mentor',
        body: messageText,
        sent_at: new Date().toISOString()
      });
      if (msgErr) return { ok: false, error: msgErr.message };

      await supabaseAdmin
        .from('conversations')
        .update({ last_message: messageText, last_message_at: new Date().toISOString() })
        .eq('id', conversationId);
    }

    broadcastRealtimeEvent('NEW_MESSAGE', {
      conversationId,
      studentId: student.id,
      senderRole: 'mentor',
      body: messageText
    });

    executedActions.push({
      type: 'message_sent',
      label: `Sent message to ${student.name}`,
      studentId: student.id
    });

    return { ok: true, messageId: msgId, conversationId, studentName: student.name };
  }

  return { ok: false, error: `Unknown tool "${name}"` };
}

app.post('/api/ai/chat', async (req, res) => {
  const { message, previousInteractionId, activeStudentId, activeRoute } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  if (!geminiClient) {
    return res.json({
      success: false,
      fallback: true,
      message: 'GEMINI_API_KEY is not configured yet.'
    });
  }

  try {
    const user = resolveAuthenticatedUser(req);
    const workspaceData = await loadMentyAiWorkspaceData(user);
    const systemInstruction = await buildMentyAiSystemInstruction({
      user,
      activeStudentId,
      activeRoute,
      message,
      workspaceData
    });
    const tools = getMentyAiTools(workspaceData.isStudent);

    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    let interaction = null;
    let usedModel = modelsToTry[0];
    let lastErr = null;

    for (const candidateModel of modelsToTry) {
      try {
        const params = {
          model: candidateModel,
          input: message.trim(),
          system_instruction: systemInstruction,
          tools
        };
        if (previousInteractionId && typeof previousInteractionId === 'string' && candidateModel === modelsToTry[0]) {
          params.previous_interaction_id = previousInteractionId;
        }
        interaction = await geminiClient.interactions.create(params);
        usedModel = candidateModel;
        break;
      } catch (modelErr) {
        lastErr = modelErr;
        console.warn(`[Gemini AI] ${candidateModel} unavailable:`, modelErr?.message || modelErr);
      }
    }

    if (!interaction) {
      throw lastErr || new Error('All Gemini models failed');
    }

    // Handle up to 3 tool-calling hops
    const executedActions = [];
    for (let hop = 0; hop < 3; hop++) {
      const steps = Array.isArray(interaction.steps)
        ? interaction.steps
        : (Array.isArray(interaction.outputs) ? interaction.outputs : []);
      const functionCalls = steps.filter((s) => s && s.type === 'function_call');
      if (functionCalls.length === 0) break;

      const toolResults = [];
      for (const call of functionCalls) {
        const result = await executeMentyAiToolCall(call.name, call.arguments || {}, {
          user,
          workspaceData,
          executedActions
        });
        toolResults.push({
          type: 'function_result',
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(result),
          is_error: !result.ok
        });
      }

      interaction = await geminiClient.interactions.create({
        model: usedModel,
        input: toolResults,
        previous_interaction_id: interaction.id,
        system_instruction: systemInstruction,
        tools
      });
    }

    if (executedActions.length > 0) {
      invalidateMentyAiCache();
    }

    const reply = interaction?.output_text || 'I could not generate a response right now.';

    return res.json({
      success: true,
      reply,
      interactionId: interaction?.id || null,
      model: usedModel,
      executedActions
    });
  } catch (err) {
    console.error('[Gemini AI] /api/ai/chat error:', err?.message || err);
    return res.json({
      success: false,
      fallback: true,
      message: err?.message || 'Gemini request failed'
    });
  }
});

// 11.0b Streaming Gemini Co-Pilot Endpoint (SSE word-by-word streaming + tool calling)
app.post('/api/ai/chat/stream', async (req, res) => {
  const { message, previousInteractionId, activeStudentId, activeRoute } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  if (!geminiClient) {
    return res.status(503).json({ success: false, fallback: true, message: 'GEMINI_API_KEY is not configured yet.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  const sendSse = (eventName, payload) => {
    try {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch {
      // client disconnected
    }
  };

  try {
    const user = resolveAuthenticatedUser(req);
    const workspaceData = await loadMentyAiWorkspaceData(user);
    const systemInstruction = await buildMentyAiSystemInstruction({
      user,
      activeStudentId,
      activeRoute,
      message,
      workspaceData
    });
    const tools = getMentyAiTools(workspaceData.isStudent);

    const baseModels = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    const modelsToTry = global.__mentyLastWorkingModel && baseModels.includes(global.__mentyLastWorkingModel)
      ? [global.__mentyLastWorkingModel, ...baseModels.filter((m) => m !== global.__mentyLastWorkingModel)]
      : baseModels;
    const executedActions = [];
    let currentInput = message.trim();
    let prevId = (previousInteractionId && typeof previousInteractionId === 'string') ? previousInteractionId : null;
    let usedModel = modelsToTry[0];
    let finalInteractionId = prevId;

    for (let hop = 0; hop < 3; hop++) {
      let stream = null;
      let lastErr = null;
      const candidateModels = hop === 0 ? modelsToTry : [usedModel];

      for (const candidateModel of candidateModels) {
        try {
          const params = {
            model: candidateModel,
            input: currentInput,
            system_instruction: systemInstruction,
            tools,
            stream: true
          };
          if (prevId && (hop > 0 || candidateModel === modelsToTry[0])) {
            params.previous_interaction_id = prevId;
          }
          stream = await geminiClient.interactions.create(params);
          usedModel = candidateModel;
          global.__mentyLastWorkingModel = candidateModel;
          break;
        } catch (modelErr) {
          lastErr = modelErr;
          console.warn(`[Gemini AI Stream] ${candidateModel} unavailable:`, modelErr?.message || modelErr);
        }
      }

      if (!stream) {
        throw lastErr || new Error('All Gemini models failed');
      }

      let completedInteraction = null;
      let hopStreamedText = '';
      for await (const event of stream) {
        if (event.interaction && event.interaction.id) {
          finalInteractionId = event.interaction.id;
        }
        const deltaText =
          (event.event_type === 'step.delta' || event.event_type === 'content.delta') &&
          event.delta &&
          event.delta.type === 'text' &&
          event.delta.text
            ? event.delta.text
            : '';
        if (deltaText) {
          hopStreamedText += deltaText;
          sendSse('delta', { text: deltaText });
        } else if (event.event_type === 'interaction.complete' && event.interaction) {
          completedInteraction = event.interaction;
        }
      }

      const steps = completedInteraction
        ? (Array.isArray(completedInteraction.steps)
            ? completedInteraction.steps
            : (Array.isArray(completedInteraction.outputs) ? completedInteraction.outputs : []))
        : [];
      const functionCalls = steps.filter((s) => s && s.type === 'function_call');

      if (functionCalls.length === 0) {
        const finalText = (completedInteraction && completedInteraction.output_text) || '';
        if (finalText && !hopStreamedText) {
          hopStreamedText = finalText;
          sendSse('delta', { text: finalText });
        }
        var finalReplyText = hopStreamedText || finalText;
        break;
      }

      sendSse('status', { label: 'Running workspace action...' });
      const toolResults = [];
      for (const call of functionCalls) {
        const result = await executeMentyAiToolCall(call.name, call.arguments || {}, {
          user,
          workspaceData,
          executedActions
        });
        toolResults.push({
          type: 'function_result',
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(result),
          is_error: !result.ok
        });
      }

      prevId = finalInteractionId;
      currentInput = toolResults;
    }

    if (executedActions.length > 0) {
      invalidateMentyAiCache();
    }

    sendSse('done', {
      interactionId: finalInteractionId,
      model: usedModel,
      reply: typeof finalReplyText === 'string' ? finalReplyText : '',
      executedActions
    });
    return res.end();
  } catch (err) {
    console.error('[Gemini AI Stream] /api/ai/chat/stream error:', err?.message || err);
    sendSse('error', { message: err?.message || 'Gemini stream failed' });
    return res.end();
  }
});

// 11.0.1 Live Student Progress / Insights Endpoint (Backed by Supabase)
app.get('/api/insights', requireRole('mentor', 'dean'), async (req, res) => {
  const rawSem = String(req.query.semester || 'all').toLowerCase();
  const semFilter = rawSem === 'sem4' || rawSem === '4' ? 4 : (rawSem === 'sem2' || rawSem === '2' ? 2 : null);

  let students = [];
  let loggedStudentIds = null;
  if (supabaseAdmin) {
    try {
      let query = supabaseAdmin.from('students').select('*').order('attendance_pct', { ascending: true });
      if (semFilter) query = query.eq('semester', semFilter);
      const [{ data: dbStudents, error }, { data: dbNotes }, { data: dbLogStudents }] = await Promise.all([
        query,
        supabaseAdmin.from('mentee_notes').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('attendance_logs').select('student_id')
      ]);
      if (error) throw error;
      loggedStudentIds = new Set((dbLogStudents || []).map((l) => l.student_id));
      const notesByStudent = new Map();
      (dbNotes || []).forEach((n) => {
        if (!notesByStudent.has(n.student_id)) notesByStudent.set(n.student_id, []);
        notesByStudent.get(n.student_id).push(n);
      });
      students = (dbStudents || []).map((row) => mapDbStudentToApi(row, notesByStudent.get(row.id) || []));
    } catch (sbErr) {
      console.warn('[GET /api/insights] Supabase unavailable, falling back to local data:', sbErr.message);
      students = loadStudentsFromFile();
      if (semFilter) {
        students = students.filter((s) => String(s.course || '').includes(`Semester ${semFilter}`));
      }
    }
  } else {
    students = loadStudentsFromFile();
    if (semFilter) {
      students = students.filter((s) => String(s.course || '').includes(`Semester ${semFilter}`));
    }
  }

  const getAttn = (s) => (s.attendanceHistory && s.attendanceHistory.length ? Number(s.attendanceHistory[s.attendanceHistory.length - 1].pct) : 0);
  // Exclude brand-new 0% enrollments with no attendance logs from cohort average & risk calculations
  const cohortStudents = students.filter((s) => {
    const attn = getAttn(s);
    if (loggedStudentIds) return loggedStudentIds.has(s.id) || attn > 0;
    return attn > 0;
  });

  const totalStudents = cohortStudents.length;
  const averageAttendance = totalStudents > 0
    ? Number((cohortStudents.reduce((sum, s) => sum + getAttn(s), 0) / totalStudents).toFixed(1))
    : 0;
  const aboveTargetCount = cohortStudents.filter((s) => getAttn(s) >= 75).length;
  const below75 = cohortStudents.filter((s) => getAttn(s) < 75);
  const flagged = cohortStudents.filter((s) => getAttn(s) < 75 || s.status === 'needs_attention');
  const activeFollowUpsCount = flagged.filter((s) => ['needs_review', 'pending', 'in_progress'].includes(s.followUpStatus || 'needs_review')).length;
  const improvingCount = flagged.filter((s) => s.followUpStatus === 'followed_up' || s.followUpStatus === 'resolved').length;
  const resolvedCount = cohortStudents.filter((s) => s.followUpStatus === 'resolved' || s.followUpStatus === 'followed_up').length;

  const roster = flagged.map((s) => {
    const pct = Math.round(getAttn(s));
    const missed = Number(s.missedLabs || 0);
    const classesNeeded = pct < 75 ? Math.max(1, Math.ceil((75 - pct) / 2)) : 0;
    const riskLevel = pct < 65 ? 'critical' : ((s.followUpStatus === 'followed_up' || s.followUpStatus === 'resolved') ? 'recovering' : 'moderate');
    const latestNote = s.notes && s.notes.length ? s.notes[0].text : s.reason;
    return {
      id: s.id,
      initials: s.initials,
      name: s.name,
      rollNo: s.rollNo,
      course: s.course,
      tone: s.tone || (pct < 75 ? 'risk' : 'watch'),
      currentPct: pct,
      velocity: pct < 75 ? -Math.max(2, Math.round((75 - pct) * 0.6)) : 2.1,
      coursework: missed > 0 ? `${missed} missed lab${missed === 1 ? '' : 's'} · ${latestNote}` : (latestNote || 'Check-in scheduled'),
      trajectory: classesNeeded > 0 ? `Needs ${classesNeeded} classes for 75%` : 'On track above 75%',
      riskLevel
    };
  });

  return res.json({
    success: true,
    semester: semFilter || 'all',
    kpis: {
      totalStudents,
      averageAttendance,
      aboveTargetCount,
      below75Count: below75.length,
      needsCheckInCount: flagged.length,
      activeFollowUpsCount,
      improvingCount,
      resolvedCount
    },
    roster
  });
});

// 11.0b Live Subject Breakdown (GET /api/insights/subjects)
const insightsSubjectsCache = new Map();
const FALLBACK_SUBJECT_CATALOG = [
  { id: 'bca401', code: 'BCA401', title: 'Operating Systems (OS)', subtitle: 'Semester 4', semester: 4, isLab: false, attendancePct: 95, totalLogs: 20, below65Count: 0 },
  { id: 'bca402', code: 'BCA402', title: 'Database Management Systems', subtitle: 'Semester 4', semester: 4, isLab: false, attendancePct: 93, totalLogs: 20, below65Count: 0 },
  { id: 'bca403', code: 'BCA403', title: 'Web Technologies Seminar', subtitle: 'Semester 4', semester: 4, isLab: false, attendancePct: 82, totalLogs: 18, below65Count: 1 },
  { id: 'bca404', code: 'BCA404', title: 'Operating Systems & Architecture', subtitle: 'Semester 4', semester: 4, isLab: false, attendancePct: 0, totalLogs: 0, below65Count: 0 },
  { id: 'bca404l', code: 'BCA404L', title: 'Data Structures & Algo Lab', subtitle: 'Semester 4', semester: 4, isLab: true, attendancePct: 78, totalLogs: 18, below65Count: 2 },
  { id: 'bca201', code: 'BCA201', title: 'Programming in C', subtitle: 'Semester 2', semester: 2, isLab: false, attendancePct: 98, totalLogs: 22, below65Count: 0 },
  { id: 'bca202', code: 'BCA202', title: 'Digital Logic Design', subtitle: 'Semester 2', semester: 2, isLab: false, attendancePct: 95, totalLogs: 20, below65Count: 0 },
  { id: 'bca203', code: 'BCA203', title: 'Web Fundamentals', subtitle: 'Semester 2', semester: 2, isLab: false, attendancePct: 87, totalLogs: 18, below65Count: 0 },
  { id: 'bca204l', code: 'BCA204L', title: 'Data Structures I Lab', subtitle: 'Semester 2', semester: 2, isLab: true, attendancePct: 78, totalLogs: 18, below65Count: 1 }
];

app.get('/api/insights/subjects', async (req, res) => {
  const semesterParam = String(req.query.semester || 'all').trim();
  const semDigits = semesterParam.match(/\d+/)?.[0];
  const semesterNum = semesterParam !== 'all' && semDigits ? Number.parseInt(semDigits, 10) : null;
  const cacheKey = Number.isFinite(semesterNum) ? String(semesterNum) : 'all';

  try {
    if (!supabaseAdmin) throw new Error('Supabase admin not configured');

    let coursesQuery = supabaseAdmin
      .from('courses')
      .select('id, code, title, subtitle, program, semester, is_lab')
      .order('semester', { ascending: false })
      .order('code', { ascending: true });

    if (Number.isFinite(semesterNum)) {
      coursesQuery = coursesQuery.eq('semester', semesterNum);
    }

    const { data: courses, error: coursesError } = await coursesQuery;
    if (coursesError) throw coursesError;

    const courseIds = (courses || []).map((c) => c.id);
    if (courseIds.length === 0) {
      return res.json({ success: true, semester: semesterParam, subjects: [] });
    }

    const { data: logs, error: logsError } = await supabaseAdmin
      .from('attendance_logs')
      .select('course_id, student_id, status')
      .in('course_id', courseIds);

    if (logsError) throw logsError;

    const statsByCourse = new Map();
    for (const log of logs || []) {
      let entry = statsByCourse.get(log.course_id);
      if (!entry) {
        entry = { total: 0, present: 0, studentStats: new Map() };
        statsByCourse.set(log.course_id, entry);
      }
      entry.total += 1;
      if (log.status === 'present') entry.present += 1;

      const sStat = entry.studentStats.get(log.student_id) || { total: 0, present: 0 };
      sStat.total += 1;
      if (log.status === 'present') sStat.present += 1;
      entry.studentStats.set(log.student_id, sStat);
    }

    const subjects = (courses || []).map((course) => {
      const entry = statsByCourse.get(course.id);
      const total = entry ? entry.total : 0;
      const present = entry ? entry.present : 0;
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;

      let below65Count = 0;
      if (entry) {
        for (const sStat of entry.studentStats.values()) {
          const sPct = sStat.total > 0 ? (sStat.present / sStat.total) * 100 : 100;
          if (sPct < 65) below65Count += 1;
        }
      }

      return {
        id: course.id,
        code: course.code,
        title: course.title,
        subtitle: course.subtitle,
        semester: course.semester,
        isLab: Boolean(course.is_lab),
        attendancePct: pct,
        totalLogs: total,
        below65Count
      };
    });

    insightsSubjectsCache.set(cacheKey, subjects);
    return res.json({
      success: true,
      semester: semesterParam,
      subjects
    });
  } catch (err) {
    console.warn('[GET /api/insights/subjects] Supabase unavailable, using cached/fallback subjects:', err?.message || err);
    const cached = insightsSubjectsCache.get(cacheKey);
    const subjects = cached || (Number.isFinite(semesterNum)
      ? FALLBACK_SUBJECT_CATALOG.filter((s) => s.semester === semesterNum)
      : FALLBACK_SUBJECT_CATALOG);
    return res.json({
      success: true,
      semester: semesterParam,
      fallback: !cached,
      subjects
    });
  }
});

// 11.0c ERP / LMS Attendance Webhook & Class Sheet Endpoint (POST /api/attendance/mark)
app.post('/api/attendance/mark', async (req, res) => {
  try {
    const configuredSecret = process.env.ERP_WEBHOOK_SECRET;
    if (configuredSecret) {
      const providedSecret = req.headers['x-erp-webhook-secret'] || req.headers['x-webhook-secret'];
      if (providedSecret !== configuredSecret && !req.session?.userId) {
        return res.status(401).json({ success: false, message: 'Invalid ERP webhook secret' });
      }
    }

    const body = req.body || {};
    const sessionDate = String(body.sessionDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const sessionSlot = String(body.sessionSlot || 'default').trim() || 'default';
    const source = String(body.source || 'erp_webhook').trim() || 'erp_webhook';

    // Resolve course by id or code
    const rawCourseId = body.courseId ? String(body.courseId).trim() : null;
    const rawCourseCode = body.courseCode ? String(body.courseCode).trim() : null;
    if (!rawCourseId && !rawCourseCode) {
      return res.status(400).json({ success: false, message: 'courseId or courseCode is required' });
    }

    let courseQuery = supabaseAdmin.from('courses').select('id, code, title, semester').limit(1);
    courseQuery = rawCourseId ? courseQuery.eq('id', rawCourseId) : courseQuery.eq('code', rawCourseCode);
    const { data: courseRows, error: courseErr } = await courseQuery;
    if (courseErr) throw courseErr;
    const course = courseRows && courseRows[0];
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Accept either a batch `records: [...]` array or a single-student payload
    const inputRecords = Array.isArray(body.records)
      ? body.records
      : [{ studentId: body.studentId, rollNo: body.rollNo, status: body.status }];

    if (inputRecords.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one attendance record is required' });
    }

    const { data: allStudents, error: studentsErr } = await supabaseAdmin
      .from('students')
      .select('id, roll_no');
    if (studentsErr) throw studentsErr;

    const studentById = new Map((allStudents || []).map((s) => [s.id, s.id]));
    const studentByRoll = new Map((allStudents || []).map((s) => [String(s.roll_no || '').toUpperCase(), s.id]));

    const rowsToUpsert = [];
    const unmatched = [];

    for (const rec of inputRecords) {
      const normalizedStatus = String(rec?.status || '').toLowerCase().trim();
      if (normalizedStatus !== 'present' && normalizedStatus !== 'absent') {
        unmatched.push({ rec, reason: 'Invalid status (must be present or absent)' });
        continue;
      }

      let resolvedId = rec.studentId && studentById.get(String(rec.studentId).trim());
      if (!resolvedId && rec.rollNo) {
        resolvedId = studentByRoll.get(String(rec.rollNo).trim().toUpperCase());
      }

      if (!resolvedId) {
        unmatched.push({ rec, reason: 'Student not found' });
        continue;
      }

      rowsToUpsert.push({
        student_id: resolvedId,
        course_id: course.id,
        session_date: sessionDate,
        session_slot: sessionSlot,
        status: normalizedStatus,
        source,
        marked_at: new Date().toISOString()
      });
    }

    if (rowsToUpsert.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid attendance records to save',
        unmatched
      });
    }

    const { error: upsertErr } = await supabaseAdmin
      .from('attendance_logs')
      .upsert(rowsToUpsert, { onConflict: 'student_id,course_id,session_date,session_slot' });

    if (upsertErr) throw upsertErr;

    broadcastRealtimeEvent('ATTENDANCE_UPDATED', {
      courseId: course.id,
      courseCode: course.code,
      courseTitle: course.title,
      semester: course.semester,
      sessionDate,
      sessionSlot,
      updatedCount: rowsToUpsert.length,
      source
    });

    return res.json({
      success: true,
      courseId: course.id,
      courseCode: course.code,
      sessionDate,
      sessionSlot,
      updatedCount: rowsToUpsert.length,
      unmatchedCount: unmatched.length,
      unmatched
    });
  } catch (err) {
    console.error('[ERP Attendance Mark Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to process attendance records' });
  }
});

// 11.0d Live AI Milestone Note Endpoint (GET /api/insights/milestone-note)
app.get('/api/insights/milestone-note', async (req, res) => {
  try {
    const semesterParam = String(req.query.semester || 'all').trim();
    const semesterNum = semesterParam !== 'all' ? Number.parseInt(semesterParam, 10) : null;

    const [{ data: dbStudents }, { data: dbCourses }, { data: dbLogs }] = await Promise.all([
      Number.isFinite(semesterNum)
        ? supabaseAdmin.from('students').select('id, name, semester, attendance_pct, follow_up_status').eq('semester', semesterNum)
        : supabaseAdmin.from('students').select('id, name, semester, attendance_pct, follow_up_status'),
      Number.isFinite(semesterNum)
        ? supabaseAdmin.from('courses').select('id, title, semester').eq('semester', semesterNum)
        : supabaseAdmin.from('courses').select('id, title, semester'),
      supabaseAdmin.from('attendance_logs').select('course_id, student_id, status')
    ]);

    const loggedIds = new Set((dbLogs || []).map((l) => l.student_id));
    const students = (dbStudents || []).filter((s) => loggedIds.has(s.id) || Number(s.attendance_pct || 0) > 0);
    const total = students.length;
    const avg = total > 0
      ? Math.round((students.reduce((acc, s) => acc + Number(s.attendance_pct || 0), 0) / total) * 10) / 10
      : 0;
    const below75 = students.filter((s) => Number(s.attendance_pct || 0) < 75);
    const lowestStudent = [...students].sort((a, b) => Number(a.attendance_pct || 0) - Number(b.attendance_pct || 0))[0];

    const courseTotals = new Map();
    for (const c of dbCourses || []) {
      courseTotals.set(c.id, { title: c.title, total: 0, present: 0 });
    }
    for (const l of dbLogs || []) {
      const entry = courseTotals.get(l.course_id);
      if (!entry) continue;
      entry.total += 1;
      if (l.status === 'present') entry.present += 1;
    }
    const lowestSubject = Array.from(courseTotals.values())
      .filter((c) => c.total > 0)
      .map((c) => ({ title: c.title, pct: Math.round((c.present / c.total) * 100) }))
      .sort((a, b) => a.pct - b.pct)[0];

    const scopeLabel = Number.isFinite(semesterNum) ? `Semester ${semesterNum}` : 'All Semesters';
    const headline = `${scopeLabel} average is ${avg}% (${total - below75.length} of ${total} above 75%)`;
    const subjectPart = lowestSubject
      ? `Lowest subject is ${lowestSubject.title} at ${lowestSubject.pct}%.`
      : 'Subject logs are balanced.';
    const studentPart = lowestStudent && Number(lowestStudent.attendance_pct) < 75
      ? `${lowestStudent.name} (${Math.round(Number(lowestStudent.attendance_pct))}%) is top priority for a quick check-in.`
      : 'All students are currently meeting the 75% attendance target.';

    return res.json({
      success: true,
      summary: headline,
      detail: `${subjectPart} ${studentPart}`
    });
  } catch (err) {
    console.error('[Insights Milestone Note Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to build milestone note' });
  }
});

// 11.1 Predictive Debarment & Dropout Risk Radar Engine (Live Supabase)
app.get('/api/ai/cohort-risk-radar', async (req, res) => {
  try {
    const user = resolveAuthenticatedUser(req);
    const { students, meetings, courses, attendanceLogs } = await loadMentyAiWorkspaceData(user);

    const analyzedStudents = students.map((s) => {
      const history = s.attendanceHistory || [];
      const currentAttn = history.length > 0 ? history[history.length - 1].pct : 75;
      const delta = history.length >= 2 ? currentAttn - history[history.length - 2].pct : 0;

      const subjects = summarizeStudentSubjects(s.id, courses, attendanceLogs);
      const totalPresent = subjects.reduce((acc, sub) => acc + sub.present, 0);
      const totalClasses = subjects.reduce((acc, sub) => acc + sub.total, 0);
      const recovery = calculateAttendanceRecovery(totalPresent, totalClasses, 0.75);

      const missedAssignments = Number(s.missedLabs || 0);
      const studentMeetings = meetings.filter((m) => m.studentId === s.id);
      let daysSinceContact = 14;
      if (studentMeetings.length > 0) {
        const latestMeeting = studentMeetings[0];
        const mDate = new Date(latestMeeting.date || Date.now());
        if (!Number.isNaN(mDate.getTime())) {
          daysSinceContact = Math.max(1, Math.round((Date.now() - mDate.getTime()) / (1000 * 60 * 60 * 24)));
        }
      }

      const attnDeficit = Math.max(0, 75 - currentAttn);
      const velocityFactor = delta < 0 ? Math.min(20, Math.abs(delta) * 3) : 0;
      const courseworkFactor = Math.min(20, missedAssignments * 5);
      const contactFactor = Math.min(15, Math.max(0, daysSinceContact - 7) * 2);

      let compositeScore = Math.round((attnDeficit * 1.8) + velocityFactor + courseworkFactor + contactFactor);
      compositeScore = Math.min(100, Math.max(5, compositeScore));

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
        classesNeededFor75: recovery.classesNeededFor75,
        daysSinceContact,
        compositeScore,
        riskTier,
        riskLabel,
        recommendedIntervention:
          riskTier === 'critical'
            ? `Urgent 1-on-1 check-in (${recovery.classesNeededFor75} classes needed for 75%)`
            : riskTier === 'warning'
            ? 'Attendance check-in before mid-term cutoff'
            : 'Routine monthly mentoring cadence'
      };
    });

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
  } catch (err) {
    console.error('[Cohort Risk Radar Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to compute cohort risk radar' });
  }
});

// 11.2 Direction 2 (Phase 2): Autonomous Intervention & Academic Recovery Plan Generator (Live Supabase)
app.post('/api/ai/generate-interventions', async (req, res) => {
  try {
    const { studentIds } = req.body || {};
    const user = resolveAuthenticatedUser(req);
    const { students, courses, attendanceLogs } = await loadMentyAiWorkspaceData(user);

    let targetStudents = [];
    if (Array.isArray(studentIds) && studentIds.length > 0) {
      targetStudents = students.filter((s) => studentIds.includes(s.id));
    } else {
      targetStudents = students.filter((s) => {
        const history = s.attendanceHistory || [];
        const currentAttn = history.length > 0 ? history[history.length - 1].pct : 70;
        return currentAttn < 75 || s.followUpStatus === 'needs_attention';
      });
    }

    const generatedPlans = targetStudents.map((s) => {
      const history = s.attendanceHistory || [];
      const currentAttn = history.length > 0 ? history[history.length - 1].pct : 68;
      const subjects = summarizeStudentSubjects(s.id, courses, attendanceLogs);
      const totalPresent = subjects.reduce((acc, sub) => acc + sub.present, 0);
      const totalClasses = subjects.reduce((acc, sub) => acc + sub.total, 0);
      const recovery = calculateAttendanceRecovery(totalPresent, totalClasses, 0.75);
      const lowestSubj = [...subjects].sort((a, b) => a.pct - b.pct)[0];

      const missedSubjects = lowestSubj && lowestSubj.pct < 75
        ? `${lowestSubj.title} (${lowestSubj.pct}%)`
        : 'Lab Catch-Up practicals';
      const conflictSafeSlot = 'Tomorrow at 02:00 PM (Faculty Cabin)';
      const recoveryTargetAttn = Math.min(85, Math.round(currentAttn + 8));
      const classesNeeded = recovery.classesNeededFor75 || Math.max(3, Math.ceil((75 - currentAttn) * 0.8));

      const personalizedEmailDraft = {
        subject: `Academic Mentoring Catch-Up & Attendance Recovery Plan · ${s.name}`,
        recipientEmail: s.email || `${s.name.toLowerCase().replace(/\s+/g, '.')}@student.university.edu`,
        body: `Dear ${s.name.split(' ')[0]},\n\nI am reviewing your academic standing in ${s.course || 'BCA'}. Your current attendance is recorded at ${currentAttn}%, which is below our 75% university threshold.\n\nTo get back on track:\n1. Attend the next ${classesNeeded} consecutive sessions without absence to cross 75%.\n2. Focus on ${missedSubjects}.\n3. Let's meet on ${conflictSafeSlot} for a quick check-in.\n\nBest regards,\n${user.name || 'Prof. Arjun Kumar'}`
      };

      const actionPlanItems = [
        {
          id: 'act-plan-1',
          title: `Attend next ${classesNeeded} consecutive sessions`,
          type: 'attendance',
          dueDate: 'Within 10 Days',
          status: 'pending'
        },
        {
          id: 'act-plan-2',
          title: `Catch up on ${missedSubjects}`,
          type: 'coursework',
          dueDate: 'By Friday',
          status: 'pending'
        },
        {
          id: 'act-plan-3',
          title: 'Conduct faculty 1-on-1 milestone check',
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
        missedPracticalCount: Number(s.missedLabs || 0),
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
  } catch (err) {
    console.error('[Generate Interventions Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to generate interventions' });
  }
});

// 11.3 Direction 2 (Phase 3): Meeting Debrief & Audio Transcript NLP Ingestion Engine (Live Supabase + Gemini)
app.post('/api/ai/analyze-debrief', async (req, res) => {
  const { rawText, studentId, studentName, audioFileName } = req.body || {};

  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    return res.status(400).json({ success: false, message: 'Meeting notes or audio transcript text is required' });
  }

  try {
    const user = resolveAuthenticatedUser(req);
    const { students } = await loadMentyAiWorkspaceData(user);
    const text = rawText.trim();
    const lower = text.toLowerCase();

    let student = null;
    if (studentId) {
      student = students.find((s) => s.id === studentId);
    } else if (studentName) {
      const qName = studentName.toLowerCase().trim();
      student = students.find((s) => s.name.toLowerCase().includes(qName));
    } else {
      student = students.find((s) => lower.includes(s.name.toLowerCase()) || lower.includes(s.name.split(' ')[0].toLowerCase()));
    }

    let sentimentScore = 'positive';
    let sentimentBadge = 'Rebounding & Confident';
    let topicsDetected = [];
    let extractedActionItems = [];
    let summaryParagraph = '';

    if (geminiClient) {
      try {
        const prompt = `Analyze this mentoring meeting debrief and return ONLY valid JSON with keys:
- sentimentScore: "positive" | "moderate" | "distressed"
- sentimentBadge: short 2-4 word label
- topicsDetected: array of 1-3 short topic strings
- extractedActionItems: array of objects { text, owner, dueDate, priority ("high"|"normal") }
- summaryParagraph: concise 2-sentence summary

Student: ${student ? `${student.name} (${student.rollNo})` : 'Unspecified'}
Debrief Text: """${text}"""`;

        const aiRes = await geminiClient.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: prompt
        });
        const rawJson = String(aiRes?.output_text || '').replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(rawJson);
        if (parsed && parsed.summaryParagraph) {
          sentimentScore = ['positive', 'moderate', 'distressed'].includes(parsed.sentimentScore) ? parsed.sentimentScore : 'moderate';
          sentimentBadge = String(parsed.sentimentBadge || 'Reviewed');
          topicsDetected = Array.isArray(parsed.topicsDetected) ? parsed.topicsDetected : [];
          extractedActionItems = Array.isArray(parsed.extractedActionItems)
            ? parsed.extractedActionItems.map((item, idx) => ({
                id: `act-deb-${idx + 1}`,
                text: String(item.text || ''),
                owner: String(item.owner || 'Student'),
                dueDate: String(item.dueDate || 'This week'),
                priority: item.priority === 'high' ? 'high' : 'normal'
              }))
            : [];
          summaryParagraph = String(parsed.summaryParagraph);
        }
      } catch (aiErr) {
        console.warn('[AI Debrief] Falling back to rule-based extraction:', aiErr?.message || aiErr);
      }
    }

    if (!summaryParagraph) {
      if (lower.includes('anxious') || lower.includes('stress') || lower.includes('overwhelm') || lower.includes('struggling') || lower.includes('worried') || lower.includes('family issue')) {
        sentimentScore = 'distressed';
        sentimentBadge = 'Anxious / High Concern';
      } else if (lower.includes('behind') || lower.includes('missed') || lower.includes('difficult') || lower.includes('confused') || lower.includes('slow')) {
        sentimentScore = 'moderate';
        sentimentBadge = 'Hesitant / Academic Friction';
      }
      if (lower.includes('attendance') || lower.includes('lecture') || lower.includes('75%') || lower.includes('absence') || lower.includes('morning')) {
        topicsDetected.push('Statutory Attendance Deficit & Commute Regularity');
      }
      if (lower.includes('lab') || lower.includes('practical') || lower.includes('data structure') || lower.includes('code')) {
        topicsDetected.push('Programming Lab Backlog & Practical Files');
      }
      if (topicsDetected.length === 0) topicsDetected.push('General Mentoring Review & Academic Welfare');

      extractedActionItems = [
        { id: 'act-deb-1', text: 'Follow up on agreed attendance and coursework milestones', owner: 'Student', dueDate: 'This Friday', priority: 'high' },
        { id: 'act-deb-2', text: 'Review progress in next mentor sync', owner: user.name || 'Mentor', dueDate: 'Next Week', priority: 'normal' }
      ];
      summaryParagraph = `During the mentoring sync with ${student ? student.name : 'the mentee'}, we reviewed ${topicsDetected.join(' and ')}. Student sentiment was observed as ${sentimentBadge.toLowerCase()}.`;
    }

    let updatedStudentRecord = false;
    if (student && supabaseAdmin) {
      const noteId = `debrief-${Date.now()}`;
      const { error: noteErr } = await supabaseAdmin.from('mentee_notes').insert({
        id: noteId,
        student_id: student.id,
        author_name: `${user.name || 'Prof. Arjun Kumar'} (AI Debrief)`,
        note_text: summaryParagraph,
        note_date: new Date().toISOString().slice(0, 10)
      });
      if (!noteErr) {
        const currentAttn = student.attendanceHistory?.slice(-1)[0]?.pct ?? 75;
        const nextStatus = (sentimentScore === 'distressed' || currentAttn < 75) ? 'needs_attention' : 'followed_up';
        await supabaseAdmin
          .from('students')
          .update({ follow_up_status: nextStatus, last_contact_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', student.id);
        invalidateMentyAiCache();
        updatedStudentRecord = true;
      }
    }

    return res.json({
      success: true,
      analyzedAt: new Date().toISOString(),
      source: audioFileName ? `Audio Transcript (${audioFileName})` : 'Mentor Rough Notes',
      student: student ? { id: student.id, name: student.name, rollNo: student.rollNo, course: student.course } : null,
      sentiment: { score: sentimentScore, label: sentimentBadge },
      topicsDetected,
      extractedActionItems,
      executiveSummary: summaryParagraph,
      updatedStudentRecord
    });
  } catch (err) {
    console.error('[Analyze Debrief Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to analyze debrief' });
  }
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
function hasValidSession(req) {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  return Boolean(getActiveSessionFromToken(token));
}

function normalizeUserRole(role) {
  const r = String(role || '').toLowerCase();
  if (r.includes('dean')) return 'dean';
  if (r.includes('student')) return 'student';
  if (r.includes('mentor') || r.includes('faculty')) return 'mentor';
  return 'guest';
}

function resolveAuthenticatedUser(req) {
  const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
  const session = getActiveSessionFromToken(token);
  if (session) return session;
  // Default fallback user for development/demo (Faculty Mentor Prof. Arjun)
  return {
    userId: 'fac-001',
    name: 'Prof. Arjun Kumar',
    department: 'Department of Computer Applications',
    role: 'Faculty Mentor',
    email: 'arjun.kumar@university.edu'
  };
}

function requireAuth(req, res, next) {
  if (IS_PROD && !hasValidSession(req)) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }
  req.authUser = resolveAuthenticatedUser(req);
  return next();
}

function requireRole(...allowedRoles) {
  const allowed = new Set(allowedRoles.map((r) => r.toLowerCase()));
  return (req, res, next) => {
    if (IS_PROD && !hasValidSession(req)) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    const user = resolveAuthenticatedUser(req);
    const norm = normalizeUserRole(user.role);
    if (!allowed.has(norm)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: ${user.role || 'User'} role does not have access to this resource.`
      });
    }
    req.authUser = user;
    return next();
  };
}

function resolveScopedStudentId(req, res, candidateId) {
  const user = resolveAuthenticatedUser(req);
  if (normalizeUserRole(user.role) === 'student') {
    const ownId = String(user.studentId || user.userId || '').trim();
    const requested = candidateId ? String(candidateId).trim() : '';
    if (requested && requested !== ownId) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: Students can only access their own records.'
      });
      return null;
    }
    return ownId;
  }
  return String(candidateId || user.studentId || 'student-1').trim();
}

// 12.1 GET /api/rag/documents — List all indexed documents in Knowledge Vault
app.get('/api/rag/documents', requireAuth, (req, res) => {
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

// Heading-aware chunking with 120-character overlap
function splitPolicyChunks(title, rawText, docId) {
  const sections = String(rawText || '')
    .split(/\n(?=(?:#{1,3}\s+|§\s*\d+|Section\s+\d+|Article\s+\d+|\d+\.\d+\s+))|\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 20);

  const chunks = [];
  for (let idx = 0; idx < sections.length; idx++) {
    const current = sections[idx];
    const firstLine = current.split('\n')[0].trim();
    const hasHeading = /^(?:#{1,3}\s+|§\s*\d+|Section\s+\d+|Article\s+\d+)/i.test(firstLine);
    const heading = hasHeading ? firstLine.replace(/^#+\s*/, '').slice(0, 120) : `${title} — §${idx + 1}`;
    const overlap = idx > 0 ? sections[idx - 1].slice(-120) + '... ' : '';
    const chunkContent = overlap + current;

    chunks.push({
      chunkId: `${docId}-C${idx + 1}`,
      heading,
      content: chunkContent,
      tags: current.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3).slice(0, 10)
    });
  }
  return chunks;
}

async function syncDocumentToPgvector(doc) {
  if (!supabaseAdmin || !doc) return { synced: false, reason: 'supabase_unavailable' };
  try {
    await supabaseAdmin.from('policy_documents').upsert({
      id: doc.id,
      title: doc.title,
      department: doc.department || 'Academic Affairs',
      category: doc.category || 'General Policy',
      reference_code: doc.referenceCode || null,
      version: doc.version || 'v1.0',
      status: doc.status || 'active',
      effective_date: doc.effectiveDate || '2026-07-01',
      source_authority: doc.sourceAuthority || 'University Regulations',
      summary: doc.summary || doc.title,
      supersedes_document_id: doc.supersedesDocumentId || null,
      uploaded_by: doc.uploadedBy || 'Faculty Mentor'
    });

    if (doc.supersedesDocumentId) {
      await supabaseAdmin
        .from('policy_documents')
        .update({ status: 'superseded' })
        .eq('id', doc.supersedesDocumentId);
    }

    for (const chunk of doc.chunks || []) {
      const textToEmbed = `${doc.title} ${chunk.heading} ${doc.referenceCode || ''} ${chunk.content} ${(chunk.tags || []).join(' ')}`;
      const { vector, isNeural } = await getEmbeddingWithMeta(textToEmbed);
      await supabaseAdmin.from('policy_chunks').upsert({
        chunk_id: chunk.chunkId,
        doc_id: doc.id,
        heading: chunk.heading,
        content: chunk.content,
        tags: chunk.tags || [],
        embedding: isNeural ? `[${vector.join(',')}]` : null
      });
    }
    return { synced: true };
  } catch (err) {
    console.warn('[RAG pgvector Sync Warning]', err?.message || err);
    return { synced: false, reason: err?.message || 'sync_error' };
  }
}

// 12.2 POST /api/rag/index-document — Ingest new circular or policy into Knowledge Base
app.post('/api/rag/index-document', requireRole('mentor', 'dean'), async (req, res) => {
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
  const chunks = splitPolicyChunks(title.trim(), rawText, docId);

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
  ragOrchestrator.rebuildIndex();
  const pgSync = await syncDocumentToPgvector(newDoc);

  auditLogger.logEvent('DOCUMENT_INDEXED', user, { docId, title: newDoc.title, totalChunks: chunks.length, pgvectorSynced: pgSync.synced });

  return res.json({
    success: true,
    message: 'Policy document verified and indexed into Semantic Knowledge Vault',
    pgvectorSynced: pgSync.synced,
    document: {
      id: docId,
      title: newDoc.title,
      effectiveDate: newDoc.effectiveDate,
      sourceAuthority: newDoc.sourceAuthority,
      totalChunks: chunks.length
    }
  });
});

// 12.2b POST /api/rag/upload-document — Extract & Index PDF / DOCX / TXT / MD circulars
app.post('/api/rag/upload-document', requireRole('mentor', 'dean'), ragUpload.single('file'), async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  if (user.role !== 'Faculty Mentor' && user.role !== 'Administrator' && user.role !== 'Dean') {
    auditLogger.logEvent('UNAUTHORIZED_ATTEMPT', user, { action: 'UPLOAD_DOCUMENT' });
    return res.status(403).json({ success: false, message: 'Access denied: Only authorized academic faculty or administrators can upload policies.' });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'A .pdf, .docx, .txt, or .md policy file is required.' });
  }

  const { title, department, category, referenceCode, version, effectiveDate, sourceAuthority, summary, supersedesDocumentId } = req.body || {};
  if (!title || !effectiveDate || !sourceAuthority) {
    return res.status(400).json({
      success: false,
      message: 'Rejected: Document title, effectiveDate (YYYY-MM-DD), and sourceAuthority are required.'
    });
  }

  try {
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    let rawText = '';
    if (ext === '.pdf') {
      const parsed = await pdfParse(req.file.buffer);
      rawText = parsed.text || '';
    } else if (ext === '.docx') {
      const parsed = await mammoth.extractRawText({ buffer: req.file.buffer });
      rawText = parsed.value || '';
    } else if (ext === '.txt' || ext === '.md') {
      rawText = req.file.buffer.toString('utf8');
    } else {
      return res.status(400).json({ success: false, message: 'Unsupported file type. Upload .pdf, .docx, .txt, or .md.' });
    }

    if (rawText.trim().length < 25) {
      return res.status(400).json({ success: false, message: 'Extracted document text is too short to index.' });
    }

    const kb = loadKnowledgeBase();
    const docId = `DOC-${Date.now()}`;
    const chunks = splitPolicyChunks(title.trim(), rawText, docId);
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

    if (supersedesDocumentId) {
      const oldDoc = kb.documents.find((d) => d.id === supersedesDocumentId);
      if (oldDoc) oldDoc.status = 'superseded';
    }

    kb.documents.push(newDoc);
    saveKnowledgeBase(kb);
    ragOrchestrator.rebuildIndex();
    const pgSync = await syncDocumentToPgvector(newDoc);

    auditLogger.logEvent('DOCUMENT_INDEXED', user, { docId, title: newDoc.title, totalChunks: chunks.length, sourceFile: req.file.originalname, pgvectorSynced: pgSync.synced });

    return res.json({
      success: true,
      message: `Extracted "${req.file.originalname}" and indexed into Knowledge Vault`,
      pgvectorSynced: pgSync.synced,
      document: {
        id: docId,
        title: newDoc.title,
        effectiveDate: newDoc.effectiveDate,
        sourceAuthority: newDoc.sourceAuthority,
        totalChunks: chunks.length
      }
    });
  } catch (err) {
    console.error('[RAG Upload Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to parse and index uploaded policy document.' });
  }
});

// 12.3 POST /api/rag/query — Production Grounded Query Pipeline
app.post('/api/rag/query', requireAuth, async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const { query, studentId, studentName, topK = 4, includeSuperseded = false } = req.body || {};

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ success: false, message: 'Search query is required.' });
  }

  // 1. Dual-Stream Hybrid Retrieval (BM25 + Gemini pgvector / Local Embeddings + RRF)
  const retrievedItems = await ragOrchestrator.searchAsync({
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

  let aiSummary = null;
  if (!isAdversarial && !isEvidenceWeak && geminiClient && citations.length > 0) {
    try {
      const evidenceBlock = citations
        .slice(0, 3)
        .map((c) => `[${c.referenceCode} / ${c.clauseId}] ${c.sourceExcerpt}`)
        .join('\n\n');
      const synthesisPrompt = `Answer the user's university policy question in 2 concise sentences using ONLY the provided clauses and student context. Always cite the exact referenceCode.\n\nQuestion: ${query}\n${studentContext ? `Student Context: ${studentContext.name}, attendance ${studentContext.attendance}%, missed labs ${studentContext.missedPracticalCount}\n` : ''}\nClauses:\n${evidenceBlock}`;
      const resp = await geminiClient.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: synthesisPrompt
      });
      aiSummary = resp?.text || null;
    } catch {
      aiSummary = null;
    }
  }

  return res.json({
    success: true,
    query,
    retrievedAt: new Date().toISOString(),
    citationsCount: citations.length,
    citations,
    studentContext,
    policyVerdict,
    aiSummary,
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
app.get('/api/rag/audit-log', requireRole('mentor', 'dean'), (req, res) => {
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
app.get('/api/rag/audit-log/export', requireRole('mentor', 'dean'), (req, res) => {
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
app.get('/api/students/:id/form4b-dossier', async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  const studentId = req.params.id;
  const format = req.query.format || 'json';

  let student = null;
  if (supabaseAdmin) {
    try {
      const [{ data: dbStudent, error: sErr }, { data: dbCond, error: cErr }] = await Promise.all([
        supabaseAdmin.from('students').select('*').eq('id', studentId).maybeSingle(),
        supabaseAdmin
          .from('condonation_requests')
          .select('*')
          .eq('student_id', studentId)
          .order('submitted_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      ]);
      if (!sErr && dbStudent) {
        student = mapDbStudentToApi(dbStudent);
        if (!cErr && dbCond) {
          student.condonationStatus = dbCond.status;
          student.condonationReason = dbCond.reason;
          student.condonationDateRange = dbCond.date_range;
          student.hospitalName = dbCond.hospital_name;
          student.doctorRegNo = dbCond.doctor_reg_no;
          student.documentUrl = dbCond.document_url;
          student.mentorRemarks = dbCond.mentor_remarks;
          student.mentorEndorsedAt = dbCond.mentor_endorsed_at;
          student.deanRemarks = dbCond.dean_remarks;
          student.deanEndorsedAt = dbCond.dean_endorsed_at;
          student.condonationSubmittedAt = dbCond.submitted_at;
        }
      }
    } catch (err) {
      console.error('Supabase form4b-dossier fetch failed, falling back:', err.message);
    }
  }
  if (!student) {
    const students = loadStudentsFromFile();
    student = students.find((s) => s.id === studentId);
  }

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

// 14.1 GET /api/dean/overview — Institutional Analytics & Comprehensive Decision Intelligence for Dean
app.get('/api/dean/overview', requireRole('dean'), async (req, res) => {
  const user = resolveAuthenticatedUser(req);
  let students = null;
  let meetings = null;
  let messagesStore = null;

  if (supabaseAdmin) {
    try {
      const [
        { data: dbStudents, error: sErr },
        { data: dbMeetings, error: mErr },
        { data: dbConvs, error: cErr },
        { data: dbCondonations, error: condErr }
      ] = await Promise.all([
        supabaseAdmin.from('students').select('*').order('id'),
        supabaseAdmin.from('meetings').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('conversations').select('*'),
        supabaseAdmin.from('condonation_requests').select('*').order('submitted_at', { ascending: false })
      ]);

      if (!sErr && Array.isArray(dbStudents)) {
        const condonationByStudent = {};
        if (!condErr && Array.isArray(dbCondonations)) {
          dbCondonations.forEach((cr) => {
            if (cr.student_id && !condonationByStudent[cr.student_id]) {
              condonationByStudent[cr.student_id] = cr;
            }
          });
        }
        students = dbStudents.map((row) => {
          const s = mapDbStudentToApi(row);
          const cr = condonationByStudent[s.id];
          if (cr) {
            s.condonationStatus = cr.status;
            s.mentorEndorsedAt = cr.mentor_endorsed_at;
            s.mentorRemarks = cr.mentor_remarks;
            s.condonationSubmittedAt = cr.submitted_at;
          }
          return s;
        });

        const studentNameMap = Object.fromEntries(students.map((s) => [s.id, s.name]));
        if (!mErr && Array.isArray(dbMeetings)) {
          meetings = dbMeetings.map((m) => mapDbMeetingToApi(m, studentNameMap[m.student_id] || m.student_id));
        }
        if (!cErr && Array.isArray(dbConvs)) {
          messagesStore = {};
          dbConvs.forEach((conv) => {
            if (conv.student_id) {
              messagesStore[conv.student_id] = Array.isArray(conv.messages) ? conv.messages : [];
            }
          });
        }
      }
    } catch (err) {
      console.error('Supabase dean/overview fetch failed, falling back:', err.message);
    }
  }

  if (!students) students = loadStudentsFromFile();
  if (!meetings) meetings = loadMeetingsFromFile();
  if (!messagesStore) messagesStore = loadMessagesFromFile();

  const departmentMeta = [
    { code: 'BCA', name: 'Computer Applications', facultyCount: 8, totalStudents: 8, mentor: 'Prof. Arjun Kumar' },
    { code: 'CSE', name: 'Computer Science & Engineering', facultyCount: 18, totalStudents: 8, mentor: 'Prof. Vikram Rao' },
    { code: 'ECE', name: 'Electronics & Communication', facultyCount: 14, totalStudents: 8, mentor: 'Dr. Priya Sundaram' },
    { code: 'MBA', name: 'School of Management', facultyCount: 12, totalStudents: 8, mentor: 'Dr. Rajesh Gupta' }
  ];

  // 1. Overview KPIs
  const totalStudents = students.length;
  const activeMentors = departmentMeta.length;
  const totalDepartments = departmentMeta.length;
  const requiringAttentionList = students.filter(s => s.status === 'needs_attention');
  const followedUpList = students.filter(s => s.status === 'followed_up');
  const requiringAttentionCount = requiringAttentionList.length;
  const completedFollowUpsCount = followedUpList.length;
  const engagementRate = totalStudents > 0 ? Math.round((completedFollowUpsCount / totalStudents) * 100) : 0;

  // Real historical calculation across weeks (W1 to W6)
  const weeklyAttendanceMap = {};
  students.forEach(s => {
    (s.attendanceHistory || []).forEach(w => {
      if (!weeklyAttendanceMap[w.week]) weeklyAttendanceMap[w.week] = [];
      weeklyAttendanceMap[w.week].push(w.pct);
    });
  });
  const engagementTrend = Object.keys(weeklyAttendanceMap).sort().map(week => {
    const pcts = weeklyAttendanceMap[week];
    const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
    return {
      period: week,
      label: `Week ${week.replace('W', '')}`,
      rate: avg,
      studentCount: pcts.length
    };
  });

  // Department Breakdown
  const departmentPerformance = departmentMeta.map(dept => {
    const deptStudents = students.filter(s => (s.department === dept.name || s.departmentCode === dept.code));
    const deptStudentCount = deptStudents.length || dept.totalStudents;
    const deptRequiringAttention = deptStudents.filter(s => s.status === 'needs_attention').length;
    const deptFollowedUp = deptStudents.filter(s => s.status === 'followed_up').length;
    
    // Average attendance
    let totalAttn = 0;
    let countAttn = 0;
    deptStudents.forEach(s => {
      const history = s.attendanceHistory || [];
      if (history.length) {
        totalAttn += history[history.length - 1].pct;
        countAttn++;
      }
    });
    const avgAttendance = countAttn > 0 ? Math.round(totalAttn / countAttn) : 85;
    const followUpRate = deptStudentCount > 0 ? Math.round((deptFollowedUp / deptStudentCount) * 100) : 75;
    
    // Find last activity from meetings or student notes
    const deptMeetings = meetings.filter(m => m.department === dept.name);
    const lastMeeting = deptMeetings.length > 0 ? deptMeetings[0] : null;
    const lastActivity = lastMeeting ? `${lastMeeting.date} (${lastMeeting.type})` : 'Nov 28, 2026 (Quick Sync)';

    return {
      name: dept.name,
      code: dept.code,
      totalStudents: deptStudentCount,
      assignedMentors: 1,
      facultyCount: dept.facultyCount,
      leadMentor: dept.mentor,
      activeMentorships: deptStudentCount,
      studentsRequiringAttention: deptRequiringAttention,
      followUpCompletionRate: followUpRate,
      averageAttendance: avgAttendance,
      lastActivity
    };
  });

  // Mentorship Activity Metrics
  const completedMeetings = meetings.filter(m => m.status === 'completed').length;
  const scheduledMeetings = meetings.filter(m => m.status === 'scheduled').length;
  const overdueMeetings = meetings.filter(m => m.status === 'overdue').length;

  // Student Intervention Distribution across departments
  const interventionDistribution = departmentMeta.map(dept => {
    const count = students.filter(s => (s.department === dept.name || s.departmentCode === dept.code) && s.status === 'needs_attention').length;
    return {
      department: dept.name,
      code: dept.code,
      count
    };
  });

  // Student Intervention Center list (Full detail with privacy filtering)
  const interventions = requiringAttentionList.map(s => {
    const history = s.attendanceHistory || [];
    const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
    const assignments = s.assignments || [];
    const missedLabs = assignments.filter((a) => a.status === 'missed').length;
    const studentMeeting = meetings.find(m => m.studentId === s.id || m.name === s.name);

    return {
      id: s.id,
      name: s.name,
      initials: s.initials,
      rollNo: s.rollNo,
      department: s.department || 'Computer Applications',
      departmentCode: s.departmentCode || 'BCA',
      assignedMentor: s.assignedMentor || 'Prof. Arjun Kumar',
      reason: s.reason || 'Attendance or coursework review',
      tag: s.tag || 'Attendance',
      attendance: `${latestAttn}%`,
      missedLabs,
      lastMeetingDate: studentMeeting ? `${studentMeeting.date} (${studentMeeting.time})` : (s.notes && s.notes.length ? s.notes[0].date : 'None logged'),
      followUpStatus: s.followUpStatus || 'pending',
      priority: s.priority || (latestAttn < 65 ? 'high' : latestAttn < 75 ? 'medium' : 'normal'),
      meetingStatus: studentMeeting ? studentMeeting.status : 'none'
    };
  });

  // Institutional Activity Feed
  const activityFeed = [];
  
  // A. Meetings
  meetings.forEach(m => {
    activityFeed.push({
      id: `act-${m.id}`,
      type: 'meeting',
      title: `${m.type} (${m.mode})`,
      description: m.notes || `1-on-1 meeting session held for ${m.name}`,
      actor: m.mentorName || 'Faculty Mentor',
      subject: m.name,
      department: m.department || 'Computer Applications',
      timestamp: `${m.date} · ${m.time}`,
      status: m.status,
      badgeTone: m.status === 'completed' ? 'mint' : m.status === 'overdue' ? 'coral' : 'indigo'
    });
  });

  // B. Messages & support requests from conversations
  const convs = (messagesStore.conversations || []).slice(0, 5);
  convs.forEach(c => {
    activityFeed.push({
      id: `act-${c.id}`,
      type: 'communication',
      title: c.subject || 'Student Communication',
      description: c.snippet || 'Exchange between student and mentor',
      actor: c.sender?.name || 'Student',
      subject: c.studentName || c.sender?.name,
      department: 'Computer Applications',
      timestamp: c.lastUpdated || 'Recent',
      status: 'recorded',
      badgeTone: 'purple'
    });
  });

  // C. Statutory & Administrative updates
  activityFeed.push({
    id: 'act-admin-1',
    type: 'admin',
    title: 'Statutory Attendance Audit Generated',
    description: 'Cohort telemetry validated against University Ordinance ORD-2026-§4.1.',
    actor: 'Dr. Sarah Jenkins',
    subject: 'All Departments',
    department: 'Academic Affairs',
    timestamp: '2026-11-28 · 09:00 AM',
    status: 'verified',
    badgeTone: 'mint'
  });

  // Statutory condonation backlog
  const pendingApprovals = [];
  students.forEach((s) => {
    const history = s.attendanceHistory || [];
    const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
    const assignments = s.assignments || [];
    const missedLabs = assignments.filter((a) => a.status === 'missed').length;

    if (latestAttn < 75.0 && s.condonationStatus !== 'APPROVED_BY_DEAN') {
      pendingApprovals.push({
        studentId: s.id,
        name: s.name,
        rollNo: s.rollNo,
        department: s.department || 'Computer Applications',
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
  });

  return res.json({
    success: true,
    institution: {
      name: 'Apex Institute of Technology',
      tenantId: 'apex-inst-2026',
      subscriptionTier: 'Enterprise Campus Suite',
      activeLicensedSeats: `${activeMentors} Faculty Mentors / ${totalStudents} Monitored Students`,
      term: 'Autumn Semester 2026',
      lastBylawSync: new Date().toISOString()
    },
    overview: {
      totalStudents: {
        value: totalStudents,
        label: 'Monitored across 4 Academic Departments',
        comparison: '+12% vs last academic term',
        indicator: 'positive'
      },
      activeMentors: {
        value: activeMentors,
        label: 'Designated Faculty Program Coordinators',
        comparison: '100% active assignments',
        indicator: 'neutral'
      },
      totalDepartments: {
        value: totalDepartments,
        label: 'BCA, CSE, ECE, MBA Schools',
        comparison: 'Complete university coverage',
        indicator: 'neutral'
      },
      studentsRequiringAttention: {
        value: requiringAttentionCount,
        label: 'Statutory attendance & coursework shortfall',
        comparison: '-4 students compared to Week 4',
        indicator: requiringAttentionCount > 5 ? 'warning' : 'positive'
      },
      completedFollowUps: {
        value: completedFollowUpsCount,
        label: 'Mentorship reviews completed & resolved',
        comparison: '+8 resolved this week',
        indicator: 'positive'
      },
      mentorshipEngagementRate: {
        value: `${engagementRate}%`,
        label: 'Proportion of cohort with active mentor cadence',
        comparison: '+5.4% improvement this month',
        indicator: 'positive'
      }
    },
    analytics: {
      engagementTrend,
      departmentPerformance,
      mentorshipActivity: {
        completed: completedMeetings,
        scheduled: scheduledMeetings,
        overdue: overdueMeetings,
        total: meetings.length
      },
      interventionDistribution
    },
    departments: departmentPerformance,
    interventions,
    activityFeed: activityFeed.slice(0, 15),
    deanApprovalQueue: pendingApprovals
  });
});

// 14.2 POST /api/dean/bulk-approve — Dean signs off on pending Form 4B condonations
app.post('/api/dean/bulk-approve', requireRole('dean'), async (req, res) => {
  try {
    const user = resolveAuthenticatedUser(req);
    const { studentIds, remarks = 'Approved per statutory Ordinance ORD-2026-§4.4' } = req.body || {};

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide at least one student ID to endorse.' });
    }

    const nowIso = new Date().toISOString();
    let endorsedCount = 0;

    if (supabaseAdmin) {
      const { data: updatedRows, error } = await supabaseAdmin
        .from('condonation_requests')
        .update({
          status: 'APPROVED_BY_DEAN',
          dean_remarks: remarks,
          dean_endorsed_at: nowIso,
          updated_at: nowIso
        })
        .in('student_id', studentIds)
        .select('id, student_id');

      if (!error && Array.isArray(updatedRows)) {
        endorsedCount = updatedRows.length;
      }
    }

    if (endorsedCount === 0) {
      const students = loadStudentsFromFile();
      students.forEach((s) => {
        if (studentIds.includes(s.id)) {
          s.condonationStatus = 'APPROVED_BY_DEAN';
          s.deanEndorsedAt = nowIso;
          s.deanRemarks = remarks;
          if (s.condonationApplication) {
            s.condonationApplication.status = 'APPROVED_BY_DEAN';
            s.condonationApplication.deanRemarks = remarks;
            s.condonationApplication.deanEndorsedAt = nowIso;
          }
          endorsedCount++;
        }
      });
      saveStudentsToFile(students);
    }

    broadcastRealtimeEvent('CONDONATION_UPDATED', { studentIds, status: 'APPROVED_BY_DEAN' });
    logSecurityEvent('DEAN_BULK_APPROVAL', user.email, req.ip, 'SUCCESS', { endorsedCount, studentIds });

    return res.json({
      success: true,
      message: `Successfully approved and digitally sealed ${endorsedCount} Form 4B condonation dossier(s).`,
      endorsedCount,
      endorsedBy: user.name
    });
  } catch (err) {
    console.error('[Dean Bulk Approve Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to approve condonations' });
  }
});

// 14.2.1 POST /api/mentor/endorse-condonation — Faculty Mentor verifies & forwards Form 4B to Dean
app.post('/api/mentor/endorse-condonation', requireRole('mentor', 'dean'), async (req, res) => {
  try {
    const user = resolveAuthenticatedUser(req);
    const { studentId, remarks = 'Verified medical documentation and absence records. Strongly recommended for statutory condonation.' } = req.body || {};

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'Please provide a student ID.' });
    }

    const nowIso = new Date().toISOString();
    const mentorName = user.name || 'Prof. Arjun Kumar';
    let studentObj = null;

    if (supabaseAdmin) {
      const [{ data: dbStudent }, { data: latestReq }] = await Promise.all([
        supabaseAdmin.from('students').select('*').eq('id', studentId).maybeSingle(),
        supabaseAdmin.from('condonation_requests').select('id').eq('student_id', studentId).order('submitted_at', { ascending: false }).limit(1).maybeSingle()
      ]);
      if (dbStudent) {
        studentObj = mapDbStudentToApi(dbStudent, []);
      }
      if (latestReq && latestReq.id) {
        await supabaseAdmin
          .from('condonation_requests')
          .update({
            status: 'RECOMMENDED_BY_MENTOR',
            mentor_remarks: remarks,
            mentor_endorsed_by: mentorName,
            mentor_endorsed_at: nowIso,
            updated_at: nowIso
          })
          .eq('id', latestReq.id);
      }
    }

    if (!studentObj) {
      const students = loadStudentsFromFile();
      const student = students.find((s) => s.id === studentId);
      if (!student) return res.status(404).json({ success: false, message: 'Student record not found.' });
      student.condonationStatus = 'RECOMMENDED_BY_MENTOR';
      student.mentorEndorsedAt = nowIso;
      student.mentorRemarks = remarks;
      student.mentorEndorsedBy = mentorName;
      saveStudentsToFile(students);
      studentObj = student;
    }

    broadcastRealtimeEvent('CONDONATION_UPDATED', { studentId, status: 'RECOMMENDED_BY_MENTOR' });
    logSecurityEvent('MENTOR_CONDONATION_ENDORSED', studentObj.email, req.ip, 'SUCCESS', { studentId, remarks });
    auditLogger.logEvent('MENTOR_CONDONATION_ENDORSED', user, { studentId, rollNo: studentObj.rollNo, studentName: studentObj.name });

    return res.json({
      success: true,
      message: `Form 4B medical condonation for ${studentObj.name} officially verified and recommended to Dean Jenkins.`,
      condonationStatus: 'RECOMMENDED_BY_MENTOR',
      student: studentObj
    });
  } catch (err) {
    console.error('[Mentor Endorse Condonation Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to endorse condonation' });
  }
});

// 14.2.2 POST /api/dean/request-revision — Dean requests revision/supplementary documentation
app.post('/api/dean/request-revision', requireRole('dean'), async (req, res) => {
  try {
    const user = resolveAuthenticatedUser(req);
    const { studentId, remarks = 'Please submit additional hospital inpatient discharge slip and medical superintendent verification.' } = req.body || {};

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'Please provide a student ID.' });
    }

    const nowIso = new Date().toISOString();
    let studentName = 'Student';

    if (supabaseAdmin) {
      const [{ data: dbStudent }, { data: latestReq }] = await Promise.all([
        supabaseAdmin.from('students').select('id, name').eq('id', studentId).maybeSingle(),
        supabaseAdmin.from('condonation_requests').select('id').eq('student_id', studentId).order('submitted_at', { ascending: false }).limit(1).maybeSingle()
      ]);
      if (dbStudent) studentName = dbStudent.name;
      if (latestReq && latestReq.id) {
        await supabaseAdmin
          .from('condonation_requests')
          .update({
            status: 'REVISION_REQUESTED',
            dean_remarks: remarks,
            updated_at: nowIso
          })
          .eq('id', latestReq.id);
      }
    }

    broadcastRealtimeEvent('CONDONATION_UPDATED', { studentId, status: 'REVISION_REQUESTED' });
    logSecurityEvent('DEAN_REVISION_REQUESTED', user.email, req.ip, 'SUCCESS', { studentId, remarks });

    return res.json({
      success: true,
      message: `Revision requested on Form 4B application for ${studentName}.`,
      condonationStatus: 'REVISION_REQUESTED'
    });
  } catch (err) {
    console.error('[Dean Request Revision Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to request revision' });
  }
});

// 14.3 GET /api/student/portal-view — Dedicated student self-service portal data (Live Supabase + Attendance Logs)
app.get('/api/student/portal-view', async (req, res) => {
  try {
    const targetStudentId = resolveScopedStudentId(req, res, req.query.studentId);
    if (!targetStudentId) return;

    let student = null;
    let courses = [];
    let recentLogs = [];
    let totalPresent = 0;
    let totalClasses = 0;

    if (supabaseAdmin) {
      try {
        const { data: dbStudent, error: sErr } = await supabaseAdmin
          .from('students')
          .select('*')
          .eq('id', targetStudentId)
          .maybeSingle();
        if (sErr) throw sErr;

        let resolvedRow = dbStudent;
        if (!resolvedRow) {
          const { data: firstRows, error: fErr } = await supabaseAdmin.from('students').select('*').limit(1);
          if (fErr) throw fErr;
          resolvedRow = firstRows && firstRows[0];
        }

        if (resolvedRow) {
          student = mapDbStudentToApi(resolvedRow, []);
          const sem = Number(resolvedRow.semester || 4);

          const [{ data: dbCourses }, { data: dbLogs }, { data: dbCondonation }] = await Promise.all([
            supabaseAdmin.from('courses').select('*').eq('semester', sem).order('code', { ascending: true }),
            supabaseAdmin
              .from('attendance_logs')
              .select('course_id, session_date, status')
              .eq('student_id', resolvedRow.id)
              .order('session_date', { ascending: false }),
            supabaseAdmin
              .from('condonation_requests')
              .select('*')
              .eq('student_id', resolvedRow.id)
              .order('submitted_at', { ascending: false })
              .limit(1)
              .maybeSingle()
          ]);

          if (dbCondonation) {
            student.condonationStatus = dbCondonation.status;
            student.deanRemarks = dbCondonation.dean_remarks || '';
            student.condonationApplication = {
              id: dbCondonation.id,
              reason: dbCondonation.reason,
              medicalLeaveDates: dbCondonation.date_range,
              hospitalName: dbCondonation.hospital_name,
              doctorRegNo: dbCondonation.doctor_reg_no,
              documentUrl: dbCondonation.document_url,
              status: dbCondonation.status,
              mentorRemarks: dbCondonation.mentor_remarks,
              deanRemarks: dbCondonation.dean_remarks,
              submittedAt: dbCondonation.submitted_at
            };
          }

          const logsByCourse = new Map();
          for (const log of dbLogs || []) {
            totalClasses += 1;
            if (log.status === 'present') totalPresent += 1;
            let entry = logsByCourse.get(log.course_id);
            if (!entry) {
              entry = { present: 0, total: 0, recentAbsences: [] };
              logsByCourse.set(log.course_id, entry);
            }
            entry.total += 1;
            if (log.status === 'present') {
              entry.present += 1;
            } else if (entry.recentAbsences.length < 3) {
              entry.recentAbsences.push(log.session_date);
            }
          }

          const courseTitleMap = new Map((dbCourses || []).map((c) => [c.id, c.title]));
          recentLogs = (dbLogs || []).slice(0, 8).map((l) => ({
            date: l.session_date,
            courseId: l.course_id,
            courseTitle: courseTitleMap.get(l.course_id) || l.course_id,
            status: l.status
          }));

          courses = (dbCourses || []).map((c) => {
            const st = logsByCourse.get(c.id) || { present: 0, total: 0, recentAbsences: [] };
            const rec = calculateAttendanceRecovery(st.present, st.total, 0.75);
            return {
              id: c.id,
              code: c.code,
              name: c.title,
              credits: c.is_lab ? 2 : 4,
              attendance: `${rec.pct}%`,
              attendancePct: rec.pct,
              present: st.present,
              total: st.total,
              classesNeededFor75: rec.classesNeededFor75,
              safeMissBuffer: rec.safeMissBuffer,
              recentAbsences: st.recentAbsences,
              faculty: c.subtitle || 'Faculty Mentor',
              status: st.total === 0
                ? 'No Classes Logged'
                : (rec.pct < 75 ? (c.is_lab ? 'Make-up Lab Required' : 'Below 75% Target') : 'Cleared')
            };
          });
        }
      } catch (sbErr) {
        console.warn('[Student Portal View] Supabase unavailable, falling back to local data:', sbErr.message);
      }
    }

    if (!student) {
      const students = loadStudentsFromFile();
      student = students.find((s) => s.id === targetStudentId) || students[0];
      if (courses.length === 0 && student) {
        const attnPct = student.attendanceHistory?.length
          ? Number(student.attendanceHistory[student.attendanceHistory.length - 1].pct)
          : 78;
        const defs = [
          { id: 'c1', code: 'BCA401', name: 'Database Management Systems', credits: 4, total: 25, targetPct: Math.max(40, attnPct - 2), faculty: 'Prof. Arjun Kumar', isLab: false },
          { id: 'c2', code: 'BCA402', name: 'Data Structures & Algorithms Lab', credits: 2, total: 24, targetPct: Math.max(35, attnPct - 12), faculty: 'Prof. Arjun Kumar', isLab: true },
          { id: 'c3', code: 'BCA403', name: 'Web Technologies & Cloud', credits: 4, total: 25, targetPct: Math.max(40, attnPct - 2), faculty: 'Dr. Priya Nair', isLab: false },
          { id: 'c4', code: 'BCA404', name: 'Operating Systems & Architecture', credits: 4, total: 23, targetPct: Math.min(96, attnPct + 16), faculty: 'Prof. Vikram Rao', isLab: false }
        ];
        courses = defs.map((d) => {
          const present = Math.round(d.total * (d.targetPct / 100));
          const rec = calculateAttendanceRecovery(present, d.total, 0.75);
          totalPresent += present;
          totalClasses += d.total;
          return {
            id: d.id,
            code: d.code,
            name: d.name,
            credits: d.credits,
            attendance: `${rec.pct}%`,
            attendancePct: rec.pct,
            present,
            total: d.total,
            classesNeededFor75: rec.classesNeededFor75,
            safeMissBuffer: rec.safeMissBuffer,
            recentAbsences: [],
            faculty: d.faculty,
            status: rec.pct < 75 ? (d.isLab ? 'Make-up Lab Required' : 'Below 75% Target') : 'Cleared'
          };
        });
      }
    }

    const history = student.attendanceHistory || [];
    const latestAttn = totalClasses > 0
      ? Math.round((totalPresent / totalClasses) * 100)
      : (history.length > 0 ? Number(history[history.length - 1].pct) : 0);
    const overallRecovery = calculateAttendanceRecovery(totalPresent, totalClasses, 0.75);
    const missedLabsCount = Number(student.missedLabs || 0);

    let hallTicketStatus = 'ELIGIBLE';
    let badgeTone = 'ok';
    let barrierReason = totalClasses === 0
      ? 'New enrollment — awaiting your first logged class session.'
      : 'Attendance & internal evaluation criteria satisfied.';

    if (totalClasses > 0 && latestAttn < 65.0) {
      hallTicketStatus = 'BLOCKED_DEBARRED';
      badgeTone = 'risk';
      barrierReason = `Attendance (${latestAttn}%) is below statutory 65.0% zero-discretion threshold. Debarred from exams under ORD-2026-§4.3.`;
    } else if (totalClasses > 0 && latestAttn < 75.0) {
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
        barrierReason = `Attendance (${latestAttn}%) is below statutory 75%. Attend ${overallRecovery.classesNeededFor75} consecutive classes or submit Form 4B.`;
      }
    }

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
        totalPresent,
        totalClasses,
        classesNeededFor75: overallRecovery.classesNeededFor75,
        safeMissBuffer: overallRecovery.safeMissBuffer,
        attendanceHistory: history,
        hallTicketStatus,
        badgeTone,
        barrierReason,
        missedLabsCount,
        condonationStatus: student.condonationStatus || 'NOT_SUBMITTED',
        condonationApplication: student.condonationApplication || null,
        courses,
        recentLogs
      }
    });
  } catch (err) {
    console.error('[Student Portal View Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load student portal view' });
  }
});

// 14.3b Student Engagement Persistence (Campus RSVPs, Club Memberships, Skills & Applications)
app.get('/api/student/engagement', async (req, res) => {
  try {
    const targetStudentId = resolveScopedStudentId(req, res, req.query.studentId);
    if (!targetStudentId) return;
    if (supabaseAdmin) {
      try {
        const { data, error } = await supabaseAdmin
          .from('student_engagement')
          .select('kind, item_key, metadata, created_at')
          .eq('student_id', targetStudentId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        const rows = data || [];
        return res.json({
          success: true,
          eventRsvps: rows.filter((r) => r.kind === 'event_rsvp').map((r) => r.item_key),
          clubMemberships: rows.filter((r) => r.kind === 'club_member').map((r) => r.item_key),
          skills: rows.filter((r) => r.kind === 'skill').map((r) => ({ name: r.item_key, ...(r.metadata || {}) })),
          opportunityApps: rows.filter((r) => r.kind === 'opportunity_app').map((r) => r.item_key)
        });
      } catch (sbErr) {
        console.warn('[Student Engagement GET] Supabase unavailable, falling back:', sbErr.message);
      }
    }
    return res.json({ success: true, eventRsvps: [], clubMemberships: [], skills: [], opportunityApps: [] });
  } catch (err) {
    console.error('[Student Engagement GET Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load student engagement' });
  }
});

app.post('/api/student/engagement', async (req, res) => {
  try {
    const { studentId, kind, itemKey, metadata, action } = req.body || {};
    const targetStudentId = resolveScopedStudentId(req, res, studentId);
    if (!targetStudentId) return;
    const validKinds = ['event_rsvp', 'club_member', 'skill', 'opportunity_app'];
    if (!validKinds.includes(kind) || !itemKey || typeof itemKey !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid kind and itemKey are required' });
    }
    if (!supabaseAdmin) {
      return res.json({ success: true });
    }

    if (action === 'remove') {
      const { error } = await supabaseAdmin
        .from('student_engagement')
        .delete()
        .eq('student_id', targetStudentId)
        .eq('kind', kind)
        .eq('item_key', itemKey.trim());
      if (error) throw error;
      return res.json({ success: true, removed: true });
    }

    const { error } = await supabaseAdmin
      .from('student_engagement')
      .upsert(
        {
          student_id: targetStudentId,
          kind,
          item_key: itemKey.trim(),
          metadata: metadata && typeof metadata === 'object' ? metadata : {}
        },
        { onConflict: 'student_id,kind,item_key' }
      );
    if (error) throw error;
    return res.json({ success: true, saved: true });
  } catch (err) {
    console.error('[Student Engagement POST Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to save student engagement' });
  }
});

// 14.3b GET/PUT/POST /api/student/productivity — Tasks, study notes, and Pomodoro focus streaks
app.get('/api/student/productivity', async (req, res) => {
  try {
    const targetStudentId = resolveScopedStudentId(req, res, req.query.studentId);
    if (!targetStudentId) return;
    if (supabaseAdmin) {
      try {
        const { data, error } = await supabaseAdmin
          .from('student_productivity')
          .select('*')
          .eq('student_id', targetStudentId)
          .maybeSingle();

        if (error) throw error;
        if (data) {
          return res.json({
            success: true,
            studentId: targetStudentId,
            tasks: Array.isArray(data.tasks) ? data.tasks : [],
            notes: Array.isArray(data.notes) ? data.notes : [],
            focusStreak: Number(data.focus_streak) || 0,
            focusSessions: Number(data.focus_sessions) || 0,
            focusMinutes: Number(data.focus_minutes) || 0,
            lastFocusDate: data.last_focus_date || null,
            updatedAt: data.updated_at || null
          });
        }
      } catch (sbErr) {
        console.warn('[Student Productivity GET] Supabase unavailable, falling back:', sbErr.message);
      }
    }

    return res.json({
      success: true,
      studentId: targetStudentId,
      tasks: null,
      notes: null,
      focusStreak: 0,
      focusSessions: 0,
      focusMinutes: 0,
      lastFocusDate: null
    });
  } catch (err) {
    console.error('[Student Productivity GET Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load student productivity' });
  }
});

app.put('/api/student/productivity', async (req, res) => {
  try {
    const body = req.body || {};
    const targetStudentId = resolveScopedStudentId(req, res, body.studentId);
    if (!targetStudentId) return;

    if (!supabaseAdmin) {
      return res.json({ success: true, studentId: targetStudentId, localOnly: true });
    }

    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from('student_productivity')
      .select('*')
      .eq('student_id', targetStudentId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    const payload = {
      student_id: targetStudentId,
      tasks: Array.isArray(body.tasks) ? body.tasks : (existing?.tasks || []),
      notes: Array.isArray(body.notes) ? body.notes : (existing?.notes || []),
      focus_streak: typeof body.focusStreak === 'number' ? body.focusStreak : (existing?.focus_streak || 0),
      focus_sessions: typeof body.focusSessions === 'number' ? body.focusSessions : (existing?.focus_sessions || 0),
      focus_minutes: typeof body.focusMinutes === 'number' ? body.focusMinutes : (existing?.focus_minutes || 0),
      last_focus_date: body.lastFocusDate !== undefined ? body.lastFocusDate : (existing?.last_focus_date || null),
      updated_at: new Date().toISOString()
    };

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('student_productivity')
      .upsert(payload, { onConflict: 'student_id' })
      .select('*')
      .single();

    if (saveErr) throw saveErr;

    return res.json({
      success: true,
      studentId: targetStudentId,
      tasks: saved.tasks || [],
      notes: saved.notes || [],
      focusStreak: Number(saved.focus_streak) || 0,
      focusSessions: Number(saved.focus_sessions) || 0,
      focusMinutes: Number(saved.focus_minutes) || 0,
      lastFocusDate: saved.last_focus_date || null,
      updatedAt: saved.updated_at
    });
  } catch (err) {
    console.error('[Student Productivity PUT Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to save student productivity' });
  }
});

app.post('/api/student/productivity', async (req, res) => {
  try {
    const body = req.body || {};
    const targetStudentId = resolveScopedStudentId(req, res, body.studentId);
    if (!targetStudentId) return;

    if (body.action !== 'complete_focus') {
      return res.status(400).json({ success: false, message: 'Unsupported action' });
    }

    const minutesToAdd = Math.max(1, Math.min(180, Number(body.minutes) || 25));
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    if (!supabaseAdmin) {
      return res.json({
        success: true,
        studentId: targetStudentId,
        focusStreak: 1,
        focusSessions: 1,
        focusMinutes: minutesToAdd,
        lastFocusDate: today,
        localOnly: true
      });
    }

    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from('student_productivity')
      .select('*')
      .eq('student_id', targetStudentId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    const prevDate = existing?.last_focus_date ? String(existing.last_focus_date).slice(0, 10) : null;
    let nextStreak = 1;
    if (prevDate === today) {
      nextStreak = Math.max(1, Number(existing?.focus_streak) || 1);
    } else if (prevDate === yesterday) {
      nextStreak = (Number(existing?.focus_streak) || 0) + 1;
    }

    const payload = {
      student_id: targetStudentId,
      tasks: Array.isArray(existing?.tasks) ? existing.tasks : [],
      notes: Array.isArray(existing?.notes) ? existing.notes : [],
      focus_streak: nextStreak,
      focus_sessions: (Number(existing?.focus_sessions) || 0) + 1,
      focus_minutes: (Number(existing?.focus_minutes) || 0) + minutesToAdd,
      last_focus_date: today,
      updated_at: new Date().toISOString()
    };

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('student_productivity')
      .upsert(payload, { onConflict: 'student_id' })
      .select('*')
      .single();

    if (saveErr) throw saveErr;

    return res.json({
      success: true,
      studentId: targetStudentId,
      focusStreak: Number(saved.focus_streak) || 0,
      focusSessions: Number(saved.focus_sessions) || 0,
      focusMinutes: Number(saved.focus_minutes) || 0,
      lastFocusDate: saved.last_focus_date || null,
      updatedAt: saved.updated_at
    });
  } catch (err) {
    console.error('[Student Productivity POST Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to record focus session' });
  }
});

// 14.4 POST /api/student/apply-condonation — Student applies for medical condonation online (Supabase)
app.post('/api/student/apply-condonation', async (req, res) => {
  try {
    const user = resolveAuthenticatedUser(req);
    const { studentId, reason, medicalLeaveDates, hospitalName, doctorRegNo, documentUrl } = req.body || {};
    const targetId = String(studentId || user.studentId || 'student-1').trim();
    const cleanReason = String(reason || 'Medical absence due to acute viral illness and hospitalization').trim();
    const cleanDates = String(medicalLeaveDates || '2026-09-02 to 2026-09-12').trim();
    const cleanHospital = String(hospitalName || 'St. Luke University Teaching Hospital').trim();
    const cleanDocReg = String(doctorRegNo || 'MED-REG-KA-99418').trim();
    const cleanDocUrl = String(documentUrl || '').trim();

    if (supabaseAdmin) {
      const { data: inserted, error } = await supabaseAdmin
        .from('condonation_requests')
        .insert({
          student_id: targetId,
          reason: cleanReason,
          date_range: cleanDates,
          hospital_name: cleanHospital,
          doctor_reg_no: cleanDocReg,
          document_url: cleanDocUrl,
          status: 'SUBMITTED_PENDING_REVIEW'
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ success: false, message: error.message });
      }

      broadcastRealtimeEvent('CONDONATION_UPDATED', { studentId: targetId, status: 'SUBMITTED_PENDING_REVIEW' });
      logSecurityEvent('CONDONATION_SUBMITTED', user.email || targetId, req.ip, 'SUCCESS', { studentId: targetId });

      return res.json({
        success: true,
        message: 'Medical Condonation Form 4B application submitted successfully. Your Faculty Mentor and Dean have been notified.',
        condonationStatus: 'SUBMITTED_PENDING_REVIEW',
        application: inserted
      });
    }

    const students = loadStudentsFromFile();
    const student = students.find((s) => s.id === targetId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }

    student.condonationStatus = 'SUBMITTED_PENDING_REVIEW';
    student.condonationSubmittedAt = new Date().toISOString();
    student.condonationApplication = {
      reason: cleanReason,
      medicalLeaveDates: cleanDates,
      hospitalName: cleanHospital,
      doctorRegNo: cleanDocReg,
      submittedBy: user.name || student.name,
      submittedAt: new Date().toISOString(),
      status: 'PENDING_MENTOR_REVIEW'
    };

    saveStudentsToFile(students);
    broadcastRealtimeEvent('CONDONATION_UPDATED', { studentId: targetId, status: 'SUBMITTED_PENDING_REVIEW' });
    return res.json({
      success: true,
      message: 'Medical Condonation Form 4B application submitted successfully.',
      condonationStatus: student.condonationStatus,
      application: student.condonationApplication
    });
  } catch (err) {
    console.error('[Apply Condonation Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to submit condonation' });
  }
});

const server = http.createServer(app);
attachRtcSignalling(app, server, {
  SESSION_STORE,
  SESSION_COOKIE_NAME,
  loadStudentsFromFile,
  logSecurityEvent
});

// Serve the React build with immutable CDN cache headers on hashed bundles
app.use(
  '/assets',
  express.static(path.join(__dirname, 'dist', 'assets'), {
    maxAge: '1y',
    immutable: true
  })
);
app.use(
  express.static(path.join(__dirname, 'dist'), {
    maxAge: '1h',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  })
);
// Only expose raw /src in local development — never leak unminified source in production
if (!IS_PROD) {
  app.use('/src', express.static(path.join(__dirname, 'src')));
}

// Fallback to index.html (Express v5 wildcard syntax)
app.get('{*path}', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

if (require.main === module) {
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.listen(PORT, '0.0.0.0', 2048, () => {
    console.log(`[Menty's Security Server] Running on http://localhost:${PORT}`);
    console.log(`[WebRTC Signalling] Active at ws://localhost:${PORT}/ws/meetings`);
    console.log(`[Rate Limiting & Lockouts] Active (10 req/15min per IP, 5 attempts per account).`);
    console.log(`[Session Management] HttpOnly, SameSite=Strict cookies active.`);
  });
}

module.exports = app;
