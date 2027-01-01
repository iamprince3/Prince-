# AIRBOARD v1.3 — gesture-controlled presentation studio

A local-first, interactive teaching whiteboard with pointer, drawing and slide navigation; no account or remote storage. This branch is a self-contained AIRBOARD source release in the existing portfolio; it does not modify main or other projects.

## Start without camera
Download the branch (or clone it), enter AIRBOARD, install Node.js 24, then run:

```sh
node serve.mjs
```

Open http://127.0.0.1:4180. The included dist is the verified v1.3 production build. Camera is disabled by default; mouse, keyboard and touch work without model files. Use fullscreen to present, slide notes and rehearsal/dwell timers for preparation, and PNG/session JSON for export. Notes are excluded from board PNG and the fullscreen element but intentionally persisted in explicitly exported session JSON.

## Build and test
```sh
npm ci --ignore-scripts
npm test
npm run build
node serve.mjs
```
Pinned dependencies are preserved from the verified candidate. Older sessions should be backed up before importing; older versions can discard optional presenter notes on resave.

## Optional hand tracking
AIRBOARD_ASSETS points to an existing, trusted local runtime folder containing the exact hand.task and wasm folder. Verify the model from the official MediaPipe source (see licenses/NOTICES.md); SHA-256 checked by serve.mjs. No raw model or runtime WASM redistribution. Set AIRBOARD_ASSETS only after confirming terms of your model distribution. On Windows, Start-AIRBOARD.cmd may reuse the existing AeroString installation. Otherwise set the variable explicitly. Select Enable camera, grant browser permission and calibrate open palm and thumb/index pinch. Physical-camera recognition and this release's Lenovo installation have not yet been verified.

## Verification scope
Historical v1.3 verification: 37/37 actual Vitest tests, strict TypeScript + Vite build, 17/17 local production HTTP checks (camera not requested). On January 1, 2027, the exact production build passed 24/24 genuine local Chromium pointer-only checks, including camera off, annotations, export dimensions, presenter notes privacy, timers, save/reload, fullscreen, responsive canvas, zero JS errors and zero external requests. See evidence/browser-results.json. The release audit verified exact v1.3 changed and anchor files plus all four dist files against the original v1.3 package. Fresh build was not rerun: the offline cache lacks the pinned tooling and Lenovo is offline. No claim of physical webcam, native Windows integration, or production-scale validation.

## Notices
Original application code is publicly viewable with owner authorization; no separate open-source license grant has been selected. See third-party notices and Apache-2.0 license for MediaPipe code. All external model/WASM assets and private webcam/media/session data are excluded.
