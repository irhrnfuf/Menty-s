import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Menty 1,000-Concurrent-User Load Test (k6)
 *
 * Install k6: https://grafana.com/docs/k6/latest/set-up/install-k6/
 * Run locally or against staging:
 *   k6 run loadtest/k6-1000-users.js
 *   BASE_URL=https://your-staging-url.com k6 run loadtest/k6-1000-users.js
 */
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '30s', target: 100 },  // Warm-up
    { duration: '1m', target: 500 },   // Mid-morning load
    { duration: '1m', target: 1000 },  // Peak 9:00 AM exam-day spike (1,000 concurrent users)
    { duration: '2m', target: 1000 },  // Sustained soak at 1,000 users
    { duration: '30s', target: 0 }     // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<400', 'p(99)<900'],
    http_req_failed: ['rate<0.01']
  }
};

export default function () {
  // 1. Health check (load balancer probe)
  const health = http.get(`${BASE_URL}/api/health`);
  check(health, { 'health 200': (r) => r.status === 200 });

  // 2. Landing / SPA shell (cached at CDN in production)
  const appShell = http.get(`${BASE_URL}/`);
  check(appShell, { 'app shell 200': (r) => r.status === 200 });

  // 3. Simulated user think-time (realistic browsing cadence)
  sleep(1 + Math.random() * 2);
}
