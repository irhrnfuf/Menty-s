require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabaseDownUntil = 0;
const SUPABASE_TIMEOUT_MS = 5000;
const SUPABASE_COOLDOWN_MS = 10000;

async function resilientSupabaseFetch(input, init = {}) {
  if (Date.now() < supabaseDownUntil) {
    throw new Error('Supabase circuit breaker open (network unreachable)');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS);
  try {
    const res = await fetch(input, { ...init, signal: init.signal || controller.signal });
    supabaseDownUntil = 0;
    return res;
  } catch (err) {
    const msg = String(err?.message || '') + ' ' + String(err?.cause?.code || '');
    if (err.name === 'AbortError' || /timeout|ECONNREFUSED|ENOTFOUND|fetch failed/i.test(msg)) {
      supabaseDownUntil = Date.now() + SUPABASE_COOLDOWN_MS;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

let supabaseAdmin = null;
if (supabaseUrl && supabaseServiceRoleKey && !supabaseServiceRoleKey.includes('your-service-role-key')) {
  supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: resilientSupabaseFetch }
  });
}

module.exports = { supabaseAdmin };
