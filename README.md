# Belle Dynasty AI Switchboard V1

## What this build is
A working local browser prototype for intake, BDMSR routing, escalation guidance, and a local case log. It preserves the recovered ideas without claiming a live AI or telephone connection.

## Run it
1. Unzip the package.
2. Open `index.html` in Microsoft Edge or Chrome.
3. Enter a simulated caller request and select **Run BDMSR Routing**.

## Important
- This version does not answer real telephone calls.
- Saved cases use browser `localStorage`; do not enter sensitive personal or financial data.
- The displayed Fleet Admiral control is a restored interface element, not a live Copilot connection.

## Next controlled phase
Connect the tested routing rules to a backend, secure database, authentication, and a telephone provider. Twilio's current browser Voice SDK can make and receive calls, but it requires a server, access tokens, a TwiML application, and a configured VoiceUrl. Do not place account credentials in front-end JavaScript.

## V2 changes
- Preserves the tested V1 routing behavior.
- Displays callback number on saved Case Queue cards.
- Removes the stale 'Awaiting incoming-call details' placeholder after a routing decision is generated.

## V2.1 Receptionist Layer
- Adds a simulated receptionist greeting and activation control above the proven intake form.
- Does not use the microphone, speech recognition, AI services, or a live phone line yet.
- Existing BDMSR routing and logging logic remains intact.

## V2.2 Plain-language routing simulation
- Adds a caller-says text box and deterministic keyword interpreter.
- Interpreter maps plain-language text to an existing BDMSR request type and copies the caller statement into notes.
- Unrecognized language routes to Other or unclear rather than guessing.
- This is not an AI model, speech recognition, microphone input, or live telephony.

### V2.3 Confirmation before routing
- Requires caller confirmation after interpretation and before BDMSR routing is enabled.
- No, clarify keeps routing disabled so the request can be corrected and interpreted again.
- Existing BDMSR route definitions remain unchanged.

#### V2.4 Clarification loop
- No, clarify keeps BDMSR locked, clears the prior statement and notes, and asks the caller for more detail.
- The revised statement must be interpreted and confirmed again before routing is enabled.
- Existing BDMSR route definitions remain unchanged.

##### V2.5 Call Context
- Preserves the original request, clarification request, revised caller statement, confirmed issue, and final BDMSR route during one simulated call.
- Displays the active call timeline in the intake panel.
- Saves the call context into the local case record under an expandable Call context section.
- Existing BDMSR route definitions remain unchanged.

###### V2.6 Case Resolution State
- New saved cases start with status New.
- Case Queue supports New, Routed, In Progress, Resolved, and Escalated states.
- Status updates are stored locally with a timestamped history.
- Existing BDMSR routes and V2.5 call-context behavior remain unchanged.

#### V2.7 Status Sync
- The Case Queue status dropdown now renders the case's committed status as selected.
- This corrects the V2.6 UI mismatch where the badge could show Routed, In Progress, Resolved, or Escalated while the dropdown visually returned to New.
- Existing case lifecycle, Call Context, and BDMSR routing logic remain unchanged.

##### V2.8 Case Resolution Notes
- Adds resolution/escalation notes and Follow-up Yes/No to each case.
- Resolved or Escalated cases require a non-empty note before the outcome note can be saved.
- Resolution-note saves receive a timestamp and are added to the local case status history.
- Existing routing, Call Context, lifecycle states, and V2.7 status synchronization remain unchanged.

####### V2.9 Follow-Up Queue
- Cases saved with Follow-up Yes appear in a dedicated Follow-Up Queue.
- New follow-ups begin as Pending and contribute to the pending count.
- Follow-ups can be marked Completed, preserving a completion timestamp in local case history.
- Follow-up state persists locally across refreshes.
- V2.8 resolution notes, status synchronization, Call Context, and BDMSR routing remain unchanged.

######## V3.0 Case History
- Adds an expandable Case history section to each saved case.
- Displays the timestamped status history already recorded by previous versions, including lifecycle updates, saved resolution notes, and follow-up completion events where present.
- Existing V2.9 Follow-Up Queue, resolution notes, status sync, Call Context, and BDMSR routing remain unchanged.

######### V3.1 Executive Escalation Gate
- Adds identity, purpose, and authorization checks to each saved case.
- Gate outcomes are Remain with Customer Support, Escalate to Division Lead, and Executive Review Eligible.
- Executive Review Eligible requires an Escalated case, documented identity and purpose, an executive/authorized BDMSR route, and confirmed authorization.
- Executive Review Eligible does not automatically connect a caller to Don.
- Gate evaluations are timestamped in Case history.
- V3.0 Case History and all earlier workflows remain unchanged.

########## V3.2 AI Avatar Notification and Expected Caller List
- Adds a local Expected / Authorized Caller List with name, phone, and purpose.
- Cases marked Executive Review Eligible appear in an AI Avatar Executive Notifications panel.
- Notifications show whether the saved case matches the expected-caller list by caller name or normalized phone number.
- Don's simulated decisions are Accept for Review, Review Later, Return to Division, and Complete Review.
- A notification never creates automatic access to Don.
- Executive decisions are timestamped in Case History and persist locally.
- V3.1 Executive Gate and all earlier workflows remain unchanged.

