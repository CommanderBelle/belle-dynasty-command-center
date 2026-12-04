# V3.6 Security Boundary

- Never place provider credentials in index.html, script.js, or any browser-delivered file.
- Production webhook URLs must use HTTPS with a trusted certificate.
- Validate every provider webhook signature before processing the request.
- Reject missing or invalid signatures.
- Keep live calling disabled until deployment, signature validation, rate limiting, logging, and rollback tests pass.
- `.env` is intentionally excluded. Use `.env.example` only as a template.

- Local CORS allowance is limited to the non-secret `/health` endpoint; provider webhook endpoints remain outside that allowance.

## V3.7 validation rules
- Run `npm.cmd run security-test` locally before any provider deployment.
- The test harness uses dummy values only and must never be given a real Auth Token.
- Missing credentials must return 503. Missing or invalid signatures must return 403.
- A valid test signature may reach the disabled-call TwiML response only.
- Live calling remains disabled.

## V3.8 replay and payload defense
- Signature validation occurs before payload validation.
- Required voice fields are CallSid, From, and To.
- Duplicate CallSid events inside the local replay window are rejected with HTTP 409.
- The in-memory replay cache is a local validation mechanism, not a production distributed store.
- Live calling remains disabled.

## V3.9 persistent idempotency
- Replay memory is moved behind a file-backed replay-store module for local persistence testing.
- Accepted CallSid values persist through a backend process restart for the configured replay window.
- The sea-trial harness must prove the same signed CallSid returns HTTP 409 after restart.
- Production multi-instance deployment would require a shared transactional store; the local JSON store is not promoted as a production database.
- Live calling remains disabled.

## V4.0 production-readiness boundary
- Security storage failures must fail closed with HTTP 503; protection must never be bypassed.
- Security audit records use an allow-list and exclude provider tokens, phone numbers, request bodies, and personal data.
- Correlation uses a truncated one-way hash rather than a raw CallSid.
- Development/test configuration remains separate through APP_ENV and test-only paths.
- LIVE_PROVIDER_ENABLED must remain false. The backend refuses startup if it is true.
- V4.0 is not a production deployment and does not authorize live traffic.

## V4.1 deployment environment candidate
- /live answers process liveness only. /ready evaluates required security dependencies.
- Readiness fails closed with HTTP 503 when the replay security store is unavailable/corrupt or shutdown is underway.
- Graceful SIGTERM/SIGINT stops accepting new connections before process exit.
- Deployment testing must prove restart and recovery while LIVE_PROVIDER_ENABLED remains false.
