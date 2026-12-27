/**
 * Hybrid Retrieval Orchestrator
 * Fuses BM25 Lexical search with Dense Semantic Embeddings using Reciprocal Rank Fusion (RRF)
 * Enforces Document Lifecycle Filtering (Active by default, Superseded/Draft optional)
 */

const { BM25Index, tokenize } = require('./bm25');
const { computeLocalEmbedding, getEmbeddingWithMeta, cosineSimilarity } = require('./embeddings');
const { reciprocalRankFusion } = require('./rrf');
const { supabaseAdmin } = require('../db/supabaseClient');

class HybridRetrievalOrchestrator {
  constructor(kbLoader) {
    this.kbLoader = kbLoader;
    this.bm25Index = new BM25Index(1.5, 0.75);
    this.allChunks = [];
    this.chunkEmbeddings = [];
    this.isIndexed = false;
  }

  rebuildIndex() {
    const kb = this.kbLoader();
    this.allChunks = [];
    this.chunkEmbeddings = [];

    (kb.documents || []).forEach((doc) => {
      (doc.chunks || []).forEach((chunk) => {
        const chunkMeta = {
          docId: doc.id,
          docTitle: doc.title,
          department: doc.department || 'Academic Affairs',
          docCategory: doc.category,
          referenceCode: doc.referenceCode,
          version: doc.version || 'v1.0',
          status: doc.status || 'active', // 'active' | 'superseded' | 'draft'
          effectiveDate: doc.effectiveDate || '2026-07-01',
          sourceAuthority: doc.sourceAuthority || 'University Regulations',
          supersedesDocumentId: doc.supersedesDocumentId || null,
          chunkId: chunk.chunkId,
          heading: chunk.heading,
          content: chunk.content,
          tags: chunk.tags || []
        };
        this.allChunks.push(chunkMeta);
        // Pre-compute local embedding for chunk
        const chunkText = `${chunkMeta.docTitle} ${chunkMeta.heading} ${chunkMeta.referenceCode} ${chunkMeta.content} ${chunkMeta.tags.join(' ')}`;
        this.chunkEmbeddings.push(computeLocalEmbedding(chunkText));
      });
    });

    this.bm25Index.buildIndex(this.allChunks);
    this.isIndexed = true;
  }

  search({ query, topK = 4, includeSuperseded = false, includeDraft = false }) {
    if (!this.isIndexed || this.allChunks.length === 0) {
      this.rebuildIndex();
    }

    if (!query || typeof query !== 'string' || !query.trim()) {
      return [];
    }

    // 1. Lexical BM25 Ranking
    const rawLexical = this.bm25Index.score(query);

    // 2. Dense Semantic Vector Ranking
    const queryVec = computeLocalEmbedding(query);
    const rawSemantic = [];
    for (let i = 0; i < this.allChunks.length; i++) {
      const sim = cosineSimilarity(queryVec, this.chunkEmbeddings[i]);
      rawSemantic.push({
        index: i,
        chunk: this.allChunks[i],
        semanticScore: sim
      });
    }
    rawSemantic.sort((a, b) => b.semanticScore - a.semanticScore);

    // 3. Reciprocal Rank Fusion
    const fused = reciprocalRankFusion(rawLexical, rawSemantic, 60);

    // 4. Lifecycle Filtering (Default to active policies only) & False-Positive Pruning
    const filtered = fused.filter((item) => {
      const status = item.chunk.status;
      if (status === 'superseded' && !includeSuperseded) return false;
      if (status === 'draft' && !includeDraft) return false;
      return true;
    });

    // 5. False-Positive Pruning:
    // If a query has negligible lexical match (e.g. single generic word like "card" or "dogs")
    // and semantic similarity is low, suppress retrievalRelevancePct to trigger refusal.
    const qTokens = require('./bm25').tokenize(query);
    const results = filtered.slice(0, topK).map((item) => {
      const chunkText = `${item.chunk.docTitle} ${item.chunk.heading} ${item.chunk.content} ${(item.chunk.tags || []).join(' ')}`.toLowerCase();
      const sharedTokens = qTokens.filter(t => chunkText.includes(t));
      
      // If fewer than 2 tokens match or BM25 score is very low without semantic backing, mark weak
      if (item.lexicalScore < 1.0 && item.semanticScore < 0.25) {
        return {
          ...item,
          retrievalRelevancePct: Math.min(22, item.retrievalRelevancePct)
        };
      }
      
      if (sharedTokens.length <= 1 && item.semanticScore < 0.20 && !item.chunk.referenceCode.toLowerCase().includes(query.toLowerCase())) {
        return {
          ...item,
          retrievalRelevancePct: Math.min(20, item.retrievalRelevancePct)
        };
      }

      // If semantic similarity is low (< 0.23) and query is long (>= 6 tokens) but shared tokens is small (<= 2) without exact phrase match
      if (qTokens.length >= 6 && sharedTokens.length <= 2 && item.semanticScore < 0.23) {
        return {
          ...item,
          retrievalRelevancePct: Math.min(25, item.retrievalRelevancePct)
        };
      }

      return item;
    });

    return results;
  }

