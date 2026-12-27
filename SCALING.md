# Scaling Menty to 1,000+ Simultaneous Users

This guide explains how Menty handles high concurrency — what is already built into the codebase, and the exact infrastructure steps to turn on before a 1,000+ user launch.

---

## 1. What We Just Built Into `server.js`

1. **Non-blocking cached JSON store (`src/utils/jsonStore.js`)**
   - **Why:** Node.js runs JavaScript on a single thread. Previously, `fs.readFileSync()` / `fs.writeFileSync()` froze the entire server on every read/write and risked corrupting JSON files when two users saved at the same millisecond.
   - **How it works now:** Reads serve from warm memory (`~0.01ms` instead of `5–15ms` disk reads), and writes flush to disk asynchronously via a serialized per-file queue with atomic temp-file renames.
2. **Built-in Gzip Response Compression**
   - **Why:** Compresses JSON API payloads and JS/CSS/HTML responses by ~70% on the fly, cutting bandwidth and speeding up loads on campus Wi-Fi.
3. **Immutable Asset Caching (`Cache-Control`)**
   - **Why:** Vite adds content hashes to every built file in `dist/assets/*`. Setting `Cache-Control: public, max-age=31536000, immutable` lets browsers and CDNs cache bundles for a full year so 1,000 refreshing students don't re-download the app from Node.
4. **Tiered Rate Limiting (`authLimiter`, `apiLimiter`, `aiLimiter`)**
   - **Why:** Protects login endpoints from brute force, general `/api/*` endpoints from floods (`240 req/min` per IP), and AI/RAG endpoints (`/api/ai/*`, `/api/rag/query`) from exhausting your Gemini API quota (`20 req/min` per IP).

---

## 2. Production Checklist for 1,000+ Concurrent Users

When deploying for a real university cohort (1,000+ simultaneous users), enable these 4 infrastructure layers:

| Layer | Why you need it | Recommended Setup |
| --- | --- | --- |
| **Database** | JSON files only live on one machine. A real DB handles concurrent writes safely across replicas. | **Supabase Postgres** with **Transaction Pooler (PgBouncer)** enabled (`?pgbouncer=true`) so 1,000 users share a small connection pool. |
| **Shared State (Redis)** | In-memory `Map()` sessions and rate limits don't share across multiple servers. | **Upstash Redis** for `SESSION_STORE`, `rate-limit-redis`, and WebRTC room pub/sub. |
| **Horizontal Replicas** | One Node process comfortably handles ~500–800 concurrent active users; 2–4 replicas give headroom for 9:00 AM login spikes. | Deploy 2–4 containers (Railway, Render, Fly.io, or Cloud Run) using the existing `Dockerfile` + `/api/health` readiness probe. |
| **CDN Edge** | Offloads ~90% of bandwidth (JS bundles, images, Forest audio) before traffic reaches Express. | Put **Cloudflare** in front of your domain, or host `dist/` on **Vercel / Cloudflare Pages**. |

### Optional: Faster Login Under Massive 9:00 AM Spikes
`bcryptjs` (pure JS, cost 12) uses ~300ms of main-thread CPU per login. If 500+ students click Sign In in the same 10 seconds, either:
- Swap `bcryptjs` → native `bcrypt` (runs in Node's worker threads, ~4–5× faster), **or**
- Delegate login to **Supabase Auth** (stateless JWTs verified in `<1ms`).

---

## 3. How to Load-Test Before Launch

We included a ready-to-run **k6** script at `loadtest/k6-1000-users.js` that ramps smoothly from 100 → 500 → **1,000 concurrent virtual users**:

```bash
# Against local production server (npm start)
k6 run loadtest/k6-1000-users.js

# Against your deployed staging URL
BASE_URL=https://your-staging-domain.com k6 run loadtest/k6-1000-users.js
```

**Target pass criteria:**
- `p(95)` response time `< 400ms`
- Failed requests `< 1%`
- Stable RAM usage in `/api/health` over a 5-minute soak
