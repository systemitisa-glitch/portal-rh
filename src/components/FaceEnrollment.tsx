import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from '@vladmandic/face-api';
import { Camera, Loader2, Sun, Moon, Sparkles } from 'lucide-react';
import {
  loadFaceModels,
  preprocessVideoFrame,
  averageDescriptors,
  type LightingCondition,
} from '../utils/faceLighting';

interface FaceEnrollmentProps {
  employeeName: string;
  onEnrollmentSuccess: (descriptor: number[]) => void;
}

const LIGHTING_LABELS: Record<LightingCondition, { text: string; color: string }> = {
  dark: { text: 'Poca luz — compensación activa', color: 'bg-amber-500/90 text-white' },
  low: { text: 'Luz baja — realce automático', color: 'bg-amber-400/90 text-slate-900' },
  optimal: { text: 'Iluminación óptima', color: 'bg-emerald-500/90 text-white' },
  bright: { text: 'Mucha luz — balance automático', color: 'bg-sky-500/90 text-white' },
};

export default function FaceEnrollment({ employeeName, onEnrollmentSuccess }: FaceEnrollmentProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [status, setStatus] = useState<string>('Cargando modelos de IA...');
  const [isDetecting, setIsDetecting] = useState(false);
  const [lighting, setLighting] = useState<LightingCondition>('optimal');
  const [fillLight, setFillLight] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    let active = true;
    loadFaceModels()
      .then(() => {
        if (!active) return;
        setIsModelLoaded(true);
        setStatus('Modelos cargados. Iniciando cámara...');
        startVideo();
      })
      .catch((err) => {
        console.error('Error loading face-api models', err);
        if (active) setStatus('Error al cargar modelos de IA.');
      });

    return () => {
      active = false;
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startVideo = () => {
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setStatus(`Cámara activa para ${employeeName}. Centra tu rostro y presiona "Escanear Rostro".`);
        }
      })
      .catch((err) => {
        console.error(err);
        setStatus('Error al acceder a la cámara web.');
      });
  };

  const handleCapture = async () => {
    if (!videoRef.current || !isModelLoaded) return;

    setIsDetecting(true);
    setStatus('Capturando 3 muestras faciales para máxima precisión...');

    try {
      const descriptors: Float32Array[] = [];
      const options = new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 });

      for (let i = 0; i < 3; i++) {
        const analysis = preprocessVideoFrame(
          videoRef.current,
          offscreenCanvasRef.current || undefined
        );
        if (!analysis) continue;
        offscreenCanvasRef.current = analysis.canvas;
        setLighting(analysis.condition);

        if ((analysis.condition === 'dark' || analysis.condition === 'low') && !fillLight) {
          setFillLight(true);
        }

        const detection = await faceapi
          .detectSingleFace(analysis.canvas, options)
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (detection) {
          descriptors.push(detection.descriptor);
        }
        await new Promise((r) => setTimeout(r, 150));
      }

      if (descriptors.length > 0) {
        setStatus(`Rostro registrado (${descriptors.length}/3 muestras). Guardando huella biométrica...`);
        const averaged = averageDescriptors(descriptors);
        try {
          const consents = JSON.parse(localStorage.getItem('biometric_consents') || '{}');
          consents[employeeName] = { acceptedAt: new Date().toISOString(), version: 'LFPDPPP-2027.1' };
          localStorage.setItem('biometric_consents', JSON.stringify(consents));
        } catch {
          // Ignore storage quota errors
        }
        onEnrollmentSuccess(averaged);
      } else {
        setStatus('No se pudo detectar un rostro claro. Activa el aro de luz o acércate un poco más.');
      }
    } catch (err) {
      console.error(err);
      setStatus('Error durante el análisis facial.');
    } finally {
      setIsDetecting(false);
    }
  };

  const badge = LIGHTING_LABELS[lighting];

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className={`relative w-full max-w-sm rounded-2xl overflow-hidden bg-slate-900 aspect-video shadow-inner transition-all duration-300 ${
          fillLight ? 'ring-8 ring-white shadow-[0_0_50px_rgba(255,255,255,0.85)]' : ''
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover scale-x-[-1]"
        />

        {/* Guía ovalada para centrar el rostro */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-36 h-48 rounded-full border-2 border-dashed border-white/60" />
        </div>

        {/* Indicador de iluminación */}
        <div className={`absolute top-2 left-2 px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 ${badge.color}`}>
          {lighting === 'dark' || lighting === 'low' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
          {badge.text}
        </div>

        {!isModelLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
        )}
      </div>

      <p className="text-sm text-slate-600 font-medium text-center">{status}</p>

      <label className="flex items-start gap-2 max-w-sm text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span>
          <strong>Consentimiento Biométrico (LFPDPPP):</strong> Autorizo el uso de mi huella facial exclusivamente para el registro de asistencia laboral. Puedo revocarlo en cualquier momento y usar QR.
        </span>
      </label>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setFillLight((v) => !v)}
          className={`flex items-center gap-1.5 px-3.5 py-3 rounded-xl text-xs font-semibold border transition-colors ${
            fillLight
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
          title="Ilumina el rostro usando el brillo de la pantalla en entornos oscuros"
        >
          <Sparkles className="w-4 h-4" />
          {fillLight ? 'Luz de pantalla: ON' : 'Luz de pantalla'}
        </button>

        <button
          type="button"
          onClick={handleCapture}
          disabled={!isModelLoaded || isDetecting || !consentAccepted}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
        >
          {isDetecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          {isDetecting ? 'Escaneando...' : 'Escanear Rostro'}
        </button>
      </div>
    </div>
  );
}
