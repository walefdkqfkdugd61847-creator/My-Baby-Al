import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
import { Camera, CameraOff, ScanFace, ShieldCheck } from 'lucide-react';

export default function CameraPanel({ onFacePose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const rafRef = useRef(0);
  const sessionRef = useRef(0);
  const lastDetectRef = useRef(0);
  const lastPoseSentRef = useRef(0);

  const [enabled, setEnabled] = useState(false);
  const [starting, setStarting] = useState(false);
  const [status, setStatus] = useState('Camera is off');
  const [faceFound, setFaceFound] = useState(false);
  const [error, setError] = useState('');
  const [trackingAvailable, setTrackingAvailable] = useState(false);

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, []);

  function stopCamera() {
    sessionRef.current += 1;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    landmarkerRef.current?.close();
    landmarkerRef.current = null;

    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

    setEnabled(false);
    setStarting(false);
    setFaceFound(false);
    setTrackingAvailable(false);
    setError('');
    setStatus('Camera is off');
    onFacePose?.(null);
  }

  async function startCamera() {
    if (starting || enabled) return;

    const session = sessionRef.current + 1;
    sessionRef.current = session;
    setError('');
    setStarting(true);
    setFaceFound(false);
    setTrackingAvailable(false);
    setStatus('Requesting camera permission…');

    let stream;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera requires HTTPS and a supported browser.');
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 20, max: 24 }
        }
      });

      if (sessionRef.current !== session) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error('Camera preview element was not found.');

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();

      if (sessionRef.current !== session) return;

      // Camera preview is independent from AI model initialization.
      setEnabled(true);
      setStarting(false);
      setStatus('Camera connected · preparing face tracking…');

      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );

        if (sessionRef.current !== session) return;

        // CPU is intentional: it avoids competing with Three.js for a WebGL/GPU context.
        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numFaces: 1
        });

        if (sessionRef.current !== session) {
          landmarker.close();
          return;
        }

        landmarkerRef.current = landmarker;
        setTrackingAvailable(true);
        setStatus('Camera active · face tracking');
        trackFrame(session);
      } catch (trackingError) {
        if (sessionRef.current !== session) return;
        console.error('Face tracker initialization failed:', trackingError);
        setTrackingAvailable(false);
        setStatus('Camera active · face tracking unavailable');
        setError('The camera is working, but the face-tracking model could not load. You can still use the live camera preview.');
      }
    } catch (err) {
      if (sessionRef.current !== session) return;

      stream?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setEnabled(false);
      setStarting(false);
      setFaceFound(false);
      setTrackingAvailable(false);
      onFacePose?.(null);
      setError(err?.message || 'Could not start camera. Check the browser permission.');
      setStatus('Camera unavailable');
    }
  }

  function trackFrame(session) {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const model = landmarkerRef.current;
    if (!video || !canvas || !model) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Face overlay is unavailable in this browser.');
      return;
    }

    const run = (now) => {
      if (sessionRef.current !== session || !streamRef.current) return;

      if (!video.videoWidth || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(run);
        return;
      }

      if (now - lastDetectRef.current < 80) {
        rafRef.current = requestAnimationFrame(run);
        return;
      }
      lastDetectRef.current = now;

      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      try {
        const result = model.detectForVideo(video, now);
        const landmarks = result.faceLandmarks?.[0];
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (landmarks) {
          setFaceFound(old => old || true);

          const leftEye = landmarks[33];
          const rightEye = landmarks[263];
          const nose = landmarks[1];
          const eyeMidX = (leftEye.x + rightEye.x) / 2;
          const eyeMidY = (leftEye.y + rightEye.y) / 2;
          const eyeWidth = Math.max(Math.abs(rightEye.x - leftEye.x), 0.001);

          const pose = {
            x: (0.5 - nose.x) * 2,
            y: (0.5 - nose.y) * 2,
            yaw: Math.max(-1, Math.min(1, (nose.x - eyeMidX) / eyeWidth)),
            pitch: Math.max(-1, Math.min(1, (nose.y - eyeMidY) / eyeWidth)),
            roll: Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)
          };

          if (now - lastPoseSentRef.current > 90) {
            lastPoseSentRef.current = now;
            onFacePose?.(pose);
          }

          ctx.fillStyle = '#ff8af2';
          for (let i = 0; i < landmarks.length; i += 5) {
            const point = landmarks[i];
            ctx.beginPath();
            ctx.arc(point.x * canvas.width, point.y * canvas.height, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          setFaceFound(old => old ? false : old);
          if (now - lastPoseSentRef.current > 250) {
            lastPoseSentRef.current = now;
            onFacePose?.(null);
          }
        }
      } catch (trackingError) {
        // A missed frame must never stop the camera preview.
        console.warn('Face tracking frame skipped:', trackingError);
      }

      rafRef.current = requestAnimationFrame(run);
    };

    lastDetectRef.current = 0;
    rafRef.current = requestAnimationFrame(run);
  }

  return (
    <section className="panel camera-panel">
      <h3><Camera size={17} /> Camera & face tracking</h3>

      <div className={`camera-preview ${enabled ? 'camera-preview-active' : ''}`}>
        <video ref={videoRef} playsInline muted autoPlay className={enabled ? 'visible' : ''} />
        <canvas ref={canvasRef} className={enabled && trackingAvailable ? 'visible overlay' : 'overlay'} />

        {!enabled && (
          <div className="camera-placeholder">
            <CameraOff size={28} />
            <span>{starting ? 'Starting camera…' : 'Camera preview is off'}</span>
          </div>
        )}

        {enabled && <span className="camera-live"><i /> LIVE</span>}
      </div>

      <div className="camera-status">
        <ScanFace size={15} />
        <span>{status}</span>
        <b className={faceFound ? 'on' : ''}>
          {faceFound ? 'FACE FOUND' : enabled ? (trackingAvailable ? 'SEARCHING' : 'PREVIEW') : 'OFF'}
        </b>
      </div>

      <button
        className="camera-toggle"
        onClick={enabled || starting ? stopCamera : startCamera}
        disabled={starting && !enabled}
      >
        {enabled || starting
          ? <><CameraOff size={16} /> Turn camera off</>
          : <><Camera size={16} /> Allow camera & start</>}
      </button>

      {error && <p className="camera-error" role="status">{error}</p>}

      <p className="privacy-note">
        <ShieldCheck size={13} />
        Camera starts only after permission. Video processing stays in this browser.
      </p>

      <p className="muted">
        Keep your face visible in the preview. Head direction controls the 3D avatar when tracking is available.
      </p>
    </section>
  );
}
