/**
 * Dense Semantic Embeddings Engine
 * Supports:
 * 1. High-speed local semantic feature projection (cosine similarity)
 * 2. Optional external provider API (OpenAI / Google / custom) via process.env.EMBEDDING_API_KEY
 */

const crypto = require('crypto');
const { tokenize } = require('./bm25');
const { geminiClient } = require('../ai/geminiClient');

const VECTOR_DIM = 64; // Local hash projection dimension
const EMBEDDING_DIM = 768; // Neural embedding dimension (pgvector vector(768))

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

// Neural embedding via Gemini (@google/genai) with automatic local fallback
async function getEmbeddingWithMeta(text) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    return { vector: computeLocalEmbedding(''), isNeural: false, dim: VECTOR_DIM };
  }

  if (geminiClient) {
    try {
      const response = await geminiClient.models.embedContent({
        model: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
        contents: cleanText,
        config: { outputDimensionality: EMBEDDING_DIM }
      });
      const values = response?.embeddings?.[0]?.values || response?.embedding?.values;
      if (Array.isArray(values) && values.length === EMBEDDING_DIM) {
        return { vector: values, isNeural: true, dim: EMBEDDING_DIM };
      }
    } catch (err) {
      console.warn('[Embeddings] Gemini embedContent failed, falling back to local projection:', err?.message || err);
    }
  }

  return { vector: computeLocalEmbedding(cleanText), isNeural: false, dim: VECTOR_DIM };
}

async function getEmbedding(text) {
  const { vector } = await getEmbeddingWithMeta(text);
  return vector;
}

module.exports = {
  computeLocalEmbedding,
  getEmbedding,
  getEmbeddingWithMeta,
  cosineSimilarity,
  VECTOR_DIM,
  EMBEDDING_DIM
};
