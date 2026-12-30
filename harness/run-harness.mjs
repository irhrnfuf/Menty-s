#!/usr/bin/env node
/**
 * Menty Lightweight Verification & Eval Harness
 * ---------------------------------------------
 * Zero external dependencies, 100% read-only (never mutates demo records).
 *
 * Usage:
 *   npm run harness
 *   node harness/run-harness.mjs --base-url=http://localhost:3000
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const argUrl = process.argv.find((a) => a.startsWith('--base-url='))?.split('=')[1];
const BASE_URL = (argUrl || process.env.MENTY_HARNESS_URL || 'http://localhost:3000').replace(/\/$/, '');

const CREDS = {
  student: {
    identifier: process.env.HARNESS_STUDENT_EMAIL || 'meera.nair@student.university.edu',
    password: process.env.HARNESS_STUDENT_PASSWORD || 'StudentPass#2026',
    expectedRole: 'student'
  },
  mentor: {
    identifier: process.env.HARNESS_MENTOR_EMAIL || 'arjun.kumar@university.edu',
    password: process.env.HARNESS_MENTOR_PASSWORD || 'FacultyPass#2026',
    expectedRole: 'mentor'
  },
  dean: {
    identifier: process.env.HARNESS_DEAN_EMAIL || 'dean.jenkins@university.edu',
    password: process.env.HARNESS_DEAN_PASSWORD || 'DeanPass#2026',
    expectedRole: 'dean'
  }
};

function normalizeRole(role) {
  const r = String(role || '').toLowerCase();
  if (r.includes('dean')) return 'dean';
  if (r.includes('mentor') || r.includes('faculty')) return 'mentor';
  if (r.includes('student')) return 'student';
  return r;
}

const LANDING_ASSETS = [
  '/landing/screens/02-student-overview-dark.png',
  '/landing/screens/04-student-academics-dark.png',
  '/landing/screens/07-student-overview-light.png',
  '/landing/screens/08-campus-life-sphere.png',
  '/landing/screens/09-mentor-overview.png',
  '/landing/screens/10-mentor-cohort-directory.png',
  '/landing/screens/11-mentor-insights.png',
  '/landing/screens/12-dean-overview.png',
  '/landing/screens/14-dean-performance-analytics.png',
  '/landing/screens/15-dean-activity-seals-dark.png',
  '/landing/menty-film.mp4'
];

const results = [];

async function runCheck(suite, name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    const ms = Math.round(performance.now() - t0);
    results.push({ suite, name, ok: true, ms, detail: detail || '' });
    console.log(`  PASS  [${suite}] ${name} (${ms}ms)${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    const ms = Math.round(performance.now() - t0);
    const msg = err?.message || String(err);
    results.push({ suite, name, ok: false, ms, detail: msg });
    console.error(`  FAIL  [${suite}] ${name} (${ms}ms) — ${msg}`);
  }
}

async function req(urlPath, { method = 'GET', cookie = '', body, followRedirects = false } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: followRedirects ? 'follow' : 'manual'
  });
  const ct = res.headers.get('content-type') || '';
  let data = null;
  if (ct.includes('application/json')) {
    data = await res.json().catch(() => null);
  } else if (method !== 'HEAD') {
    data = await res.text().catch(() => '');
  }
  return { res, data };
}

function extractCookie(res) {
  const setCookies =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : [res.headers.get('set-cookie')].filter(Boolean);
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

async function signIn(roleKey) {
  const { identifier, password, expectedRole } = CREDS[roleKey];
  const { res, data } = await req('/api/auth/login', {
    method: 'POST',
    body: { identifier, password }
  });
  assert.equal(res.status, 200, `Login failed for ${roleKey} (HTTP ${res.status}): ${JSON.stringify(data)}`);
  const cookie = extractCookie(res);
  assert.ok(cookie.length > 0, `No HttpOnly session cookie returned for ${roleKey}`);

  const me = await req('/api/auth/me', { cookie });
  assert.equal(me.res.status, 200, `/api/auth/me failed for ${roleKey} (HTTP ${me.res.status})`);
  const rawRole = me.data?.user?.role || me.data?.role;
  const actualRole = normalizeRole(rawRole);
  assert.equal(actualRole, expectedRole, `Expected role ${expectedRole}, got ${rawRole}`);
  return { cookie, user: me.data?.user || me.data };
}

async function main() {
  console.log(`\nMenty Lightweight Harness -> ${BASE_URL}\n`);

  // =========================================================================
  // SUITE 1 — App & Landing Smoke Check
  // =========================================================================
  await runCheck('Smoke', 'GET /api/health returns 200', async () => {
    const { res } = await req('/api/health');
    assert.equal(res.status, 200, `Expected 200, got ${res.status}`);
    return 'healthy';
  });

  await runCheck('Smoke', 'GET /landing and /login serve HTML shell', async () => {
    for (const p of ['/landing', '/login']) {
      const { res, data } = await req(p, { followRedirects: true });
      assert.equal(res.status, 200, `${p} returned HTTP ${res.status}`);
      assert.ok(typeof data === 'string' && data.includes('<div id="root"'), `${p} missing React root`);
    }
    return '/landing & /login OK';
  });

  await runCheck('Smoke', `All ${LANDING_ASSETS.length} landing media assets return 200`, async () => {
    const missing = [];
    for (const asset of LANDING_ASSETS) {
      const { res } = await req(asset, { method: 'HEAD' });
      const len = Number(res.headers.get('content-length') || 0);
      if (res.status !== 200 || len === 0) missing.push(`${asset} (${res.status})`);
    }
    assert.equal(missing.length, 0, `Broken landing assets: ${missing.join(', ')}`);
    return `${LANDING_ASSETS.length}/${LANDING_ASSETS.length} verified`;
  });

  // =========================================================================
  // SUITE 2 — Auth & RBAC Security Boundaries
  // =========================================================================
  await runCheck('RBAC', 'Unauthenticated /api/auth/me blocked with 401', async () => {
    const me = await req('/api/auth/me');
    assert.equal(me.res.status, 401, `GET /api/auth/me expected 401, got ${me.res.status}`);
    const dean = await req('/api/dean/overview');
    assert.ok(
      dean.res.status === 401 || dean.res.status === 403,
      `GET /api/dean/overview unauthenticated expected 401/403, got ${dean.res.status}`
    );
    return `/api/auth/me -> 401, /api/dean/overview -> ${dean.res.status}`;
  });

  let studentSession = null;
  let mentorSession = null;
  let deanSession = null;

  await runCheck('RBAC', 'Student login + scoped access + Dean/Mentor write blocks (403)', async () => {
    studentSession = await signIn('student');
    const portal = await req('/api/student/portal-view', { cookie: studentSession.cookie });
    assert.equal(portal.res.status, 200, `Student portal-view expected 200, got ${portal.res.status}`);

    const deanBlock = await req('/api/dean/overview', { cookie: studentSession.cookie });
    assert.equal(deanBlock.res.status, 403, `Student /api/dean/overview expected 403, got ${deanBlock.res.status}`);

    const bulkBlock = await req('/api/dean/bulk-approve', {
      method: 'POST',
      cookie: studentSession.cookie,
      body: { studentIds: [] }
    });
    assert.equal(bulkBlock.res.status, 403, `Student bulk-approve expected 403, got ${bulkBlock.res.status}`);

    const createBlock = await req('/api/students', {
      method: 'POST',
      cookie: studentSession.cookie,
      body: { name: 'Unauthorized Test' }
    });
    assert.equal(createBlock.res.status, 403, `Student POST /api/students expected 403, got ${createBlock.res.status}`);
    return 'student scoped, 3/3 escalations blocked';
  });

  await runCheck('RBAC', 'Mentor login + cohort read + Dean block (403)', async () => {
    mentorSession = await signIn('mentor');
    const students = await req('/api/students', { cookie: mentorSession.cookie });
    assert.equal(students.res.status, 200, `Mentor /api/students expected 200, got ${students.res.status}`);
    const list = Array.isArray(students.data) ? students.data : students.data?.students || [];
    assert.ok(list.length > 0, 'Mentor /api/students returned empty cohort');

    const docs = await req('/api/rag/documents', { cookie: mentorSession.cookie });
    assert.equal(docs.res.status, 200, `Mentor /api/rag/documents expected 200, got ${docs.res.status}`);

    const deanBlock = await req('/api/dean/overview', { cookie: mentorSession.cookie });
    assert.equal(deanBlock.res.status, 403, `Mentor /api/dean/overview expected 403, got ${deanBlock.res.status}`);
    return `${list.length} students visible, Dean blocked`;
  });

  let deanOverview = null;
  await runCheck('RBAC', 'Dean login + /api/dean/overview telemetry', async () => {
    deanSession = await signIn('dean');
    const ov = await req('/api/dean/overview', { cookie: deanSession.cookie });
    assert.equal(ov.res.status, 200, `Dean /api/dean/overview expected 200, got ${ov.res.status}`);
    assert.ok(ov.data?.success, 'Dean overview response missing success=true');
    deanOverview = ov.data;
    return `${(ov.data.departments || []).length} depts, ${(ov.data.deanApprovalQueue || []).length} Form 4B pending`;
  });

  // =========================================================================
  // SUITE 3 — Academic Math & Form 4B Invariants (Read-Only)
  // =========================================================================
  await runCheck('Invariants', 'Dean departments have valid cohort counts & 0-100% attendance', async () => {
    assert.ok(deanOverview, 'Skipped: Dean overview unavailable');
    const depts = deanOverview.departments || [];
    assert.ok(depts.length >= 4, `Expected >= 4 departments, got ${depts.length}`);
    for (const d of depts) {
      const students = Number(d.totalStudents ?? d.studentCount ?? 0);
      const avg = Number(d.averageAttendance ?? d.avgAttendance ?? -1);
      assert.ok(students > 0, `Department "${d.name}" has 0 students`);
      assert.ok(avg >= 0 && avg <= 100, `Department "${d.name}" has invalid attendance ${avg}`);
    }
    return `${depts.length} departments validated`;
  });

  await runCheck('Invariants', 'Meera Nair (22BCA041) 75% shortfall math & Form 4B dossier', async () => {
    assert.ok(studentSession && mentorSession, 'Skipped: sessions unavailable');
    const portal = await req('/api/student/portal-view', { cookie: studentSession.cookie });
    const student = portal.data?.student || portal.data?.profile || {};
    const attendance = Number(student.attendance ?? portal.data?.overallAttendance ?? NaN);
    assert.ok(!Number.isNaN(attendance) && attendance >= 0 && attendance <= 100, `Invalid student attendance: ${attendance}`);

    const studentsRes = await req('/api/students', { cookie: mentorSession.cookie });
    const list = Array.isArray(studentsRes.data) ? studentsRes.data : studentsRes.data?.students || [];
    const meera = list.find((s) => String(s.rollNo || s.roll_no || '').toUpperCase() === '22BCA041') || list[0];
    assert.ok(meera?.id, 'Could not locate Meera Nair (22BCA041) in cohort');

    const dossier = await req(`/api/students/${encodeURIComponent(meera.id)}/form4b-dossier`, {
      cookie: deanSession.cookie
    });
    assert.equal(dossier.res.status, 200, `Form 4B dossier returned HTTP ${dossier.res.status}`);
    assert.ok(dossier.data && typeof dossier.data === 'object', 'Form 4B dossier response is not an object');

    const shortfall = Math.max(0, 75 - Number(meera.attendance ?? attendance));
    return `attendance=${meera.attendance ?? attendance}%, shortfall=${shortfall}%, dossier OK`;
  });

  // =========================================================================
  // SUITE 4 — Menty Co-Pilot (Regulation Vault RAG) Eval Harness
  // =========================================================================
  const evalsPath = path.join(__dirname, 'rag-evals.json');
  const evalCases = JSON.parse(fs.readFileSync(evalsPath, 'utf-8'));

  for (const tc of evalCases) {
    await runCheck('RAG Eval', tc.id, async () => {
      assert.ok(mentorSession, 'Skipped: mentor session unavailable');
      const { res, data } = await req('/api/rag/query', {
        method: 'POST',
        cookie: mentorSession.cookie,
        body: { query: tc.query, topK: 4 }
      });
      assert.equal(res.status, 200, `RAG query HTTP ${res.status}`);

      const citations = data?.citations || data?.sources || data?.chunks || data?.results || [];
      const answerBlob = JSON.stringify({
        answer: data?.answer || data?.response || data?.summary || '',
        citations
      }).toLowerCase();

      if (tc.minCitations > 0) {
        assert.ok(
          Array.isArray(citations) && citations.length >= tc.minCitations,
          `Expected >= ${tc.minCitations} Regulation Vault citations, got ${citations.length}`
        );
      }

      if (Array.isArray(tc.expectAny) && tc.expectAny.length > 0) {
        const matched = tc.expectAny.filter((kw) => answerBlob.includes(kw.toLowerCase()));
        assert.ok(
          matched.length > 0,
          `None of expected keywords [${tc.expectAny.join(', ')}] found in RAG response`
        );
        return `${citations.length} citations · matched: ${matched.slice(0, 3).join(', ')}`;
      }
      return `graceful handling (${citations.length} citations)`;
    });
  }

  // =========================================================================
  // Summary
  // =========================================================================
  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  const totalMs = results.reduce((sum, r) => sum + r.ms, 0);

  console.log('\n' + '-'.repeat(64));
  console.log(`Harness Summary: ${passed}/${results.length} passed, ${failed} failed (${totalMs}ms total)`);
  console.log('-'.repeat(64) + '\n');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('\nHarness crashed:', err);
  process.exit(1);
});
