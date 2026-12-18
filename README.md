# My Baby AI — v0.5.0

## Run locally
1. Install Node.js 18+.
2. Extract this ZIP and open a terminal in `my-baby-ai-v0.5.0`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the Vite localhost URL in a modern browser.

## Added in v0.5.0
- Camera face landmarks now send approximate head-pose cues to the 3D avatar.
- Avatar head smoothly follows left/right direction, tilt, and a limited up/down cue.
- Pointer-based idle interaction remains available when camera tracking is off.
- Camera remains off by default and can be stopped at any time.

## Privacy and limitations
- Camera access requires explicit browser permission and HTTPS or localhost.
- Face frames are processed locally by the browser feature; this implementation does not upload or save the camera stream.
- The tracking estimates approximate head orientation from landmarks; it does not identify the person or infer feelings.
- It tracks the face/head only, not full-body movement.
- The 3D character remains a procedural starter avatar. Voice, conversational AI backend, persistent memory, and full-body pose tracking are not implemented yet.
- MediaPipe model and WASM assets are loaded from public CDNs at runtime.