  async searchAsync({ query, topK = 4, includeSuperseded = false, includeDraft = false }) {
    if (!this.isIndexed || this.allChunks.length === 0) {
      this.rebuildIndex();
    }

    if (!query || typeof query !== 'string' || !query.trim()) {
      return [];
    }

    const { vector, isNeural } = await getEmbeddingWithMeta(query);
    if (isNeural && supabaseAdmin) {
      try {
        const { data: rows, error } = await supabaseAdmin.rpc('match_policy_chunks', {
          query_embedding: `[${vector.join(',')}]`,
          match_count: Math.max(topK * 3, 12),
          include_superseded: includeSuperseded,
          include_draft: includeDraft
        });

        if (!error && Array.isArray(rows) && rows.length > 0) {
          const rawLexical = this.bm25Index.score(query);
          const rawSemantic = rows.map((row, index) => ({
            index,
            chunk: {
              docId: row.doc_id,
              docTitle: row.doc_title,
              department: row.department || 'Academic Affairs',
              docCategory: row.doc_category || 'General Policy',
              referenceCode: row.reference_code || '',
              version: row.version || 'v1.0',
              status: row.status || 'active',
              effectiveDate: row.effective_date || '2026-07-01',
              sourceAuthority: row.source_authority || 'University Regulations',
              supersedesDocumentId: row.supersedes_document_id || null,
              chunkId: row.chunk_id,
              heading: row.heading || '',
              content: row.content || '',
              tags: Array.isArray(row.tags) ? row.tags : []
            },
            semanticScore: Math.max(0, Math.min(1, Number(row.similarity) || 0))
          }));

          const fused = reciprocalRankFusion(rawLexical, rawSemantic, 60);
          const filtered = fused.filter((item) => {
            const status = item.chunk.status;
            if (status === 'superseded' && !includeSuperseded) return false;
            if (status === 'draft' && !includeDraft) return false;
            return true;
          });

          const qTokens = tokenize(query);
          return filtered.slice(0, topK).map((item) => {
            const chunkText = `${item.chunk.docTitle} ${item.chunk.heading} ${item.chunk.content} ${(item.chunk.tags || []).join(' ')}`.toLowerCase();
            const sharedTokens = qTokens.filter((t) => chunkText.includes(t));
            if (item.lexicalScore < 1.0 && item.semanticScore < 0.42) {
              return { ...item, retrievalRelevancePct: Math.min(24, item.retrievalRelevancePct) };
            }
            if (sharedTokens.length === 0 && item.semanticScore < 0.50) {
              return { ...item, retrievalRelevancePct: Math.min(25, item.retrievalRelevancePct) };
            }
            return item;
          });
        }
      } catch (err) {
        console.warn('[RAG] pgvector search failed, falling back to local hybrid index:', err?.message || err);
      }
    }

    return this.search({ query, topK, includeSuperseded, includeDraft });
  }
}

module.exports = {
  HybridRetrievalOrchestrator
};
