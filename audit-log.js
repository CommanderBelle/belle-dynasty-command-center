'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
function createAuditLog(options = {}) {
  const filePath = options.filePath || process.env.AUDIT_LOG_PATH || path.join(__dirname, 'logs', 'security-audit.jsonl');
  function safe(value) { return String(value || '').replace(/[\r\n\t]/g, ' ').slice(0, 120); }
  function correlation(value) { return crypto.createHash('sha256').update(String(value || '')).digest('hex').slice(0, 16); }
  function write(event, details = {}) {
    const allowed = { timestamp: new Date().toISOString(), event: safe(event), outcome: safe(details.outcome), reason: safe(details.reason), route: safe(details.route), environment: safe(process.env.APP_ENV || 'development'), correlationId: correlation(details.callSid) };
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.appendFileSync(filePath, JSON.stringify(allowed) + '\n');
  }
  return { filePath, write };
}
module.exports = { createAuditLog };
