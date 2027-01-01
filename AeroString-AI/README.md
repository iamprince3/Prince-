# AeroString AI — V5.1 source review

Browser-based experimental six-instrument studio with pointer/touch input and optional local webcam gesture inference. The instrument audio is synthesized in real time; no recorded music is bundled.

## Supported concepts
Air Harp, Air Guitar, Air Piano, Air Drums, Air Synth and DJ Mode; mixer/effects, beat clock, fingertip calibration/guard, audio/video and MIDI take exports. The V5.1 timestamp guard prevents stale or rewound synthetic tracking timestamps from generating spurious note attacks.

## Obtain dependencies and model
Node.js 24 and npm 11. Run from this directory, not the portfolio repository root.

1. `npm ci` installs pinned dependencies (requires registry access).
2. Obtain the original authorized Hand Landmarker model from the existing local AeroString installation, or from Google's official MediaPipe Hand Landmarker documentation (https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). Verify SHA-256 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`; only matching bytes may be copied to `public/hand.task`. The model is **not redistributed** in this repository. Two official-source download attempts timed out, so a new download checksum remains unverified.
3. `npm run dev`, then open the printed localhost URL. Start at low system volume.
4. For release/test: `npm run build`, `npm test`, `npx playwright install chromium`, `npm run e2e`. Once built, `node serve.mjs` serves the production build at localhost:4173. Keep the original installation intact until acceptance.

## Scope of verification
Source-only V5.1 candidate (not a released executable). Node 24 direct TypeScript regression harness reproduced three baseline false attacks and passed eight candidate groups, including 108,000 synthetic frames. See evidence/timestamp-regression-20270101.json. This was not a physical-camera or rendered-browser test. No performance or sound quality claim is made. Fresh pinned npm install succeeded (62 packages), Vitest passed 68/68 tests in 10 files, `tsc --noEmit` passed, and frontend-only Vite build passed (2,262 modules, 1.53s, one chunk-size warning). Full camera-enabled npm build is blocked pending the model, and real camera integration remains pending. The existing Lenovo installation was not modified (offline). The original baseline source hashes are historical, not the manifest of this candidate.

## Interaction and privacy
Camera starts only with permission; pointer/touch available. Webcam frames are processed locally, not sent to a remote service. Recorded stage video is opt-in. Takes are held in memory until downloaded or discarded. Some browser codecs vary; exported MIDI does not reproduce every continuous effect or custom timbre. Use HTTPS or localhost for camera permissions.

## Third-party dependencies
See the exact package-lock.json for dependencies and version-specific license metadata. MediaPipe, Three.js, React, Fontsource variable fonts and Lucide remain their respective upstream projects. No third-party model, WASM, font binary, node_modules, dist, camera recording, credentials or private logs are included. Any redistribution requires reviewing the applicable upstream licenses/notices. Project source is visible for review; this publication does not grant a new third-party license.
