# My Baby AI — v0.4.0

## Run locally
1. Install Node.js 18+.
2. Extract this ZIP and open a terminal in `my-baby-ai-v0.4.0`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the Vite localhost URL in a modern browser.

## Added in v0.4.0
- Real camera permission flow using `getUserMedia`.
- Live local camera preview with explicit start/stop control.
- MediaPipe Face Landmarker running in the browser.
- Face landmark overlay and simple face-present status.
- Camera stream is stopped when the user turns it off or leaves the component.

## Privacy and limitations
- The camera is off by default and requires browser permission.
- This feature does not upload or store camera video.
- Face landmarks indicate facial position only; they do not reliably identify emotions or mental states.
- The camera requires HTTPS or localhost.
- This version does not yet use landmarks to animate the avatar's head/body. Voice, AI chat backend, and persistent memory are still not implemented.
- MediaPipe model and WASM assets are loaded from public CDNs at runtime.
