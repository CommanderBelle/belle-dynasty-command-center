
'use strict';
const fs = require('fs');
const path = require('path');

function createReplayStore(options = {}) {
  const filePath = options.filePath || process.env.REPLAY_STORE_PATH || path.join(__dirname, 'data', 'replay-store.json');
  const windowMs = Number(options.windowMs || process.env.REPLAY_WINDOW_MS || 5 * 60 * 1000);
  function read(now = Date.now()) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const kept = {};
      for (const [key, expiresAt] of Object.entries(parsed || {})) if (Number(expiresAt) > now) kept[key] = Number(expiresAt);
      return kept;
    } catch (err) {
      if (err.code === 'ENOENT') return {};
      throw err;
    }
  }
  function write(data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = filePath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, filePath);
  }
  return {
    filePath,
    checkAndRemember(key, now = Date.now()) {
      const data = read(now);
      if (data[key]) return false;
      data[key] = now + windowMs;
      write(data);
      return true;
    },
    clear() { try { fs.unlinkSync(filePath); } catch (err) { if (err.code !== 'ENOENT') throw err; } }
  };
}
module.exports = { createReplayStore };
