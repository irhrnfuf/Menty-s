/**
 * Dense Semantic Embeddings Engine
 * Supports:
 * 1. High-speed local semantic feature projection (cosine similarity)
 * 2. Optional external provider API (OpenAI / Google / custom) via process.env.EMBEDDING_API_KEY
 */

const crypto = require('crypto');
const { tokenize } = require('./bm25');

const VECTOR_DIM = 64; // Feature projection dimension

// Deterministic semantic hash projection (n-gram + token hashing)
function computeLocalEmbedding(text) {
  const vec = new Float32Array(VECTOR_DIM);
  if (!text || typeof text !== 'string') return Array.from(vec);

  const clean = text.toLowerCase();
  const tokens = tokenize(clean);

  // 1. Unigram feature hash
  tokens.forEach((t) => {
    const hash = crypto.createHash('md5').update(t).digest();
    const idx = (hash[0] | (hash[1] << 8)) % VECTOR_DIM;
    const sign = hash[2] % 2 === 0 ? 1.0 : -1.0;
    vec[idx] += sign * (1.0 + Math.min(t.length, 10) * 0.1);
  });

  // 2. Character 3-gram feature hash for semantic stem / typo resilience
  for (let i = 0; i < clean.length - 2; i++) {
    const trigram = clean.substring(i, i + 3);
    if (!trigram.includes(' ')) {
      const hash = crypto.createHash('md5').update(trigram).digest();
      const idx = (hash[0] | (hash[1] << 8)) % VECTOR_DIM;
      const sign = hash[2] % 2 === 0 ? 0.3 : -0.3;
      vec[idx] += sign;
    }
  }

  // 3. Normalize vector (L2 norm)
  let norm = 0;
  for (let i = 0; i < VECTOR_DIM; i++) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < VECTOR_DIM; i++) {
      vec[i] /= norm;
    }
  }

  return Array.from(vec);
}

// Cosine similarity between two unit vectors
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
  }
  return Math.max(0, Math.min(1.0, dot));
}

// Optional external API embedding if configured, otherwise fallback to local
async function getEmbedding(text) {
  const apiKey = process.env.EMBEDDING_API_KEY;
  const apiUrl = process.env.EMBEDDING_API_URL;

  if (apiKey && apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({ input: text, model: process.env.EMBEDDING_MODEL || 'text-embedding-3-small' })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.data && data.data[0] && data.data[0].embedding) {
          return data.data[0].embedding;
        }
      }
    } catch (err) {
      console.warn('[Embeddings] External API failed, falling back to local projection:', err.message);
    }
  }

  return computeLocalEmbedding(text);
}

module.exports = {
  computeLocalEmbedding,
  getEmbedding,
  cosineSimilarity,
  VECTOR_DIM
};
