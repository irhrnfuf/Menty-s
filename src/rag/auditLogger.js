/**
 * Institutional RAG Audit Logger & Compliance Trail
 * Records queries, student accesses, document indexing, and status transitions
 */

const fs = require('fs');
const path = require('path');

const AUDIT_FILE = path.join(__dirname, '..', '..', 'data', 'rag_audit_log.json');

class RAGAuditLogger {
  constructor() {
    this.memoryLog = [];
    this.initFile();
  }

  initFile() {
    try {
      if (fs.existsSync(AUDIT_FILE)) {
        const raw = fs.readFileSync(AUDIT_FILE, 'utf8');
        this.memoryLog = JSON.parse(raw);
      } else {
        this.saveToFile();
      }
    } catch (e) {
      this.memoryLog = [];
    }
  }

  saveToFile() {
    try {
      fs.writeFileSync(AUDIT_FILE, JSON.stringify(this.memoryLog.slice(-500), null, 2), 'utf8');
    } catch (err) {
      console.warn('[AuditLog] Failed to persist log:', err.message);
    }
  }

  logEvent(type, user, details = {}) {
    const entry = {
      id: 'rag-audit-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      type, // 'POLICY_QUERY', 'STUDENT_DATA_ACCESS', 'DOCUMENT_INDEXED', 'STATUS_CHANGE', 'UNAUTHORIZED_ATTEMPT'
      user: {
        id: user ? user.id || user.userId : 'anonymous',
        role: user ? user.role : 'public',
        name: user ? user.name : 'Unauthenticated Client'
      },
      details
    };

    this.memoryLog.unshift(entry);
    if (this.memoryLog.length > 500) {
      this.memoryLog.pop();
    }
    this.saveToFile();
    return entry;
  }

  getRecentLogs(limit = 50) {
    return this.memoryLog.slice(0, limit);
  }
}

const auditLoggerInstance = new RAGAuditLogger();

module.exports = {
  auditLogger: auditLoggerInstance
};
