/**
 * Reciprocal Rank Fusion (RRF) & Hybrid Scorer
 * Formula: RRF_score(d) = sum( 1 / (k + rank_i(d)) ) with default k = 60
 */

function reciprocalRankFusion(lexicalRankings, semanticRankings, k = 60) {
  const fusedScores = new Map();

  // 1. Process Lexical Rankings (BM25)
  lexicalRankings.forEach((item, rank) => {
    const chunkId = item.chunk.chunkId;
    const rrfContribution = 1.0 / (k + (rank + 1));
    if (!fusedScores.has(chunkId)) {
      fusedScores.set(chunkId, {
        chunk: item.chunk,
        lexicalScore: item.lexicalScore,
        semanticScore: 0,
        lexicalRank: rank + 1,
        semanticRank: 9999,
        rrfScore: 0
      });
    }
    const entry = fusedScores.get(chunkId);
    entry.lexicalScore = item.lexicalScore;
    entry.lexicalRank = rank + 1;
    entry.rrfScore += rrfContribution;
  });

  // 2. Process Semantic Rankings (Cosine Similarity)
  semanticRankings.forEach((item, rank) => {
    const chunkId = item.chunk.chunkId;
    const rrfContribution = 1.0 / (k + (rank + 1));
    if (!fusedScores.has(chunkId)) {
      fusedScores.set(chunkId, {
        chunk: item.chunk,
        lexicalScore: 0,
        semanticScore: item.semanticScore,
        lexicalRank: 9999,
        semanticRank: rank + 1,
        rrfScore: 0
      });
    }
    const entry = fusedScores.get(chunkId);
    entry.semanticScore = item.semanticScore;
    entry.semanticRank = rank + 1;
    entry.rrfScore += rrfContribution;
  });

  // Convert map to sorted array
  const results = Array.from(fusedScores.values());
  results.sort((a, b) => b.rrfScore - a.rrfScore);

  // Compute normalized retrieval relevance (0 to 100%)
  const maxRrf = results.length > 0 ? results[0].rrfScore : 1;

  return results.map((item) => {
    // Relevance calculation: Combines RRF rank distribution with actual raw match signal
    const relativeRrf = item.rrfScore / (maxRrf || 1);
    
    // Lexical signal or high semantic threshold (prevent false positives on generic out-of-scope queries)
    const hasLexicalSignal = item.lexicalScore > 0;
    const isStrongSemantic = item.semanticScore >= 0.38;

    let relevancePct = 0;
    if (hasLexicalSignal || isStrongSemantic) {
      const lexicalComponent = Math.min(0.4, item.lexicalScore * 0.08);
      const semanticComponent = Math.max(0, (item.semanticScore - 0.20) * 1.0);
      relevancePct = Math.round((relativeRrf * 0.4 + lexicalComponent + semanticComponent) * 100);
      relevancePct = Math.max(35, Math.min(99, relevancePct));
    } else {
      // Weak / out-of-scope / unsupported match: low relevance (< 30% triggers refusal guardrail)
      relevancePct = Math.round(item.semanticScore * 50);
      relevancePct = Math.min(26, Math.max(5, relevancePct));
    }

    return {
      chunk: item.chunk,
      lexicalScore: parseFloat(item.lexicalScore.toFixed(3)),
      semanticScore: parseFloat(item.semanticScore.toFixed(3)),
      combinedScore: parseFloat(item.rrfScore.toFixed(4)),
      retrievalRelevancePct: relevancePct
    };
  });
}

module.exports = {
  reciprocalRankFusion
};
