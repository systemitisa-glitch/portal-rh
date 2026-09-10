import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, MapPin, CheckCircle, AlertTriangle, Fingerprint, Clock, LogOut } from 'lucide-react';
import { 
  type Employee, 
  type AttendanceRecord, 
  initialEmployees, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveAttendance } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';

export default function Kiosk() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [faceMatcher, setFaceMatcher] = useState<faceapi.FaceMatcher | null>(null);
  
  const [status, setStatus] = useState<'loading' | 'scanning' | 'processing' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Inicializando Kiosco Biométrico...');
  
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [locationStatus, setLocationStatus] = useState<'pending' | 'success' | 'error'>('pending');

  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null);

  useEffect(() => {
    // Load employee data and prepare Face Matcher
    const emps = getStoredData('employees', initialEmployees);
    setEmployees(emps);

    // Only include employees who have a faceDescriptor
    const labeledDescriptors = emps
      .filter((e: Employee) => e.faceDescriptor && e.faceDescriptor.length === 128)
      .map((e: Employee) => {
        const descriptorArray = new Float32Array(e.faceDescriptor as number[]);
        return new faceapi.LabeledFaceDescriptors(e.id, [descriptorArray]);
      });

    if (labeledDescriptors.length > 0) {
      setFaceMatcher(new faceapi.FaceMatcher(labeledDescriptors, 0.55));
    }

    loadModelsAndCamera();
    requestLocation();

    return () => {
      stopVideo();
    };
  }, []);

  const loadModelsAndCamera = async () => {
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
      setMessage('Error cargando IA. Revisar conexión.');
    }
  };

  const requestLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocationStatus('success');
        },
        (error) => {
          console.warn("GPS Denied or Error:", error);
          setLocationStatus('error');
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setLocationStatus('error');
    }
  };

  const startVideo = () => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setStatus('scanning');
        setMessage('Mirar a la cámara para checar');
      })
      .catch((err) => {
        console.error("Camera error", err);
        setStatus('error');
        setMessage('Cámara no detectada o sin permisos.');
      });
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  // Continuous scanning loop when in 'scanning' status
  useEffect(() => {
    let interval: any;
    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D | null;

    if (status === 'scanning' && modelsLoaded && faceMatcher) {
      // Create canvas once to avoid massive memory leaks and performance drops
      canvas = document.createElement('canvas');
      ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;

      interval = setInterval(async () => {
        if (videoRef.current) {
          // Filtro de IA para contraluz extremo (reutilizando el mismo canvas)
          canvas.width = videoRef.current.videoWidth || 640;
          canvas.height = videoRef.current.videoHeight || 480;
          
          if (ctx) {
            ctx.filter = 'brightness(1.4) contrast(1.4)';
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          }

          const options = new faceapi.SsdMobilenetv1Options({ minConfidence: 0.1 });
          const detection = await faceapi.detectSingleFace(ctx ? canvas : videoRef.current, options)
            .withFaceLandmarks()
            .withFaceDescriptor();

          if (detection) {
            const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
            
            // Si el rostro coincide y no es desconocido
            if (bestMatch.label !== 'unknown') {
              clearInterval(interval);
              handleEmployeeMatched(bestMatch.label);
            }
          }
        }
      }, 1000); // scan every second
    }

    return () => clearInterval(interval);
  }, [status, modelsLoaded, faceMatcher]);

  const handleEmployeeMatched = async (employeeId: string) => {
    setStatus('processing');
    const emp = employees.find(e => e.id === employeeId);
    if (!emp) return;

    setMessage(`Verificando a ${emp.name}...`);

    // Registra asistencia
    const now = new Date();
    const timeStr = now.toLocaleTimeString('es-MX', { hour12: false, hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toISOString().split('T')[0];

    const records = getStoredData('attendance', [] as AttendanceRecord[]);
    
    // Check if there is already a record for today
    const existingIndex = records.findIndex((r: AttendanceRecord) => r.employeeId === employeeId && r.date === dateStr);
    
    let updatedRecords = [...records];
    let isCheckIn = true;
    let savedRec: AttendanceRecord;

    if (existingIndex >= 0) {
      // Ya tiene entrada, marcamos salida
      const existing = updatedRecords[existingIndex];
      // If it already has checkout, don't override unless necessary, or maybe block double scanning.
      // For simplicity, we just update checkout.
      existing.checkOut = timeStr;
      existing.workHours = 8; // approx
      existing.verifiedByFace = true;
      existing.gpsLocation = location;
      updatedRecords[existingIndex] = existing;
      savedRec = existing;
      isCheckIn = false;
    } else {
      // Nueva entrada
      const isLate = timeStr > '07:10';
      savedRec = {
        id: `ATT-${Date.now()}`,
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        date: dateStr,
        checkIn: timeStr,
        checkOut: '--:--',
        status: isLate ? 'Retardo Leve' : 'A Tiempo',
        shift: emp.shift.split(' ')[0] || 'Matutino',
        workHours: 8,
        overtimeHours: 0,
        verifiedByFace: true,
        gpsLocation: location
      };
      updatedRecords.unshift(savedRec);
    }

    saveStoredData('attendance', updatedRecords);
    
    setStatus('success');
    setMessage(`¡${isCheckIn ? 'Entrada' : 'Salida'} registrada!`);
    setLastCheckIn(`${emp.name} - ${timeStr}`);

    // Sync to backend (fire and forget)
    syncSaveAttendance(savedRec);

    // Salir del kiosco automáticamente después de 3.5 segundos para evitar checar 2 veces
    setTimeout(() => {
      navigate('/asistencia');
    }, 3500);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-5xl flex justify-end mb-4">
        <Link to="/" className="text-slate-400 hover:text-white flex items-center gap-2 transition-colors">
          <LogOut className="w-4 h-4" /> Volver al Portal RH
        </Link>
      </div>
      
      <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-5 gap-6 bg-slate-800 rounded-3xl p-6 shadow-2xl border border-slate-700">
        
        {/* Left Column: Camera (takes 3 columns) */}
        <div className="flex flex-col gap-4 md:col-span-3">
          <div className="flex items-center justify-between px-2">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Fingerprint className="text-indigo-400" /> Kiosco Biométrico
            </h1>
            <div className="text-slate-400 flex items-center gap-1 text-sm font-mono bg-slate-900 px-3 py-1 rounded-full border border-slate-700">
              <Clock className="w-4 h-4 text-indigo-400" />
              {new Date().toLocaleTimeString('es-MX', { hour12: false, hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden aspect-video bg-black shadow-inner border border-slate-700 flex items-center justify-center">
            {status === 'loading' && (
              <div className="absolute z-10 flex flex-col items-center text-slate-300">
                <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                <p className="text-sm">Cargando Sistema Biométrico...</p>
              </div>
            )}
            
            <video 
              ref={videoRef} 
              autoPlay 
              muted 
              playsInline
              className={`w-full h-full object-cover transform scale-x-[-1] transition-opacity duration-300 ${status === 'loading' ? 'opacity-0' : 'opacity-100'}`}
            />

            {/* Scanning Overlay Grid */}
            {status === 'scanning' && (
              <div className="absolute inset-0 pointer-events-none border-4 border-transparent">
                <div className="w-full h-full border-[6px] border-indigo-500/20 rounded-xl relative overflow-hidden">
                  <div className="w-full h-1 bg-indigo-500/50 absolute animate-pulse shadow-[0_0_10px_rgba(99,102,241,0.8)]" style={{ top: '50%' }}></div>
                </div>
              </div>
            )}

            {/* Success Overlay */}
            {status === 'success' && (
              <div className="absolute inset-0 z-20 bg-emerald-500/90 flex flex-col items-center justify-center text-white backdrop-blur-sm animate-in fade-in duration-300">
                <CheckCircle className="w-20 h-20 mb-4" />
                <h2 className="text-4xl font-bold mb-2">{message}</h2>
                <p className="text-emerald-100 font-medium text-xl">{lastCheckIn}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Status & GPS (takes 2 columns) */}
        <div className="flex flex-col gap-4 md:col-span-2">
          <div className="bg-slate-900 rounded-2xl p-6 h-full flex flex-col justify-center border border-slate-700 space-y-6">
            
            {/* Instruction / Status */}
            <div className={`p-6 rounded-xl border-2 transition-colors duration-300 ${
              status === 'scanning' ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300' :
              status === 'error' ? 'bg-red-500/10 border-red-500/40 text-red-300' :
              status === 'processing' ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' :
              'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
            }`}>
              <p className="text-2xl font-bold text-center leading-tight">{message}</p>
            </div>

            {/* FaceID Warning if no faces enrolled */}
            {faceMatcher === null && status === 'scanning' && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3">
                <AlertTriangle className="text-amber-400 w-5 h-5 flex-shrink-0 mt-0.5" />
                <p className="text-amber-200 text-sm">No hay rostros registrados en el sistema. Entra a Recursos Humanos &gt; Expedientes para enrolar empleados.</p>
              </div>
            )}

            {/* GPS Status */}
            <div className="p-4 bg-slate-800 rounded-xl flex items-center justify-between border border-slate-700 mt-auto">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${locationStatus === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-slate-200">Ubicación GPS</h4>
                  <p className="text-xs text-slate-400">
                    {locationStatus === 'success' ? 'Coordenadas capturadas' : 
                     locationStatus === 'pending' ? 'Buscando satélites...' : 'GPS denegado o inactivo'}
                  </p>
                </div>
              </div>
              {locationStatus === 'success' && (
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              )}
            </div>

            <div className="text-center">
              <p className="text-xs text-slate-500">
                Sistema Inteligente Anti-Fraude ITISA<br/>
                La ubicación y biometría se guardan con fines de auditoría.
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
