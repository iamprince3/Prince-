# Third-party notices
AIRBOARD application/state/gesture/UI code is newly authored for Prince Kumar. No public license or deployment is implied.
MediaPipe Tasks Vision 0.10.35: Apache License 2.0; license declaration checked in the installed package manifest. Compiled worker bundles that library. License included separately.
Official source: https://github.com/google-ai-edge/mediapipe
Official documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js
Model: official Hand Landmarker float16 v1, https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task — SHA256 fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1. The separate model is not redistributed in AIRBOARD's archive; it is requested only from the operator's already present, verified local runtime. Consult official model card/terms before standalone redistribution.
The runtime WASM binaries are not duplicated or redistributed. Existing Aerostring private runtime can be used read-only through explicitly configured AIRBOARD_ASSETS. No camera uploads, media or third-party fonts.
