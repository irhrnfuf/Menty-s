const fs = require('fs');
const fsp = fs.promises;

/**
 * High-concurrency cached JSON store with serialized async atomic writes.
 *
 * Why this matters for 1,000+ concurrent users:
 * - Reads serve from warm memory (~0.01ms) instead of blocking Node's single-threaded
 *   event loop with fs.readFileSync() + JSON.parse() on every request.
 * - Writes update memory immediately and flush to disk asynchronously through a
 *   per-file Promise queue using atomic temp-file rename, preventing both event-loop
 *   stalls and file corruption when multiple requests write simultaneously.
 */
const cache = new Map();
const writeQueues = new Map();

function cloneValue(val) {
  if (typeof structuredClone === 'function') {
    return structuredClone(val);
  }
  return JSON.parse(JSON.stringify(val));
}

function readJsonCached(filePath, fallbackValue) {
  if (cache.has(filePath)) {
    return cloneValue(cache.get(filePath));
  }
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      cache.set(filePath, parsed);
      return cloneValue(parsed);
    }
  } catch (err) {
    console.error(`[jsonStore] Error reading ${filePath}:`, err.message);
  }
  return cloneValue(fallbackValue);
}

function writeJsonAsync(filePath, data, { mode } = {}) {
  const snapshot = cloneValue(data);
  cache.set(filePath, snapshot);

  const prev = writeQueues.get(filePath) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      const payload = JSON.stringify(snapshot, null, 2);
      const opts = mode ? { encoding: 'utf8', mode } : { encoding: 'utf8' };
      await fsp.writeFile(tmpPath, payload, opts);
      await fsp.rename(tmpPath, filePath);
    })
    .catch((err) => {
      console.error(`[jsonStore] Async write failed for ${filePath}:`, err.message);
    });

  writeQueues.set(filePath, next);
  return true;
}

module.exports = {
  readJsonCached,
  writeJsonAsync
};
