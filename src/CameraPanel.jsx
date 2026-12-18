import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
import { Camera, CameraOff, ScanFace, ShieldCheck } from 'lucide-react';

export default function CameraPanel({ onFacePose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const rafRef = useRef(0);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState('Camera is off');
  const [faceFound, setFaceFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => stopCamera(), []);

  async function stopCamera() {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    setEnabled(false);
    setFaceFound(false);
    onFacePose?.(null);
    setStatus('Camera is off');
  }

  async function startCamera() {
    setError('');
    setStatus('Requesting camera permission…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access requires HTTPS or localhost in a supported browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();

      setStatus('Loading face landmark model…');
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );
      landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numFaces: 1
      });
      setEnabled(true);
      setStatus('Camera active · face landmark tracking');
      trackFrame();
    } catch (err) {
      await stopCamera();
      setError(err?.message || 'Could not start the camera.');
      setStatus('Camera unavailable');
    }
  }

  function trackFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const model = landmarkerRef.current;
    if (!video || !canvas || !model) return;
    const ctx = canvas.getContext('2d');
    const run = () => {
      if (!video.videoWidth || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(run);
        return;
      }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const result = model.detectForVideo(video, performance.now());
      const landmarks = result.faceLandmarks?.[0];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (landmarks) {
        setFaceFound(true);
        // Approximate normalized head direction from stable facial landmarks.
        // This is a motion cue, not an emotion or identity estimate.
        const leftEye = landmarks[33];
        const rightEye = landmarks[263];
        const nose = landmarks[1];
        const eyeMidX = (leftEye.x + rightEye.x) / 2;
        const eyeMidY = (leftEye.y + rightEye.y) / 2;
        const eyeWidth = Math.max(Math.abs(rightEye.x - leftEye.x), 0.001);
        const yaw = Math.max(-1, Math.min(1, (nose.x - eyeMidX) / eyeWidth));
        const pitch = Math.max(-1, Math.min(1, (nose.y - eyeMidY) / eyeWidth));
        const roll = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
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
          ctx.arc(point.x * canvas.width, point.y * canvas.height, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        setFaceFound(false);
        onFacePose?.(null);
      }
      rafRef.current = requestAnimationFrame(run);
    };
    run();
  }

  return <section className="panel camera-panel">
    <h3><Camera size={17}/> Camera & face tracking</h3>
    <div className="camera-preview">
      <video ref={videoRef} playsInline muted className={enabled ? 'visible' : ''}/>
      <canvas ref={canvasRef} className={enabled ? 'visible overlay' : 'overlay'}/>
      {!enabled && <div className="camera-placeholder"><CameraOff size={28}/><span>Camera preview is off</span></div>}
      {enabled && <span className="camera-live"><i/> LIVE</span>}
    </div>
    <div className="camera-status"><ScanFace size={15}/><span>{status}</span><b className={faceFound ? 'on' : ''}>{faceFound ? 'FACE FOUND' : enabled ? 'SEARCHING' : 'OFF'}</b></div>
    <button className="camera-toggle" onClick={enabled ? stopCamera : startCamera}>
      {enabled ? <><CameraOff size={16}/> Turn camera off</> : <><Camera size={16}/> Allow camera & start</>}
    </button>
    {error && <p className="camera-error">{error}</p>}
    <p className="privacy-note"><ShieldCheck size={13}/> Camera runs only after permission; video is processed in this browser and is not uploaded by this feature.</p>
    <p className="muted">When a face is visible, its approximate head direction drives the 3D avatar. No emotion is inferred.</p>
  </section>;
}