########### V3.3 Avatar Decision Workflow
- Don's Avatar-panel decision now drives a separate executive workflow state.
- Accept for Review -> Executive Review Active.
- Review Later -> Held for Later Review.
- Return to Division -> Returned to Division Lead.
- Complete Review -> Executive Review Closed.
- Each decision and resulting workflow state is timestamped in Case History and persists locally.
- V3.2 recognition and Executive Gate safeguards remain unchanged.

############ V3.4 Call Session Control Simulation
- Adds a simulated incoming-call session above the existing receptionist workflow.
- States are Idle, Ringing, Connected, and Ended.
- Answer Call copies the simulated caller name and phone number into Receptionist Intake.
- When answered, the session checks the existing Expected / Authorized Caller List and displays recognition status.
- This remains a local simulation. It does not connect to a telephone carrier, microphone, speech recognition, or live AI service.
- V3.3 Avatar Decision Workflow and all earlier safeguards remain unchanged.

############# V3.5 Voice Bridge Readiness
- Adds a local voice-provider adapter simulation without creating a real carrier connection.
- Simulates provider events, session identifiers, speech-to-text transcript handoff, Avatar-response handoff, and call-ended events.
- A simulated transcript can be copied into the existing Receptionist Intake for normal interpretation, confirmation, and BDMSR routing.
- The interface explicitly prohibits provider credentials in front-end code.
- This build does not use a microphone, live audio, WebSockets, speech recognition, text-to-speech, a telephone carrier, or an external AI service.
- V3.4 Call Session Control and all promoted workflows remain unchanged.

############## V3.6 Secure Live-Provider Integration Candidate
- Adds a secure backend scaffold and a browser-side health-boundary verifier.
- Provider credentials remain server-side in environment variables and are never exposed to the browser.
- Incoming provider webhooks are rejected unless signature validation succeeds.
- HTTPS is required in production; localhost is allowed only for development testing.
- Live calling remains disabled. No telephone number, carrier account, microphone, media stream, STT, TTS, or external AI service is activated by this build.
- V3.5 Voice Bridge Readiness and all promoted workflows remain unchanged.

### V3.6 boundary correction
- The non-secret /health endpoint now permits local development reads from a file-origin browser page (`Origin: null`) and localhost origins only.
- Provider webhook endpoints are unchanged and do not receive this CORS allowance.
- Live calling remains disabled.

############### V3.7 Provider Security Validation
- Adds an automated local security test harness for the provider webhook lock.
- Tests missing backend credentials -> HTTP 503.
- Tests configured credentials with a missing signature -> HTTP 403.
- Tests an invalid signature -> HTTP 403.
- Tests a correctly signed provider request -> accepted, while the response still states that live integration is not enabled and ends the call.
- Confirms the public health endpoint reports liveCalling false and secretsExposedToBrowser false.
- Uses temporary test-only values supplied to child processes; no real carrier credentials are included.
- V3.6 corrected health-boundary behavior and all promoted Switchboard workflows remain unchanged.

################ V3.8 Replay and Payload Defense
- Preserves all V3.7 signature and credential validation tests.
- Adds required-field validation for CallSid, From, and To after signature validation.
- Rejects malformed signed payloads with HTTP 400.
- Rejects duplicate CallSid events inside a five-minute local replay window with HTTP 409.
- Replay keys expire automatically from the in-memory cache.
- No database, live provider, telephone number, or real credential is activated.
- Live calling remains disabled.

################# V3.9 Persistent Idempotency Validation
- Replaces the V3.8 in-memory replay Map with a file-backed local replay-store boundary.
- Accepted CallSid entries are written to a local JSON store with expiration timestamps.
- V3.9 sea trials stop and restart the backend, then submit the same correctly signed CallSid again.
- The repeated CallSid must remain rejected with HTTP 409 after restart.
- Test replay data uses a dedicated temporary path and is deleted after the harness finishes.
- This file-backed store is a local persistence candidate, not a production distributed database.
- No live provider, real credential, telephone number, or live calling is enabled.

################## V4.0 Production-Readiness Boundary
- Preserves all V3.9 security and persistent-idempotency tests.
- Adds fail-closed handling when replay security storage is corrupted or unavailable.
- Adds structured JSONL security audit logging with allow-listed fields and hashed correlation identifiers.
- Audit tests confirm provider tokens and phone numbers are excluded.
- Adds environment labeling and an explicit deployment gate.
- The backend refuses to start when LIVE_PROVIDER_ENABLED=true and exits with code 78.
- Health reports liveCalling false and deploymentGate CLOSED during valid V4.0 testing.
- This is a production-readiness boundary candidate, not a production deployment.
- No real provider, real credential, telephone number, or live calling is enabled.

################### V4.1 Deployment Environment Candidate
- Adds /live and /ready endpoints with separate responsibilities.
- Readiness requires replay security storage plus audit logging to be usable.
- Adds graceful SIGTERM/SIGINT shutdown handling.
- Adds deployment-test.js covering start, liveness, readiness, failure, graceful shutdown, restart, recovery, repair, and the closed deployment gate.
- Corrects the visible stale live-call label to V4.1.
- LIVE_PROVIDER_ENABLED remains false; true still blocks startup with exit code 78.
- No real provider, credential, number, or live call is activated.

#### V4.1 Windows shutdown-test correction
- The deployment harness now treats a Windows child process termination reported as SIGTERM with a null numeric exit code as valid termination evidence, while still accepting a clean numeric exit code 0.
- The backend graceful-shutdown implementation is unchanged; this correction is limited to how the Windows test harness evaluates child-process termination.
