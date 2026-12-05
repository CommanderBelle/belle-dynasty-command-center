'use strict';
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const twilio = require('twilio');
const { createReplayStore } = require('./replay-store');
const { createAuditLog } = require('./audit-log');
const { version: APP_VERSION } = require('./package.json');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(rateLimit({ windowMs: 60_000, limit: 60 }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '64kb' }));

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || '';
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
const LIVE_PROVIDER_ENABLED = process.env.LIVE_PROVIDER_ENABLED === 'true';
const APP_ENV = process.env.APP_ENV || 'development';
let shuttingDown = false;
const auditLog = createAuditLog();

function requireConfiguredSecrets(req, res, next) {
  if (!TWILIO_AUTH_TOKEN || !PUBLIC_BASE_URL) {
    auditLog.write('provider_request_rejected', { outcome: 'rejected', reason: 'credentials_not_configured', route: req.path, callSid: req.body && req.body.CallSid });
    return res.status(503).json({ error: 'Backend credentials are not configured.' });
  }
  next();
}

const replayStore = createReplayStore();
function validateVoicePayload(req, res, next) {
  const { CallSid, From, To } = req.body || {};
  if (!CallSid || !From || !To) { auditLog.write('provider_request_rejected', { outcome: 'rejected', reason: 'missing_required_fields', route: req.path, callSid: CallSid }); return res.status(400).json({ error: 'Missing required voice fields.' }); }
  if (!/^CA[A-Za-z0-9_]{6,}$/.test(String(CallSid))) { auditLog.write('provider_request_rejected', { outcome: 'rejected', reason: 'invalid_callsid', route: req.path, callSid: CallSid }); return res.status(400).json({ error: 'Invalid CallSid format.' }); }
  next();
}
function rejectReplay(req, res, next) {
  const key = String(req.body.CallSid);
  try {
    if (!replayStore.checkAndRemember(key)) { auditLog.write('provider_request_rejected', { outcome: 'rejected', reason: 'duplicate_event', route: req.path, callSid: key }); return res.status(409).json({ error: 'Duplicate provider event rejected.' }); }
    next();
  } catch (error) {
    auditLog.write('provider_request_rejected', { outcome: 'rejected', reason: 'replay_store_unavailable', route: req.path, callSid: key });
    return res.status(503).json({ error: 'Security state unavailable. Request rejected.' });
  }
}
function validateTwilioWebhook(req, res, next) {
  const signature = req.get('X-Twilio-Signature') || '';
  const url = PUBLIC_BASE_URL.replace(/\/$/, '') + req.originalUrl;
  const valid = twilio.validateRequest(TWILIO_AUTH_TOKEN, signature, url, req.body);
  if (!valid) { auditLog.write('provider_request_rejected', { outcome: 'rejected', reason: 'invalid_signature', route: req.path, callSid: req.body && req.body.CallSid }); return res.status(403).json({ error: 'Invalid provider signature.' }); }
  next();
}

app.get('/live', (req, res) => res.json({ service: 'belle-voice-bridge', alive: !shuttingDown, liveProviderEnabled: false }));

app.get('/ready', (req, res) => {
  if (shuttingDown) return res.status(503).json({ ready: false, reason: 'shutting_down', liveProviderEnabled: false });
  try {
    const probe = '__READINESS_PROBE__';
    replayStore.checkAndRemember(probe, Date.now() - (10 * 60 * 1000));
    auditLog.write('readiness_probe', { outcome: 'ready', reason: 'security_dependencies_available', route: '/ready', callSid: probe });
    return res.json({ ready: true,version: APP_VERSION, environment: APP_ENV, deploymentGate: 'CLOSED', liveProviderEnabled: false });
  } catch (error) {
    return res.status(503).json({ ready: false, reason: 'security_dependency_unavailable', liveProviderEnabled: false });
  }
});

app.get('/health', (req, res) => {
  const origin = req.get('Origin');
  if (origin === 'null' || origin === 'http://localhost' || origin === 'http://127.0.0.1') {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
  }
  res.json({
    service: 'belle-voice-bridge',
    status: 'candidate',
    liveCalling: false,
    liveProviderEnabled: LIVE_PROVIDER_ENABLED,
    deploymentGate: LIVE_PROVIDER_ENABLED ? 'BLOCKED_INVALID_CONFIGURATION' : 'CLOSED',
    signatureValidation: true,
    secretsExposedToBrowser: false
  });
});

app.post('/provider/voice/incoming', requireConfiguredSecrets, validateTwilioWebhook, validateVoicePayload, rejectReplay, (req, res) => {
  auditLog.write('provider_request_accepted', { outcome: 'accepted_disabled_response', reason: 'validated_test_traffic', route: req.path, callSid: req.body.CallSid });
  const response = new twilio.twiml.VoiceResponse();
  response.say('Belle voice integration is not yet enabled. Please try again later.');
  response.hangup();
  res.type('text/xml').send(response.toString());
});

app.post('/provider/voice/status', requireConfiguredSecrets, validateTwilioWebhook, (req, res) => {
  res.sendStatus(204);
});

if (LIVE_PROVIDER_ENABLED) {
  console.error('LIVE_PROVIDER_ENABLED must remain false in V4.0.');
  process.exit(78);
}
const server = app.listen(PORT, () => {
  console.log(`Belle V4.2 runtime integrity candidate listening on port ${PORT}`);
});
function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Graceful shutdown requested: ${signal}`);
  server.close(() => {
    console.log('Graceful shutdown complete.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
