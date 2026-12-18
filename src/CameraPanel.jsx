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
  const [enabled, setEnabled] = useState(false);
  const [starting, setStarting] = useState(false);
  const [status, setStatus] = useState('Camera is off');
  const [faceFound, setFaceFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, []);

  function stopCamera() {
    sessionRef.current += 1;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    landmarkerRef.current?.close();
    landmarkerRef.current = null;

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    setEnabled(false);
    setStarting(false);
    setFaceFound(false);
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
    setStatus('Requesting camera permission…');

    let stream;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access requires HTTPS or localhost in a supported browser.');
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 }
        }
      });

      if (sessionRef.current !== session) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error('Camera preview could not be initialized.');

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();

      if (sessionRef.current !== session) return;

      // Show the live preview immediately; landmark model loading happens after.
      setEnabled(true);
      setStatus('Camera connected · loading face tracker…');

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      if (sessionRef.current !== session) return;

      const modelOptions = {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numFaces: 1
      };

      try {
        landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, modelOptions);
      } catch (gpuError) {
        // Some mobile browsers/devices cannot initialize the GPU delegate.
        landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
          ...modelOptions,
          baseOptions: {
            modelAssetPath: modelOptions.baseOptions.modelAssetPath,
            delegate: 'CPU'
          }
        });
      }

      if (sessionRef.current !== session) {
        landmarkerRef.current?.close();
        landmarkerRef.current = null;
        return;
      }

      setStarting(false);
      setStatus('Camera active · face tracking');
      trackFrame(session);
    } catch (err) {
      if (sessionRef.current !== session) return;

      if (stream) stream.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;

      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }

      setEnabled(false);
      setStarting(false);
      setFaceFound(false);
      onFacePose?.(null);
      setError(err?.message || 'Could not start the camera. Check browser permissions and try again.');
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
      setError('This browser could not create the camera overlay.');
      return;
    }

    const run = (now) => {
      if (sessionRef.current !== session || !streamRef.current) return;

      if (!video.videoWidth || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(run);
        return;
      }

      // Keep processing near 20 FPS to reduce heat and load on phones.
      if (now - lastDetectRef.current < 50) {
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
          setFaceFound(previous => previous ? previous : true);

          const leftEye = landmarks[33];
          const rightEye = landmarks[263];
          const nose = landmarks[1];
          const eyeMidX = (leftEye.x + rightEye.x) / 2;
          const eyeMidY = (leftEye.y + rightEye.y) / 2;
          const eyeWidth = Math.max(Math.abs(rightEye.x - leftEye.x), 0.001);

          const yaw = Math.max(-1, Math.min(1, (nose.x - eyeMidX) / eyeWidth));
          const pitch = Math.max(-1, Math.min(1, (nose.y - eyeMidY) / eyeWidth));
          const roll = Math.atan2(
            rightEye.y - leftEye.y,
            rightEye.x - leftEye.x
          );

          onFacePose?.({
            x: (0.5 - nose.x) * 2,
            y: (0.5 - nose.y) * 2,
            yaw,
            pitch,
            roll
          });

          ctx.fillStyle = '#ff8af2';
          for (let i = 0; i < landmarks.length; i += 5) {
            const point = landmarks[i];
            ctx.beginPath();
            ctx.arc(
              point.x * canvas.width,
              point.y * canvas.height,
              2.2,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        } else {
          setFaceFound(previous => previous ? false : previous);
          onFacePose?.(null);
        }
      } catch (trackingError) {
        // Keep the camera preview alive if a single tracking frame fails.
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
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={enabled ? 'visible' : ''}
        />
        <canvas
          ref={canvasRef}
          className={enabled ? 'visible overlay' : 'overlay'}
        />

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
          {faceFound ? 'FACE FOUND' : enabled ? 'SEARCHING' : 'OFF'}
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

      {error && <p className="camera-error">{error}</p>}

      <p className="privacy-note">
        <ShieldCheck size={13} />
        Camera starts only after permission. Video processing stays in this browser.
      </p>

      <p className="muted">
        Keep your face visible in the preview. Head direction controls the 3D avatar; no emotion is inferred.
      </p>
    </section>
  );
}
