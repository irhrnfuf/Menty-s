/**
 * BM25 Lexical Ranking Engine for Institutional Policies
 * Standard Okapi BM25 implementation (k1 = 1.5, b = 0.75)
 */

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he', 'in', 'is', 'it',
  'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with', 'what', 'can', 'how', 'does',
  'do', 'i', 'my', 'me', 'we', 'our', 'you', 'your', 'this', 'there', 'which', 'who', 'whom',
  'policy', 'university', 'rules', 'rule', 'under', 'student', 'inside'
]);

function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s§%.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

class BM25Index {
  constructor(k1 = 1.5, b = 0.75) {
    this.k1 = k1;
    this.b = b;
    this.documents = []; // array of chunk objects
    this.docLengths = [];
    this.avgDocLength = 0;
    this.docFreqs = new Map(); // term -> count of docs containing term
    this.termFreqs = []; // array of Map(term -> freq) per doc
  }

  buildIndex(chunks) {
    this.documents = chunks;
    this.docLengths = [];
    this.docFreqs.clear();
    this.termFreqs = [];

    let totalLength = 0;

    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      // Index title, heading, content, referenceCode, and tags
      const fullText = `${c.docTitle || ''} ${c.heading || ''} ${c.referenceCode || ''} ${c.content || ''} ${(c.tags || []).join(' ')}`;
      const tokens = tokenize(fullText);
      const len = tokens.length;
      this.docLengths.push(len);
      totalLength += len;

      const tf = new Map();
      const uniqueInDoc = new Set();

      tokens.forEach((t) => {
        tf.set(t, (tf.get(t) || 0) + 1);
        uniqueInDoc.add(t);
      });

      this.termFreqs.push(tf);

      uniqueInDoc.forEach((t) => {
        this.docFreqs.set(t, (this.docFreqs.get(t) || 0) + 1);
      });
    }

    this.avgDocLength = chunks.length > 0 ? totalLength / chunks.length : 0;
  }

  score(query) {
    const queryTokens = tokenize(query);
    const N = this.documents.length;
    if (N === 0 || queryTokens.length === 0) return [];

    const scores = [];

    for (let i = 0; i < N; i++) {
      let docScore = 0;
      const tfMap = this.termFreqs[i];
      const docLen = this.docLengths[i];
      const chunk = this.documents[i];

      queryTokens.forEach((t) => {
        const tf = tfMap.get(t) || 0;
        if (tf > 0) {
          const df = this.docFreqs.get(t) || 0;
          // Standard IDF formula with smoothing
          const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
          const num = tf * (this.k1 + 1);
          const denom = tf + this.k1 * (1 - this.b + this.b * (docLen / (this.avgDocLength || 1)));
          docScore += idf * (num / denom);

          // Boost exact match on section/clause reference code (e.g. §4.1)
          if (chunk.referenceCode && chunk.referenceCode.toLowerCase().includes(t)) {
            docScore += 3.5;
          }
          // Boost exact match on clause heading
          if (chunk.heading && chunk.heading.toLowerCase().includes(t)) {
            docScore += 2.0;
          }
        }
      });

      scores.push({
        index: i,
        chunk: this.documents[i],
        lexicalScore: docScore
      });
    }

    return scores.sort((a, b) => b.lexicalScore - a.lexicalScore);
  }
}

module.exports = {
  BM25Index,
  tokenize
};
