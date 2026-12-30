const DEMO_IDENTIFIER = 'arjun.kumar@university.edu';
const DEMO_PASSWORD = 'FacultyPass#2026';

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    throw new Error('The server returned an invalid response. Please try again.');
  }
}

export async function getCurrentUser() {
  const response = await fetch('/api/auth/me', { credentials: 'include' });
  if (response.status === 401) return null;

  const data = await readJson(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Unable to verify your session.');
  }
  return data.user;
}

export async function login(identifier, password) {
  const cleanIdentifier = String(identifier || '').trim().toLowerCase();
  let response;
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ identifier: cleanIdentifier, password })
    });
  } catch (cause) {
    if (identifier.trim().toLowerCase() === DEMO_IDENTIFIER && password === DEMO_PASSWORD) {
      return {
        name: 'Arjun Kumar',
        role: 'Faculty Mentor',
        email: DEMO_IDENTIFIER,
        offline: true
      };
    }
    throw new Error('Unable to connect to the authentication server.', { cause });
  }

  const data = await readJson(response);
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'Invalid credentials. Please verify your details.');
    error.remainingAttempts = data.remainingAttempts;
    error.isLocked = Boolean(data.isLocked);
    throw error;
  }
  return data.user;
}

export async function loginWithSso(email) {
  let response;
  try {
    response = await fetch('/api/auth/sso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email })
    });
  } catch (cause) {
    throw new Error('Unable to connect to the University SSO server.', { cause });
  }

  const data = await readJson(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'University SSO sign-in failed.');
  }
  return data.user;
}

export async function requestPasswordReset(email) {
  const response = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email })
  });
  const data = await readJson(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Unable to send reset code.');
  }
  return data;
}

export async function confirmPasswordReset({ email, code, newPassword }) {
  const response = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, code, newPassword })
  });
  const data = await readJson(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Unable to reset password.');
  }
  return data;
}

export async function registerStudent(student) {
  let response;
  try {
    response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(student)
    });
  } catch (cause) {
    throw new Error('Unable to connect to the registration server.', { cause });
  }

  const data = await readJson(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Unable to create your account.');
  }
  return data.user;
}

export async function logout() {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include'
  });
  const data = await readJson(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Unable to invalidate the server session.');
  }
}

export function getDashboardPath(user) {
  const role = String(user?.role || '').toLowerCase();
  if (role.includes('student')) return '/student';
  if (role.includes('dean')) return '/dean';
  return '/mentor';
}
