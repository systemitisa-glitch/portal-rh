import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, X, CheckCircle, AlertTriangle } from 'lucide-react';

interface FaceEnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  employeeName: string;
  onEnroll: (descriptor: number[]) => void;
}

export function FaceEnrollModal({ isOpen, onClose, employeeName, onEnroll }: FaceEnrollModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Cargando modelos de IA...');

  useEffect(() => {
    if (isOpen) {
      loadModels();
    } else {
      stopVideo();
    }
    return () => stopVideo();
  }, [isOpen]);

  const loadModels = async () => {
    setStatus('loading');
    setMessage('Cargando modelos de IA...');
    try {
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models')
      ]);
      setModelsLoaded(true);
      startVideo();
    } catch (err) {
      console.error(err);
      setStatus('error');
      setMessage('Error cargando modelos. Asegúrate de estar conectado a internet o tener los modelos locales.');
    }
  };

  const startVideo = () => {
    setStatus('loading');
    setMessage('Iniciando cámara...');
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setStatus('ready');
        setMessage('Ubica tu rostro en el centro de la cámara y mantente quieto');
      })
      .catch((err) => {
        console.error("Error accessing webcam", err);
        setStatus('error');
        setMessage('No se pudo acceder a la cámara. Revisa los permisos.');
      });
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const captureAndEnroll = async () => {
    if (!videoRef.current || !modelsLoaded) return;
    setIsCapturing(true);
    setMessage('Analizando rostro...');

    try {
      // Filtro de IA para contraluz extremo
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.filter = 'brightness(1.4) contrast(1.4)';
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      }

      const options = new faceapi.SsdMobilenetv1Options({ minConfidence: 0.1 });
      const detection = await faceapi.detectSingleFace(ctx ? canvas : videoRef.current, options)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (detection) {
        setStatus('success');
        setMessage('¡Rostro registrado exitosamente!');
        // Convert Float32Array to number[] for JSON serialization
        const descriptorArray = Array.from(detection.descriptor);
        
        setTimeout(() => {
          onEnroll(descriptorArray);
          stopVideo();
          onClose();
        }, 1500);
      } else {
        setStatus('error');
        setMessage('No se detectó ningún rostro claro. Acércate más a la cámara.');
      }
    } catch (error) {
      console.error(error);
      setStatus('error');
      setMessage('Ocurrió un error al analizar el rostro.');
    }
    setIsCapturing(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600" />
            Enrolar Rostro: {employeeName}
          </h3>
          <button onClick={() => { stopVideo(); onClose(); }} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="relative bg-slate-100 rounded-xl overflow-hidden aspect-video flex items-center justify-center mb-4">
            {status === 'loading' && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-800/80 text-white z-10 flex-col gap-3">
                <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm font-medium text-center px-4">{message}</p>
              </div>
            )}
            
            <video 
              ref={videoRef} 
              autoPlay 
              muted 
              playsInline
              className={`w-full h-full object-cover transform scale-x-[-1] ${status === 'loading' ? 'opacity-0' : 'opacity-100'}`}
            />
            
            {status === 'ready' && (
              <div className="absolute inset-0 border-4 border-indigo-500/30 border-dashed rounded-xl pointer-events-none m-8"></div>
            )}
          </div>

          <div className={`p-4 rounded-xl flex items-start gap-3 mb-6 ${
            status === 'error' ? 'bg-red-50 text-red-700' :
            status === 'success' ? 'bg-emerald-50 text-emerald-700' :
            'bg-indigo-50 text-indigo-700'
          }`}>
            {status === 'error' ? <AlertTriangle className="w-5 h-5 flex-shrink-0" /> :
             status === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> :
             <Camera className="w-5 h-5 flex-shrink-0" />}
            <p className="text-sm font-medium">{message}</p>
          </div>

          <button
            onClick={captureAndEnroll}
            disabled={status !== 'ready' || isCapturing}
            className="w-full btn-primary py-3 justify-center text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCapturing ? 'Capturando...' : 'Capturar y Guardar Rostro'}
          </button>
        </div>
      </div>
    </div>
  );
}
