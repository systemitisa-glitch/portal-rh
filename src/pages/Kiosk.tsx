import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import * as faceapi from '@vladmandic/face-api';
import { Camera, MapPin, CheckCircle, AlertTriangle, Fingerprint, Clock, LogOut, ShieldAlert, Sun, Moon, Sparkles, ScanFace, QrCode } from 'lucide-react';
import { loadFaceModels, preprocessVideoFrame, type LightingCondition } from '../utils/faceLighting';
import { 
  type Employee, 
  type AttendanceRecord, 
  initialEmployees, 
  initialCompanyConfig,
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveAttendance } from '../services/api';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Kiosk() {
  const { user, logout } = useAuth();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  
  const [scanMode, setScanMode] = useState<'face' | 'qr'>('face');
  const [lighting, setLighting] = useState<LightingCondition>('optimal');
  const [fillLight, setFillLight] = useState(false);
  const faceVideoRef = useRef<HTMLVideoElement | null>(null);
  const faceStreamRef = useRef<MediaStream | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const consecutiveMatchRef = useRef<{ id: string; count: number }>({ id: '', count: 0 });
  const [status, setStatus] = useState<'loading' | 'scanning' | 'processing' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Inicializando Checador Facial...');
  
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const locationRef = useRef<{lat: number, lng: number} | null>(null);
  const [locationStatus, setLocationStatus] = useState<'pending' | 'success' | 'error'>('pending');

  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null);
  const [scanAlerts, setScanAlerts] = useState<string[]>([]);

  const isStartingRef = useRef(false);
  const isProcessingRef = useRef(false);
  const isFaceModelLoadedRef = useRef(false);
  const [isFaceModelLoaded, setIsFaceModelLoaded] = useState(false);

  useEffect(() => {
    // 1. Cargar de caché local
    let emps = getStoredData('employees', initialEmployees);
    if (!emps || emps.length === 0) {
      emps = initialEmployees;
      saveStoredData('employees', initialEmployees);
    }
    setEmployees(emps);
    requestLocation();

    // 2. Sincronizar en segundo plano
    const syncEmps = async () => {
      const url = import.meta.env.VITE_APPS_SCRIPT_URL;
      if (!url || url.includes('AQUÍ_VA_TU_URL')) return;
      try {
        const response = await fetch(`${url}?action=getEmployees`);
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const mappedData = data.map((item: any) => ({
            ...item,
            id: item.id || item.empleado_id || item.ID || '',
            hireDate: item.hireDate || item.fecha_ingreso || '',
            dailySalary: Number(item.dailySalary || item.salario_diario || 0),
            shift: item.shift || item.turno || '',
            workSchedule: item.workSchedule || item.horario_laboral || '',
            lunchSchedule: item.lunchSchedule || item.horario_comida || '',
            emergencyContact: item.emergencyContact || item.contacto_emergencia || '',
            phone: item.phone || item.telefono || '',
            bankAccount: item.bankAccount || item.cuenta_bancaria || '',
            expediente_docs: item.expediente_docs ? (typeof item.expediente_docs === 'string' ? JSON.parse(item.expediente_docs) : item.expediente_docs) : {},
            faceDescriptor: item.face_descriptor ? JSON.parse(item.face_descriptor) : (item.faceDescriptor || undefined)
          }));
          setEmployees(mappedData);
          saveStoredData('employees', mappedData);
        }
      } catch (err) {
        console.error('Error al sincronizar empleados en el Kiosco:', err);
      }
    };
    syncEmps();

    loadFaceModels()
      .then(() => {
        isFaceModelLoadedRef.current = true;
        setIsFaceModelLoaded(true);
      })
      .catch((e) => {
        console.error("Error loading face models in kiosk", e);
      });

    return () => {
      stopScanner();
      stopFaceCamera();
    };
  }, []);

  useEffect(() => {
    if (scanMode === 'face') {
      stopScanner();
      startFaceCamera();
    } else {
      stopFaceCamera();
      startScanner();
    }
  }, [scanMode]);

  useEffect(() => {
    if (scanMode !== 'face' || !isFaceModelLoaded || status !== 'scanning') return;

    let cancelled = false;
    let timerId: number;

    const enrolled = employees.filter((e) => e.faceDescriptor && e.faceDescriptor.length > 0);
    const matcher =
      enrolled.length > 0
        ? new faceapi.FaceMatcher(
            enrolled.map(
              (e) =>
                new faceapi.LabeledFaceDescriptors(String(e.id), [
                  new Float32Array(e.faceDescriptor!),
                ])
            ),
            0.62
          )
        : null;

    const detectLoop = async () => {
      if (cancelled || isProcessingRef.current || !faceVideoRef.current) {
        if (!cancelled) timerId = window.setTimeout(detectLoop, 400);
        return;
      }

      try {
        const analysis = preprocessVideoFrame(
          faceVideoRef.current,
          offscreenCanvasRef.current || undefined,
          320
        );
        if (analysis) {
          offscreenCanvasRef.current = analysis.canvas;
          setLighting(analysis.condition);
          if (analysis.condition === 'dark' && !fillLight) {
            setFillLight(true);
          }

          if (matcher) {
            const detection = await faceapi
              .detectSingleFace(
                analysis.canvas,
                new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.25 })
              )
              .withFaceLandmarks()
              .withFaceDescriptor();

            if (detection && !cancelled && !isProcessingRef.current) {
              const best = matcher.findBestMatch(detection.descriptor);
              if (best.label !== 'unknown') {
                // Coincidencia fuerte (< 0.50): checa al instante; coincidencia media: confirma con 2 cuadros
                if (best.distance < 0.50) {
                  consecutiveMatchRef.current = { id: '', count: 0 };
                  handleEmployeeMatched(best.label, true);
                  return;
                }
                setMessage('Rostro detectado — verificando identidad...');
                if (consecutiveMatchRef.current.id === best.label) {
                  consecutiveMatchRef.current.count += 1;
                } else {
                  consecutiveMatchRef.current = { id: best.label, count: 1 };
                }

                if (consecutiveMatchRef.current.count >= 2) {
                  consecutiveMatchRef.current = { id: '', count: 0 };
                  handleEmployeeMatched(best.label, true);
                  return;
                }
              } else {
                consecutiveMatchRef.current = { id: '', count: 0 };
                setMessage('Rostro detectado — no coincide con ningún registro');
              }
            } else {
              consecutiveMatchRef.current = { id: '', count: 0 };
              setMessage('Mira a la cámara para registrar tu asistencia');
            }
          }
        }
      } catch (err) {
        console.warn('Error en detección facial continua:', err);
      }

      if (!cancelled) {
        timerId = window.setTimeout(detectLoop, 120);
      }
    };

    timerId = window.setTimeout(detectLoop, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [scanMode, isFaceModelLoaded, status, employees, fillLight]);

  const startFaceCamera = async () => {
    stopFaceCamera();
    try {
      setStatus('loading');
      setMessage('Iniciando cámara facial...');
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        } catch (fallbackErr) {
          // Intentar con cada cámara disponible si la predeterminada está ocupada o es virtual
          const devices = await navigator.mediaDevices.enumerateDevices();
          const cameras = devices.filter((d) => d.kind === 'videoinput');
          for (const cam of cameras) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: { deviceId: { exact: cam.deviceId } },
              });
              break;
            } catch {
              // Probar siguiente cámara
            }
          }
          if (!stream) throw fallbackErr;
        }
      }
      faceStreamRef.current = stream;
      if (faceVideoRef.current) {
        faceVideoRef.current.srcObject = stream;
      }
      setStatus('scanning');
      setMessage('Mira a la cámara para registrar tu asistencia');
    } catch (err: any) {
      console.error(err);
      setStatus('error');
      if (err?.name === 'NotReadableError' || err?.name === 'TrackStartError') {
        setMessage('La cámara está en uso por otra pestaña o aplicación. Ciérrala y recarga.');
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setMessage('No se detectó ninguna cámara conectada en este equipo.');
      } else {
        setMessage('Error al iniciar la cámara. Revisa permisos del navegador.');
      }
    }
  };

  const stopFaceCamera = () => {
    if (faceStreamRef.current) {
      faceStreamRef.current.getTracks().forEach((t) => t.stop());
      faceStreamRef.current = null;
    }
  };

  const startScanner = async () => {
    if (scannerRef.current || isStartingRef.current) return;
    isStartingRef.current = true;
    try {
      setStatus('loading');
      const html5QrCode = new Html5Qrcode("reader", { verbose: false, formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ] });
      scannerRef.current = html5QrCode;
      
      await html5QrCode.start(
        { facingMode: "user" }, // Frontal ideal para kiosco
        {
          fps: 10,
          disableFlip: false // Importante para cámara frontal (espejo)
        },
        (decodedText) => {
          handleEmployeeMatched(decodedText);
        },
        (errorMessage) => {
          // Ignore normal parse errors
        }
      );
      setStatus('scanning');
      setMessage('Acerca tu Código QR a la cámara');
    } catch (err) {
      console.error(err);
      setStatus('error');
      setMessage('Error al iniciar la cámara. Revisa permisos.');
      scannerRef.current = null;
    } finally {
      isStartingRef.current = false;
    }
  };

  const stopScanner = () => {
    try {
      if (scannerRef.current) {
        if (scannerRef.current.getState() === 2) {
          scannerRef.current.stop().then(() => {
            scannerRef.current?.clear();
          }).catch(console.error);
        } else {
          scannerRef.current.clear();
        }
        scannerRef.current = null;
      }
    } catch (e) {
      console.warn("Error stopping scanner", e);
    }
  };

  const requestLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setLocation(loc);
          locationRef.current = loc;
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

  const handleEmployeeMatched = async (scannedText: string, skipFaceCheck = false) => {
    if (isProcessingRef.current) return; // Prevent double scanning
    
    // 1. Obtener datos frescos del caché (evita el problema del closure obsoleto de React)
    const currentEmployees = getStoredData('employees', initialEmployees);

    const employeeId = scannedText.trim().toUpperCase();
    const emp = currentEmployees.find((e: Employee) => String(e.id).trim().toUpperCase() === employeeId);
    if (!emp) {
      setMessage(`Leído: "${employeeId}" | BD: ${currentEmployees.length} emps`);
      return;
    }
    
    isProcessingRef.current = true;
    setStatus('processing');
    setMessage(`Verificando a ${emp.name}...`);
    setScanAlerts([]); // Reset alerts

    let capturedPhoto: string | undefined = undefined;
    try {
      const videoElement =
        (scanMode === 'face'
          ? faceVideoRef.current
          : (document.querySelector('#reader video') as HTMLVideoElement)) || null;
      if (videoElement) {

        // --- FACE ID VALIDATION (when scanning via QR) ---
        if (!skipFaceCheck && emp.faceDescriptor && isFaceModelLoadedRef.current) {
          setMessage('Analizando rostro (FaceID)...');
          await new Promise(r => setTimeout(r, 100)); // allow UI to update
          
          const analysis = preprocessVideoFrame(
            videoElement,
            offscreenCanvasRef.current || undefined
          );
          const inputSource = analysis ? analysis.canvas : videoElement;
          const detection = await faceapi.detectSingleFace(
            inputSource, 
            new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 })
          )
            .withFaceLandmarks()
            .withFaceDescriptor();
          
          if (detection) {
            const distance = faceapi.euclideanDistance(detection.descriptor, new Float32Array(emp.faceDescriptor));
            if (distance > 0.65) { // Tolerancia aumentada a 0.65 (iluminación variada)
               setStatus('error');
               setMessage('❌ ROSTRO NO COINCIDE. Intento de Suplantación.');
               setTimeout(() => {
                 setStatus('scanning');
                 setMessage('Acerca tu Código QR a la cámara');
                 isProcessingRef.current = false;
               }, 5000);
               return; // BLOCKS THE SCAN!
            }
            // Passed Face ID
          } else {
            setStatus('error');
            setMessage('❌ No se detectó rostro frente a la cámara. Mira a la lente.');
            setTimeout(() => {
              setStatus('scanning');
              setMessage('Acerca tu Código QR a la cámara');
              isProcessingRef.current = false;
            }, 4500);
            return; // BLOCKS THE SCAN!
          }
        }

        const canvas = document.createElement('canvas');
        // Usamos una resolución pequeña para no saturar el localStorage
        canvas.width = 320;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
          capturedPhoto = canvas.toDataURL('image/jpeg', 0.6);
        }
      }
    } catch (e) {
      console.warn("Error en análisis de cámara:", e);
    }

    try {

    const now = new Date();
    const timeStr = now.toLocaleTimeString('es-MX', { hour12: false, hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toISOString().split('T')[0];

    const recordsRaw = getStoredData('attendance', [] as AttendanceRecord[]);
    const records = Array.isArray(recordsRaw) ? recordsRaw : [];
    
    const existingIndex = records.findIndex((r: AttendanceRecord) => r.employeeId === employeeId && r.date === dateStr);
    
    let updatedRecords = [...records];
    let scanType = 'Entrada';
    let savedRec: AttendanceRecord;
    let alerts: string[] = [];

    const config = getStoredData('config', initialCompanyConfig);
    const shiftDef = config?.shifts?.find((s: any) => s.name === emp.shift);
    const shiftStart = shiftDef?.start || '07:00';

    // Mock Document Expiration Check: 6 months
    const hireDateObj = new Date(emp.hireDate);
    const monthsSinceHire = (now.getTime() - hireDateObj.getTime()) / (1000 * 60 * 60 * 24 * 30);
    if (monthsSinceHire > 6) {
      alerts.push('⚠️ Documentación Vencida: Pasa a Recursos Humanos (Caducidad 6 meses).');
    }

    if (existingIndex >= 0) {
      const existing = updatedRecords[existingIndex];
      savedRec = { ...existing };
      
      // Anti-spam: block scan if within 2 minutes of last scan
      let lastScanTime = '';
      if (existing.checkOut && existing.checkOut !== '--:--') lastScanTime = existing.checkOut;
      else if (existing.lunchIn) lastScanTime = existing.lunchIn;
      else if (existing.lunchOut) lastScanTime = existing.lunchOut;
      else lastScanTime = existing.checkIn;
      
      if (lastScanTime && lastScanTime !== '--:--') {
        const [lh, lm] = lastScanTime.split(':').map(Number);
        const [ch, cm] = timeStr.split(':').map(Number);
        const diffMins = (ch * 60 + cm) - (lh * 60 + lm);
        if (diffMins < 2 && diffMins >= 0) {
           setMessage('Ya registraste tu checada hace unos instantes.');
           setStatus('error');
           setTimeout(() => { 
             setStatus('scanning');
             setMessage('Acerca tu Código QR a la cámara');
             isProcessingRef.current = false;
           }, 4000);
           return;
        }
      }

      if (!existing.lunchOut) {
        scanType = 'Salida a Comer';
        savedRec.lunchOut = timeStr;
      } else if (!existing.lunchIn) {
        scanType = 'Regreso de Comer';
        savedRec.lunchIn = timeStr;
      } else {
        scanType = 'Salida Final';
        savedRec.checkOut = timeStr;
        
        // Overtime check (no limit, just register)
        if (shiftDef && shiftDef.end) {
           const shiftEnd = shiftDef.end;
           const [sh, sm] = shiftEnd.split(':').map(Number);
           const [ch, cm] = timeStr.split(':').map(Number);
           
           // Handle night shift crossing midnight
           let endTotal = sh * 60 + sm;
           let currentTotal = ch * 60 + cm;
           if (endTotal < 12 * 60 && currentTotal > 12 * 60) {
             // they might be clocking out early before midnight for a night shift ending next morning, 
             // but overtime only makes sense after the shift ends.
             currentTotal -= 24 * 60;
           } else if (currentTotal < 12 * 60 && endTotal > 12 * 60) {
              currentTotal += 24 * 60;
           }

           const extraMins = currentTotal - endTotal;
           if (extraMins > 0) {
              savedRec.overtimeHours = parseFloat((extraMins / 60).toFixed(1));
           }
        }
      }
      
      savedRec.gpsLocation = locationRef.current;
      if (capturedPhoto) savedRec.photoBase64 = capturedPhoto;
      updatedRecords[existingIndex] = savedRec;
    } else {
      // Entrada
      scanType = 'Entrada';
      
      // Tolerance logic: 10 mins retardo, 30 mins falta
      const [sh, sm] = shiftStart.split(':').map(Number);
      const [ch, cm] = timeStr.split(':').map(Number);
      const diffMins = (ch * 60 + cm) - (sh * 60 + sm);
      
      let statusToSet: AttendanceRecord['status'] = 'A Tiempo';
      if (diffMins > 30) {
        statusToSet = 'Falta';
        alerts.push(`❌ Excediste el límite de 30 min (Llegaste ${diffMins} min tarde). Se marcó como Falta.`);
      } else if (diffMins > 10) {
        statusToSet = 'Retardo Leve';
        const previousRetardos = records.filter(r => r.employeeId === employeeId && r.date.startsWith(dateStr.substring(0,7)) && r.status.includes('Retardo')).length;
        alerts.push(`⚠️ Retardo registrado (Tolerancia 10m). Llevas ${previousRetardos + 1} retardos este mes.`);
      }

      savedRec = {
        id: `ATT-${Date.now()}`,
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        date: dateStr,
        checkIn: timeStr,
        checkOut: '--:--',
        status: statusToSet,
        shift: emp.shift?.split(' ')[0] || 'Matutino',
        workHours: 8,
        overtimeHours: 0,
        verifiedByFace: true,
        gpsLocation: locationRef.current,
        photoBase64: capturedPhoto
      };
      updatedRecords.unshift(savedRec);
    }

    saveStoredData('attendance', updatedRecords);
    
    setScanAlerts(alerts);
    setScanAlerts(alerts);
    setStatus('success');
    setMessage(`¡Registro de ${scanType} Exitoso!`);
    setLastCheckIn(`${emp.name} - Hora: ${timeStr}`);

    // Sync to backend (fire and forget)
    syncSaveAttendance(savedRec);

    // Volver a permitir escanear automáticamente después de 4.5 segundos
    setTimeout(() => {
      setStatus('scanning');
      setMessage('Acerca tu Código QR a la cámara');
      setLastCheckIn(null);
      setScanAlerts([]);
      isProcessingRef.current = false;
    }, 4500);

    } catch (err: any) {
      console.error(err);
      setStatus('error');
      setMessage(`Error interno: ${err.message}`);
      setTimeout(() => {
        setStatus('scanning');
        setMessage('Acerca tu Código QR a la cámara');
        isProcessingRef.current = false;
      }, 5000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-5xl flex justify-end mb-4">
        {user?.role === 'admin' ? (
          <Link to="/" className="text-slate-400 hover:text-white flex items-center gap-2 transition-colors">
            <LogOut className="w-4 h-4" /> Volver al Portal RH
          </Link>
        ) : user?.role === 'kiosk' ? (
          <button
            type="button"
            onClick={logout}
            className="text-slate-400 hover:text-white flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Cerrar Sesión Checador
          </button>
        ) : (
          <Link to="/" className="text-slate-400 hover:text-white flex items-center gap-2 transition-colors">
            <LogOut className="w-4 h-4" /> Iniciar Sesión
          </Link>
        )}
      </div>
      
      <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-5 gap-6 bg-slate-800 rounded-3xl p-6 shadow-2xl border border-slate-700">
        
        {/* Left Column: Camera (takes 3 columns) */}
        <div className="flex flex-col gap-4 md:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              {scanMode === 'face' ? (
                <><ScanFace className="text-indigo-400" /> Checador Facial</>
              ) : (
                <><Fingerprint className="text-indigo-400" /> Kiosco Lector QR</>
              )}
            </h1>
            <div className="flex items-center gap-2">
              <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setScanMode('face')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    scanMode === 'face' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ScanFace className="w-3.5 h-3.5" /> Rostro
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode('qr')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    scanMode === 'qr' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" /> QR
                </button>
              </div>
              <button
                type="button"
                onClick={() => setFillLight((v) => !v)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  fillLight
                    ? 'bg-amber-400 text-slate-900 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
                title="Aro de luz en pantalla para entornos oscuros"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {fillLight ? 'Luz ON' : 'Luz'}
              </button>
              <div className="text-slate-400 flex items-center gap-1 text-sm font-mono bg-slate-900 px-3 py-1 rounded-full border border-slate-700">
                <Clock className="w-4 h-4 text-indigo-400" />
                {new Date().toLocaleTimeString('es-MX', { hour12: false, hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>

          <div
            className={`relative rounded-2xl overflow-hidden aspect-video bg-black shadow-inner border flex items-center justify-center transition-all duration-300 ${
              fillLight
                ? 'border-white ring-8 ring-white shadow-[0_0_60px_rgba(255,255,255,0.85)]'
                : 'border-slate-700'
            }`}
          >
            {status === 'loading' && (
              <div className="absolute z-10 flex flex-col items-center text-slate-300">
                <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                <p className="text-sm">{scanMode === 'face' ? 'Iniciando Checador Facial...' : 'Iniciando Lector QR...'}</p>
              </div>
            )}

            {scanMode === 'face' ? (
              <>
                <video
                  ref={faceVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-44 h-56 rounded-full border-2 border-dashed border-indigo-300/70" />
                </div>
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 bg-slate-900/80 text-slate-100 border border-slate-700">
                  {lighting === 'dark' || lighting === 'low' ? (
                    <><Moon className="w-3.5 h-3.5 text-amber-400" /> Poca luz — compensación activa</>
                  ) : lighting === 'bright' ? (
                    <><Sun className="w-3.5 h-3.5 text-sky-400" /> Mucha luz — balance activo</>
                  ) : (
                    <><Sun className="w-3.5 h-3.5 text-emerald-400" /> Iluminación óptima</>
                  )}
                </div>
              </>
            ) : (
              <div id="reader" className="w-full min-h-[300px]"></div>
            )}

            {/* Success Overlay */}
            {status === 'success' && (
              <div className="absolute inset-0 z-20 bg-emerald-500/95 flex flex-col items-center justify-center text-white backdrop-blur-md animate-in fade-in duration-300 p-6 text-center">
                <CheckCircle className="w-16 h-16 mb-3" />
                <h2 className="text-3xl font-bold mb-2">{message}</h2>
                <p className="text-emerald-100 font-medium text-xl mb-6">{lastCheckIn}</p>
                
                {/* Alerts Section */}
                {scanAlerts.length > 0 && (
                  <div className="w-full max-w-md flex flex-col gap-2">
                    {scanAlerts.map((alert, idx) => (
                      <div key={idx} className="bg-amber-500 text-amber-50 px-4 py-3 rounded-xl shadow-lg border border-amber-400/50 flex items-start text-left text-sm font-semibold animate-in slide-in-from-bottom-4" style={{ animationDelay: `${idx * 150}ms` }}>
                        {alert}
                      </div>
                    ))}
                  </div>
                )}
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



            {/* GPS Status */}
            <div className="p-4 bg-slate-800 rounded-xl flex items-center justify-between border border-slate-700 mt-auto">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isFaceModelLoaded ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-700 text-slate-400'}`}>
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-slate-200">Motor IA (FaceID)</h4>
                  <p className="text-xs text-slate-400">
                    {isFaceModelLoaded ? 'Activo y en tiempo real' : 'Cargando modelos...'}
                  </p>
                </div>
              </div>
              {isFaceModelLoaded && (
                <CheckCircle className="w-5 h-5 text-indigo-400" />
              )}
            </div>

            <div className="p-4 bg-slate-800 rounded-xl flex items-center justify-between border border-slate-700 mt-2">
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

            <div className="text-center mt-2">
              <p className="text-xs text-slate-500">
                Sistema de Control de Acceso ITISA<br/>
                La ubicación e identidad se guarda con fines de auditoría.
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
