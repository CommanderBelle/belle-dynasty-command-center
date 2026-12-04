'use strict';
const { spawn } = require('child_process');
const http = require('http');
const querystring = require('querystring');
const twilio = require('twilio');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const TEST_TOKEN = 'V3_9_DUMMY_TOKEN_NOT_A_REAL_SECRET';
const TEST_STORE = path.join(ROOT, 'data', 'security-test-replay.json');

function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function request({ port, path, method = 'GET', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
async function waitForHealth(port) {
  for (let i = 0; i < 30; i++) {
    try { const r = await request({ port, path: '/health' }); if (r.status === 200) return; } catch (_) {}
    await wait(100);
  }
  throw new Error(`Server on port ${port} did not become ready.`);
}
function startServer(port, configured) {
  const env = { ...process.env, PORT: String(port), PUBLIC_BASE_URL: configured ? `http://127.0.0.1:${port}` : '', TWILIO_AUTH_TOKEN: configured ? TEST_TOKEN : '', REPLAY_STORE_PATH: TEST_STORE, REPLAY_WINDOW_MS: '300000' };
  return spawn(process.execPath, ['server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
}
function stopServer(child) { if (child && !child.killed) child.kill(); }
function check(name, passed, detail) {
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);
  if (!passed) throw new Error(`${name} failed: ${detail}`);
}

(async () => {
  let server;
  try {
    server = startServer(3101, false);
    await waitForHealth(3101);
    let r = await request({ port: 3101, path: '/provider/voice/incoming', method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'CallSid=CA_TEST' });
    check('Missing backend credentials rejected', r.status === 503, `HTTP ${r.status}`);
    stopServer(server); await wait(250);

    server = startServer(3102, true);
    await waitForHealth(3102);
    r = await request({ port: 3102, path: '/health' });
    const health = JSON.parse(r.body);
    check('Health keeps live calling disabled', health.liveCalling === false, `liveCalling=${health.liveCalling}`);
    check('Health keeps secrets out of browser', health.secretsExposedToBrowser === false, `secretsExposedToBrowser=${health.secretsExposedToBrowser}`);

    const params = { CallSid: 'CA_TEST_0001', From: '+15550000001', To: '+15550000002' };
    const body = querystring.stringify(params);
    const common = { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) };

    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: common, body });
    check('Missing signature rejected', r.status === 403, `HTTP ${r.status}`);

    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: { ...common, 'X-Twilio-Signature': 'definitely-invalid' }, body });
    check('Invalid signature rejected', r.status === 403, `HTTP ${r.status}`);

    const url = 'http://127.0.0.1:3102/provider/voice/incoming';
    const signature = twilio.getExpectedTwilioSignature(TEST_TOKEN, url, params);
    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: { ...common, 'X-Twilio-Signature': signature }, body });
    check('Valid signed request accepted', r.status === 200, `HTTP ${r.status}`);
    check('Live integration remains disabled', r.body.includes('not yet enabled') && r.body.includes('<Hangup'), 'disabled-call TwiML returned');

    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: { ...common, 'X-Twilio-Signature': signature }, body });
    check('Duplicate signed event rejected', r.status === 409, `HTTP ${r.status}`);

    const badParams = { CallSid: 'BAD', From: '+15550000001', To: '+15550000002' };
    const badBody = querystring.stringify(badParams);
    const badSignature = twilio.getExpectedTwilioSignature(TEST_TOKEN, url, badParams);
    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(badBody), 'X-Twilio-Signature': badSignature }, body: badBody });
    check('Malformed signed payload rejected', r.status === 400, `HTTP ${r.status}`);

    const missingParams = { CallSid: 'CA_TEST_0002', From: '+15550000001' };
    const missingBody = querystring.stringify(missingParams);
    const missingSignature = twilio.getExpectedTwilioSignature(TEST_TOKEN, url, missingParams);
    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(missingBody), 'X-Twilio-Signature': missingSignature }, body: missingBody });
    check('Incomplete signed payload rejected', r.status === 400, `HTTP ${r.status}`);

    stopServer(server); await wait(350);
    server = startServer(3102, true);
    await waitForHealth(3102);
    r = await request({ port: 3102, path: '/provider/voice/incoming', method: 'POST', headers: { ...common, 'X-Twilio-Signature': signature }, body });
    check('Duplicate remains rejected after backend restart', r.status === 409, `HTTP ${r.status}`);

    console.log('RESULT | V3.9 persistent idempotency validation PASSED');
  } catch (error) {
    console.error('RESULT | V3.9 persistent idempotency validation FAILED');
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    stopServer(server);
    try { fs.unlinkSync(TEST_STORE); } catch (err) { if (err.code !== 'ENOENT') console.error(err.message); }
  }
})();
