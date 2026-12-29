import { useEffect, useState, useRef, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LogOut, FileText, User, Phone, Calendar, Clock, Building2, KeyRound,
  CheckCircle2, XCircle, Palmtree, FileBadge, Receipt, HeartPulse, X,
  ChevronRight, Loader2, AlertCircle, Upload, ExternalLink,
  Wallet, BookOpen, Glasses, Shirt, Activity, Plus, Trash2, Gift, Download
} from 'lucide-react';
import { syncSaveIncident } from '../services/api';

const SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL as string;

const REQUIRED_DOCS = [
  'Identificación Oficial (INE)',
  'Comprobante de Domicilio',
  'Acta de Nacimiento',
  'Constancia de Situación Fiscal (RFC)',
  'Número de Seguridad Social (NSS)',
  'CURP (Formato Reciente)',
  'Comprobante de Estudios',
  'Cartas de Recomendación (2)',
  'Aviso de Retención Infonavit',
  'Recibos de Nómina'
];

const PRESTACIONES_OPCIONES = [
  { id: 'vacaciones', name: 'Solicitar Vacaciones', desc: 'Programa tus días de descanso LFT (Máx 6 días)', icon: Palmtree, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', accent: 'bg-emerald-600' },
  { id: 'horas_economicas', name: 'Horas Económicas', desc: 'Solicita permiso por horas', icon: Clock, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-100', accent: 'bg-sky-600' },
  { id: 'prestamo', name: 'Préstamo Personal', desc: 'Sin cobro de intereses', icon: Wallet, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100', accent: 'bg-indigo-600' },
  { id: 'utiles', name: 'Apoyo Útiles Escolares', desc: 'Para hijos o estudiantes', icon: BookOpen, color: 'text-fuchsia-600', bg: 'bg-fuchsia-50', border: 'border-fuchsia-100', accent: 'bg-fuchsia-600' },
  { id: 'lentes', name: 'Apoyo Anteojos', desc: 'Hasta $1,500.00 en nómina', icon: Glasses, color: 'text-cyan-600', bg: 'bg-cyan-50', border: 'border-cyan-100', accent: 'bg-cyan-600' },
  { id: 'uniformes', name: 'Uniformes', desc: 'Solicitud de prendas adicionales', icon: Shirt, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100', accent: 'bg-purple-600' },
  { id: 'covid', name: 'Apoyo COVID-19', desc: 'Pruebas, medicinas y vitaminas', icon: Activity, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100', accent: 'bg-red-600' },
  { id: 'emergencia', name: 'Apoyo Emergencia Salud', desc: 'Honorarios, medicinas y transporte', icon: HeartPulse, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100', accent: 'bg-rose-600' }
];

const NAV_ITEMS = [
  { id: 'info', label: 'Mi Perfil', icon: User },
  { id: 'prestaciones', label: 'Prestaciones', icon: Palmtree },
  { id: 'docs', label: 'Mis Documentos', icon: FileText },
  { id: 'historial', label: 'Mi Historial', icon: Clock },
];

export default function ColaboradorPortal() {
  const { user, login, logout } = useAuth();

  const handleDownloadMyAttendance = () => {
    try {
      const raw = localStorage.getItem('attendance');
      const all = raw ? JSON.parse(raw) : [];
      const mine = Array.isArray(all)
        ? all.filter((r: any) => String(r.employeeId).toUpperCase() === String(user?.employeeId || '').toUpperCase())
        : [];
      const headers = ['Fecha', 'Entrada', 'SalidaComida', 'RegresoComida', 'Salida', 'Estatus', 'VerificadoFace'];
      const rows = mine.map((r: any) => [
        r.date || '', r.checkIn || '', r.lunchOut || '', r.lunchIn || '', r.checkOut || '', r.status || '', r.faceVerified ? 'SI' : 'NO'
      ]);
      const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e: string[]) => e.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `constancia_checadas_${user?.employeeId || 'colaborador'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error al descargar constancia:', err);
    }
  };
  const [employee, setEmployee] = useState<any>(user?.empleado || null);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>('info');
  const [loading, setLoading] = useState(true);

  // Cargar custom benefits de la configuración
  const customBenefits = useMemo(() => {
    try {
      const stored = localStorage.getItem('portal_rh_config');
      if (stored) {
        const config = JSON.parse(stored);
        return config.customBenefits || [];
      }
    } catch (e) {}
    return [];
  }, []);

  const TODAS_LAS_PRESTACIONES = useMemo(() => {
    const dinamicas = customBenefits.map((cb: any) => ({
      id: cb.id,
      name: cb.name,
      desc: 'Beneficio adicional configurado por RH',
      icon: Gift,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      border: 'border-orange-100',
      accent: 'bg-orange-600',
      isCustom: true
    }));
    return [...PRESTACIONES_OPCIONES, ...dinamicas];
  }, [customBenefits]);

  const [showChangePass, setShowChangePass] = useState(user?.esTemporal === true);
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // Formularios Modales
  const [showModal, setShowModal] = useState(false);
  const [requestType, setRequestType] = useState('');
  const [requestDate, setRequestDate] = useState(new Date().toISOString().split('T')[0]);
  const [requestReason, setRequestReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  const pushNotification = (title: string, message: string) => {
    try {
      const existing = JSON.parse(localStorage.getItem('portal_rh_notifications') || '[]');
      const newNotif = {
        id: Date.now().toString(),
        title,
        message,
        timestamp: new Date().toISOString(),
        read: false
      };
      const updated = [newNotif, ...existing].slice(0, 50);
      localStorage.setItem('portal_rh_notifications', JSON.stringify(updated));
      window.dispatchEvent(new StorageEvent('storage', { key: 'portal_rh_notifications' }));
    } catch(e) {}
  };
  
  // Estados Dinámicos para Formularios
  const [formData, setFormData] = useState<any>({
    vacationDays: [],
    schoolTarget: 'Para hijo del colaborador'
  });
  const handleFormChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }));
  };

  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // --- LOGICA DE SALDOS ---
  const balances = useMemo(() => {
    if (!employee || !employee.hireDate) return null;
    
    // Antigüedad
    const hire = new Date(employee.hireDate);
    const now = new Date('2026-09-09'); // Fecha simulada del portal
    let years = now.getFullYear() - hire.getFullYear();
    const m = now.getMonth() - hire.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < hire.getDate())) {
      years--;
    }
    years = Math.max(0, years);

    // Vacaciones
    let totalVacations = 0;
    if (years >= 1) {
      if (years === 1) totalVacations = 12;
      else if (years === 2) totalVacations = 14;
      else if (years === 3) totalVacations = 16;
      else if (years === 4) totalVacations = 18;
      else if (years === 5) totalVacations = 20;
      else if (years <= 10) totalVacations = 22;
      else if (years <= 15) totalVacations = 24;
      else if (years <= 20) totalVacations = 26;
      else if (years <= 25) totalVacations = 28;
      else totalVacations = 30;
    }

    const enjoyedVacations = incidents
      .filter(i => i.type === 'Vacaciones LFT' && (i.status === 'Aprobado' || i.status === 'Pendiente'))
      .reduce((sum, curr) => sum + (curr.daysCount || 0), 0);
    
    const availableVacations = Math.max(0, totalVacations - enjoyedVacations);

    // Horas Económicas
    let maxEcoHours = 24;
    if (years >= 1 && years <= 3) maxEcoHours = 48;
    else if (years >= 4) maxEcoHours = 72;

    const usedEcoHours = incidents
      .filter(i => i.type === 'Horas Económicas' && (i.status === 'Aprobado' || i.status === 'Pendiente'))
      .length * 3; // Asumimos aprox 3 hrs por evento para el visual, o deberiamos parsearlo del form. Para simplicidad mostramos eventos o asumimos. 
      // En el form se guarda ecoHours en formData, pero en los incidents solo dice 'Horas Económicas'.
      // Lo mejor es buscar en el string del 'reason' si hay horas. Como no tenemos el campo hours exacto, 
      // usaremos el count de "daysCount" que para horas podria estar guardado ahi, o simplemente mostramos "X aprobadas".
      
    // Prestaciones unicas en el año
    const usedLentes = incidents.some(i => i.type === 'Apoyo Anteojos' && i.status === 'Aprobado');
    const usedUtiles = incidents.some(i => i.type === 'Apoyo Útiles Escolares' && i.status === 'Aprobado');

    return {
      years,
      totalVacations,
      availableVacations,
      maxEcoHours,
      usedLentes,
      usedUtiles
    };
  }, [employee, incidents]);
  // ------------------------

  // Upload document state
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const benefitFileInputRef = useRef<HTMLInputElement>(null);
  const [pendingDocName, setPendingDocName] = useState<string | null>(null);

  useEffect(() => {
    if (!SCRIPT_URL || SCRIPT_URL.includes('AQUI')) { setLoading(false); return; }
    fetch(`${SCRIPT_URL}?action=getEmployees&t=${Date.now()}`)
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          const found = data.find((e: any) => e.id === user?.employeeId);
          if (found) {
            setEmployee({
              ...found,
              hireDate: found.hireDate || found.fecha_ingreso,
              shift: found.shift || found.turno,
              workSchedule: found.workSchedule || found.horario_laboral,
              lunchSchedule: found.lunchSchedule || found.horario_comida,
              phone: found.phone || found.telefono,
              bankAccount: found.bankAccount || found.cuenta_bancaria,
              emergencyContact: found.emergencyContact || found.contacto_emergencia,
              expediente_docs: found.expediente_docs
                ? (typeof found.expediente_docs === 'string' ? JSON.parse(found.expediente_docs) : found.expediente_docs)
                : {}
            });
          }
        }
      }).catch(() => {}).finally(() => setLoading(false));
    fetchIncidents();
  }, [user]);

  const fetchIncidents = () => {
    fetch(`${SCRIPT_URL}?action=getIncidents&t=${Date.now()}`)
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          const filtered = data.filter((i: any) => i.empleado_id === user?.employeeId || i.employeeId === user?.employeeId);
          setIncidents([...filtered].reverse());
        }
      }).catch(() => {});
  };

  const handleSaveProfile = async () => {
    // Optimistic UI update for instant feedback
    setIsEditingProfile(false);
    pushNotification('Perfil Actualizado', `Tus datos han sido actualizados correctamente.`);

    // Sync to backend silently in the background
    try {
      fetch(`${SCRIPT_URL}?action=saveEmployee`, {
        method: 'POST', 
        redirect: 'follow',
        body: JSON.stringify({ action: 'saveEmployee', employee: employee })
      }).catch(e => console.error('Error saving to GAS:', e));
    } catch (e) {
      console.error(e);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) { setPassError('Mínimo 6 caracteres.'); return; }
    if (newPass !== confirmPass) { setPassError('Las contraseñas no coinciden.'); return; }
    setChangingPass(true); setPassError('');
    try {
      const res = await fetch(`${SCRIPT_URL}?action=changePassword`, {
        method: 'POST', redirect: 'follow',
        body: JSON.stringify({ action: 'changePassword', empleado_id: user?.employeeId, nueva_password: newPass })
      });
      const data = await res.json();
      if (data.ok) { setShowChangePass(false); if (user) login({ ...user, esTemporal: false }); }
      else { setPassError(data.error || 'Error al cambiar contraseña.'); }
    } catch { setPassError('Error de conexión.'); }
    finally { setChangingPass(false); }
  };

  const handleRequestBenefit = (id: string) => {
    setRequestType(id); 
    setShowModal(true); 
    setSubmitMessage('');
    setRequestDate(new Date().toISOString().split('T')[0]); 
    setRequestReason('');
    setFormData({
      vacationDays: [],
      schoolTarget: 'Para hijo del colaborador'
    });
  };

  const addVacationDay = () => {
    if (formData.vacationDays.length >= 6) return;
    if (requestDate && !formData.vacationDays.includes(requestDate)) {
      handleFormChange('vacationDays', [...formData.vacationDays, requestDate].sort());
    }
  };

  const removeVacationDay = (d: string) => {
    handleFormChange('vacationDays', formData.vacationDays.filter((x: string) => x !== d));
  };

  const processBenefitFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Check size limit: 50MB (52428800 bytes)
    if (file.size > 52428800) {
      alert('El archivo supera el límite de 50MB. Por favor, comprímelo o sube un archivo más ligero.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const base64 = dataUrl.split(',')[1];
      handleFormChange('file_base64', base64);
      handleFormChange('file_mime', file.type || 'application/octet-stream');
      handleFormChange('file_name', file.name);
    };
    reader.readAsDataURL(file);
  };

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setIsSubmitting(true); setSubmitMessage('');

    const opt = TODAS_LAS_PRESTACIONES.find(o => o.id === requestType);
    let tipo = opt ? (opt.isCustom ? opt.name : 'Solicitud: ' + opt.name) : 'Solicitud';
    if (requestType === 'vacaciones') tipo = 'Vacaciones LFT';
    
    // Construir la justificación basada en el formulario
    let finalReason = requestReason;
    let finalFolioIMSS = ''; // URL o comprobantes
    let fileUrl = '';

    // Si hay archivo, subirlo primero
    if (formData.file_base64) {
      try {
        const res = await fetch(`${SCRIPT_URL}?action=uploadDocument`, {
          method: 'POST', redirect: 'follow',
          body: JSON.stringify({
            action: 'uploadDocument',
            empleado_id: employee.id,
            doc_name: `Comprobante_${requestType}_${Date.now()}`,
            file_base64: formData.file_base64,
            file_mime: formData.file_mime,
            file_name: formData.file_name,
          })
        });
        const data = await res.json();
        if (data.ok) {
          fileUrl = data.url;
        }
      } catch (err) {
        setSubmitMessage('Error al subir el comprobante. Inténtalo de nuevo.');
        setIsSubmitting(false);
        return;
      }
    }

    if (requestType === 'vacaciones') {
      if (formData.vacationDays.length === 0) {
        setSubmitMessage('Debes seleccionar al menos un día de vacaciones.');
        setIsSubmitting(false);
        return;
      }
      finalReason = `Días solicitados:\n${formData.vacationDays.join('\n')}\n\nComentarios: ${requestReason}`;
    } else if (requestType === 'horas_economicas') {
      finalReason = `Horas solicitadas: ${formData.ecoHours || 1}\nDía de aplicación: ${formData.ecoDate}\nComentarios: ${requestReason}`;
    } else if (requestType === 'prestamo') {
      finalReason = `Monto: $${formData.loanAmount}\nQuincenas a pagar: ${formData.loanPayments}\nFecha requerida: ${formData.loanDate}\nConfirmación tarjeta: ${formData.loanCard}\nComentarios: ${requestReason}`;
    } else if (requestType === 'utiles') {
      finalReason = `Apoyo destinado a: ${formData.schoolTarget}\nArchivo adjunto: Sí\nComentarios: ${requestReason}`;
      finalFolioIMSS = fileUrl;
    } else if (requestType === 'lentes') {
      if (!formData.glassesNotice) {
        setSubmitMessage('Debes aceptar el uso obligatorio de los lentes.');
        setIsSubmitting(false);
        return;
      }
      finalReason = `Aviso aceptado: Sí, de uso obligatorio.\nArchivo adjunto: Sí\nComentarios: ${requestReason}`;
      finalFolioIMSS = fileUrl;
    } else if (requestType === 'uniformes') {
      finalReason = `Cantidad de prendas: ${formData.uniformCount}\nComentarios: ${requestReason}`;
    } else if (requestType === 'covid' || requestType === 'emergencia') {
      finalReason = `Veces que se ha otorgado anteriormente: ${formData.supportTimes || 0}\nComentarios: ${requestReason}`;
    }

    const newInc: any = {
      id: `REQ-${Date.now().toString().slice(-4)}`, employeeId: employee.id,
      employeeName: employee.name, department: employee.department,
      type: tipo, startDate: requestDate, endDate: requestDate,
      daysCount: requestType === 'vacaciones' ? formData.vacationDays.length : 1, 
      status: 'Pendiente', reason: finalReason,
      folioIMSS: finalFolioIMSS
    };
    
    const res = await syncSaveIncident(newInc);
    if (res.ok) {
      setSubmitMessage('Solicitud enviada correctamente a RH.');
      pushNotification('Nueva Solicitud de Prestación', `El colaborador ${employee.name} ha solicitado: ${opt?.name}`);
      setTimeout(() => { setShowModal(false); fetchIncidents(); }, 2000);
    } else { setSubmitMessage('Error: ' + (res.error || 'No se pudo enviar.')); }
    setIsSubmitting(false);
  };

  if (showChangePass) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500 shadow-xl mb-4">
              <KeyRound className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Cambio de Contraseña Requerido</h1>
            <p className="text-slate-400 text-sm mt-2">
              Hola <span className="text-white font-semibold">{user?.name}</span>, tu contraseña es temporal.<br />
              Debes establecer una nueva para continuar.
            </p>
          </div>
          <form onSubmit={handleChangePassword} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Nueva Contraseña</label>
              <input type="password" value={newPass} onChange={e => { setNewPass(e.target.value); setPassError(''); }}
                placeholder="Mínimo 6 caracteres" autoFocus
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-amber-400/50 transition-all" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Confirmar Contraseña</label>
              <input type="password" value={confirmPass} onChange={e => { setConfirmPass(e.target.value); setPassError(''); }}
                placeholder="Repite tu contraseña"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-amber-400/50 transition-all" />
            </div>
            {passError && <p className="text-rose-400 text-xs bg-rose-500/10 px-3 py-2 rounded-lg">{passError}</p>}
            <button type="submit" disabled={changingPass}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-semibold text-sm transition-all shadow-lg disabled:opacity-60 flex items-center justify-center gap-2">
              {changingPass ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              {changingPass ? 'Guardando...' : 'Establecer Nueva Contraseña'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50 p-6">
        <AlertCircle className="w-12 h-12 text-amber-400" />
        <p className="text-slate-600 text-center">No se encontró tu expediente.<br />Contacta a Recursos Humanos.</p>
        <button onClick={logout} className="mt-2 flex items-center gap-2 text-sm text-slate-500 hover:text-rose-600 transition-colors">
          <LogOut className="w-4 h-4" /> Cerrar Sesión
        </button>
      </div>
    );
  }

  const expediente = employee.expediente_docs || {};
  const docsOk = REQUIRED_DOCS.filter(d => expediente[d] === true || (d === 'Recibos de Nómina' && expediente['Recibos de Nómina'])).length;
  const initials = employee.name?.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase() || 'CO';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">

      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 leading-none">Portal Colaborador</p>
              <p className="text-[11px] text-slate-500">ITISA Recursos Humanos</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadMyAttendance}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
            title="Descargar constancia de checadas (LFT)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Constancia Checadas</span>
          </button>
          <button onClick={logout}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-lg transition-all">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Cerrar Sesión</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 flex gap-6">

        <aside className="w-64 flex-shrink-0 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col items-center text-center gap-2 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg">
              <span className="text-xl font-bold text-white">{initials}</span>
            </div>
            <div>
              <p className="font-bold text-slate-800 text-sm leading-tight">{employee.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{employee.role} · {employee.department}</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
              employee.status === 'Activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${employee.status === 'Activo' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {employee.status || 'Activo'}
            </span>
            <p className="text-[11px] font-mono text-slate-400 bg-slate-50 px-2 py-1 rounded-md">ID: {employee.id}</p>
          </div>

          <nav className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button key={item.id} onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-5 py-3.5 text-sm font-semibold transition-all group ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  } ${idx !== 0 ? 'border-t border-slate-100' : ''}`}>
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                  <span className="flex-1 text-left">{item.label}</span>
                  <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-white/70' : 'text-slate-300'}`} />
                </button>
              );
            })}
          </nav>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Resumen</p>
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">Documentos</p>
              <p className="text-xs font-bold text-slate-800">{docsOk}/{REQUIRED_DOCS.length}</p>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.round(docsOk / REQUIRED_DOCS.length * 100)}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">Solicitudes totales</p>
              <p className="text-xs font-bold text-slate-800">{incidents.length}</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">

          {activeTab === 'info' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 animate-in fade-in duration-200">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-500" /> Información Personal y Laboral
                </h2>
                {!isEditingProfile ? (
                  <button onClick={() => setIsEditingProfile(true)} className="text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-2 rounded-lg hover:bg-indigo-100 transition-colors">
                    Editar Información
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => setIsEditingProfile(false)} className="text-sm font-bold text-slate-600 bg-slate-100 px-4 py-2 rounded-lg hover:bg-slate-200 transition-colors">
                      Cancelar
                    </button>
                    <button onClick={handleSaveProfile} disabled={isSubmitting} className="text-sm font-bold text-white bg-indigo-600 px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2">
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      Guardar
                    </button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[
                  { label: 'Correo Electrónico', value: employee.email, key: 'email', readonly: false },
                  { label: 'Fecha de Ingreso', value: employee.hireDate, icon: Calendar, key: 'hireDate', readonly: true },
                  { label: 'Turno Asignado', value: employee.shift || 'Diurno', icon: Clock, key: 'shift', readonly: true },
                  { label: 'Horario Laboral', value: employee.workSchedule || '08:00 - 18:00', key: 'workSchedule', readonly: true },
                  { label: 'Hora de Comida', value: employee.lunchSchedule || '14:00 - 15:00', key: 'lunchSchedule', readonly: true },
                  { label: 'Teléfono', value: employee.phone || '', icon: Phone, key: 'phone', readonly: false },
                  { label: 'Cuenta Bancaria (Nómina)', value: employee.bankAccount || '', key: 'bankAccount', readonly: false },
                  { label: 'Contacto de Emergencia', value: employee.emergencyContact || '', key: 'emergencyContact', readonly: false },
                  { label: 'Salario Diario Base', value: employee.dailySalary ? `$${Number(employee.dailySalary).toFixed(2)} MXN` : 'N/A', key: 'dailySalary', readonly: true },
                ].map((field: any) => {
                  const Icon = field.icon;
                  return (
                    <div key={field.label} className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        {Icon && <Icon className="w-3.5 h-3.5" />}
                        {field.label}
                      </label>
                      {isEditingProfile && !field.readonly ? (
                        <input
                          type="text"
                          value={field.value}
                          onChange={(e) => setEmployee({...employee, [field.key]: e.target.value})}
                          className="px-4 py-2 bg-white border border-indigo-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all h-[44px]"
                          placeholder={field.label}
                        />
                      ) : (
                        <div className="px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-semibold text-slate-700 min-h-[44px] flex items-center">
                          {field.value || 'No registrado'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'prestaciones' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Dashboard de Saldos */}
              {balances && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
                    <Palmtree className="w-24 h-24 absolute -bottom-4 -right-4 text-white opacity-10" />
                    <p className="text-emerald-100 text-xs font-bold uppercase tracking-wider mb-1">Vacaciones LFT</p>
                    <h3 className="text-3xl font-black">{balances.availableVacations} <span className="text-sm font-medium opacity-80">días</span></h3>
                    <p className="text-xs text-emerald-100 mt-2">De {balances.totalVacations} días por ley ({balances.years} años ant.)</p>
                  </div>
                  
                  <div className="bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
                    <Clock className="w-24 h-24 absolute -bottom-4 -right-4 text-white opacity-10" />
                    <p className="text-sky-100 text-xs font-bold uppercase tracking-wider mb-1">Hrs Económicas</p>
                    <h3 className="text-3xl font-black">{balances.maxEcoHours} <span className="text-sm font-medium opacity-80">h. Límite</span></h3>
                    <p className="text-xs text-sky-100 mt-2">Verifica tus permisos aprobados abajo</p>
                  </div>

                  <div className={`rounded-2xl p-5 shadow-lg relative overflow-hidden border ${balances.usedUtiles ? 'bg-slate-100 border-slate-200 text-slate-500' : 'bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white border-transparent'}`}>
                    <BookOpen className="w-24 h-24 absolute -bottom-4 -right-4 opacity-10" />
                    <p className="text-xs font-bold uppercase tracking-wider mb-1 opacity-80">Útiles Escolares</p>
                    <h3 className="text-xl font-black mt-2">{balances.usedUtiles ? 'Utilizado' : 'Disponible'}</h3>
                    <p className="text-xs mt-2 opacity-80">{balances.usedUtiles ? 'Ya usaste este apoyo en 2026' : '1 apoyo por año de nómina'}</p>
                  </div>

                  <div className={`rounded-2xl p-5 shadow-lg relative overflow-hidden border ${balances.usedLentes ? 'bg-slate-100 border-slate-200 text-slate-500' : 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white border-transparent'}`}>
                    <Glasses className="w-24 h-24 absolute -bottom-4 -right-4 opacity-10" />
                    <p className="text-xs font-bold uppercase tracking-wider mb-1 opacity-80">Apoyo Lentes</p>
                    <h3 className="text-xl font-black mt-2">{balances.usedLentes ? 'Utilizado' : 'Disponible'}</h3>
                    <p className="text-xs mt-2 opacity-80">{balances.usedLentes ? 'Ya usaste este apoyo en 2026' : 'Hasta $1,500 en factura'}</p>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
                <h2 className="text-xl font-bold text-slate-800 mb-2 flex items-center gap-2">
                  <Gift className="w-5 h-5 text-primary" /> Catálogo de Prestaciones
                </h2>
                <p className="text-sm text-slate-500 mb-8">Selecciona el tipo de solicitud. Tu petición llegará directamente a Recursos Humanos.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {TODAS_LAS_PRESTACIONES.map(opt => {
                    const Icon = opt.icon;
                    return (
                      <button key={opt.id} onClick={() => handleRequestBenefit(opt.id)}
                        className={`flex items-start gap-4 p-6 rounded-2xl border ${opt.bg} ${opt.border} text-left hover:shadow-md hover:scale-[1.01] transition-all group`}>
                        <div className={`w-12 h-12 rounded-xl ${opt.accent} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className={`font-bold text-sm ${opt.color}`}>{opt.name}</p>
                          <p className="text-xs text-slate-500 mt-1">{opt.desc}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 flex-shrink-0 mt-1 transition-colors" />
                      </button>
                    );
                  })}
                </div>
              </div>
              {incidents.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
                  <h3 className="text-base font-bold text-slate-700 mb-4">Solicitudes Recientes</h3>
                  <div className="space-y-3">
                    {incidents.slice(0, 5).map((inc: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <div>
                          <p className="text-sm font-semibold text-slate-700">{inc.type}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{inc.startDate}</p>
                        </div>
                        <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                          inc.status === 'Aprobado' ? 'bg-emerald-50 text-emerald-700' :
                          inc.status === 'Rechazado' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                        }`}>{inc.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 animate-in fade-in duration-200">
              <div className="flex items-start justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-500" /> Mis Documentos y Recibos
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">Sube tus documentos obligatorios o visualiza tus recibos de nómina.</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-indigo-600">{docsOk}<span className="text-slate-300">/{REQUIRED_DOCS.length}</span></p>
                  <p className="text-xs text-slate-400">entregados</p>
                </div>
              </div>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !pendingDocName || !employee) return;
                  if (file.size > 52428800) {
                    setUploadError('El archivo supera el límite de 50MB.');
                    return;
                  }
                  
                  setUploadingDoc(pendingDocName);
                  setUploadError(null);
                  try {
                    const reader = new FileReader();
                    reader.onload = async (ev) => {
                      const dataUrl = ev.target?.result as string;
                      // dataUrl = "data:mime/type;base64,XXXX"
                      const base64 = dataUrl.split(',')[1];
                      const mime = file.type || 'application/octet-stream';
                      const res = await fetch(`${SCRIPT_URL}?action=uploadDocument`, {
                        method: 'POST',
                        redirect: 'follow',
                        body: JSON.stringify({
                          action: 'uploadDocument',
                          empleado_id: employee.id,
                          doc_name: pendingDocName,
                          file_base64: base64,
                          file_mime: mime,
                          file_name: file.name,
                        })
                      });
                      const data = await res.json();
                      if (data.ok) {
                        // Update local state so UI reflects immediately
                        setEmployee((prev: any) => ({
                          ...prev,
                          expediente_docs: {
                            ...(prev.expediente_docs || {}),
                            [pendingDocName!]: data.url || true
                          }
                        }));
                        pushNotification('Documento Subido', `El colaborador ${employee.name} ha subido su documento: ${pendingDocName}`);
                      } else {
                        setUploadError(data.error || 'No se pudo subir el archivo.');
                      }
                      setUploadingDoc(null);
                      setPendingDocName(null);
                    };
                    reader.readAsDataURL(file);
                  } catch {
                    setUploadError('Error de conexión al subir el archivo.');
                    setUploadingDoc(null);
                    setPendingDocName(null);
                  }
                  // Reset input so the same file can be re-selected
                  e.target.value = '';
                }}
              />

              {uploadError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {uploadError}
                  <button onClick={() => setUploadError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
                </div>
              )}

              <div className="space-y-3">
                {REQUIRED_DOCS.map(doc => {
                  const val = (employee.expediente_docs || {})[doc];
                  const ok = val === true || typeof val === 'string';
                  const isUploading = uploadingDoc === doc;
                  
                  if (doc === 'Recibos de Nómina') {
                    // Solo lectura para el colaborador
                    return (
                      <div key={doc} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                        ok ? 'bg-indigo-50 border-indigo-100' : 'bg-slate-50 border-slate-100'
                      }`}>
                        <Receipt className={`w-5 h-5 flex-shrink-0 ${ok ? 'text-indigo-500' : 'text-slate-300'}`} />
                        <span className={`text-sm font-semibold flex-1 ${ok ? 'text-indigo-800' : 'text-slate-700'}`}>{doc}</span>
                        {ok && typeof val === 'string' ? (
                          <a href={val} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors">
                            Ver Documento <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">RH aún no sube tus recibos</span>
                        )}
                      </div>
                    )
                  }
                  
                  return (
                    <div key={doc} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                      ok ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100 hover:border-slate-200'
                    }`}>
                      {ok
                        ? <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                        : <XCircle className="w-5 h-5 text-slate-300 flex-shrink-0" />}
                      <span className={`text-sm font-semibold flex-1 ${ok ? 'text-emerald-800' : 'text-slate-700'}`}>{doc}</span>

                      {isUploading ? (
                        <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold">
                          <Loader2 className="w-4 h-4 animate-spin" /> Subiendo...
                        </div>
                      ) : ok ? (
                        <div className="flex items-center gap-2">
                          {typeof val === 'string' && (
                            <a href={val} target="_blank" rel="noreferrer" className="text-xs font-bold text-indigo-600 hover:underline">Ver</a>
                          )}
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                            Entregado ✓
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setPendingDocName(doc);
                            setUploadError(null);
                            fileInputRef.current?.click();
                          }}
                          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Subir
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 mt-4">Formatos aceptados: PDF, JPG, PNG. Máximo 50 MB por archivo.</p>
            </div>
          )}

          {activeTab === 'historial' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 animate-in fade-in duration-200">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Clock className="w-5 h-5 text-purple-500" /> Mi Historial de Solicitudes
              </h2>
              {incidents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Clock className="w-12 h-12 text-slate-200 mb-4" />
                  <p className="text-sm font-semibold text-slate-500">Sin solicitudes aún</p>
                  <p className="text-xs text-slate-400 mt-1">Tus incidencias y solicitudes aparecerán aquí.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {incidents.map((inc: any, i: number) => (
                    <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition-colors">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
                        inc.status === 'Aprobado' ? 'bg-emerald-500' : inc.status === 'Rechazado' ? 'bg-rose-500' : 'bg-amber-500'
                      }`}>
                        {inc.status === 'Aprobado' ? <CheckCircle2 className="w-5 h-5" /> : inc.status === 'Rechazado' ? <XCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-700 truncate">{inc.type}</p>
                        <p className="text-xs text-slate-400 mt-0.5">Fecha Creado: {inc.requestedAt || inc.startDate} · ID: {inc.id}</p>
                        {inc.reason && <p className="text-[11px] text-slate-500 mt-2 bg-white p-2 rounded-lg border border-slate-100 whitespace-pre-wrap leading-tight">{inc.reason}</p>}
                        {inc.folioIMSS && inc.folioIMSS.includes('http') && (
                          <a href={inc.folioIMSS} target="_blank" rel="noreferrer" className="inline-flex mt-2 text-xs text-indigo-600 font-bold hover:underline">
                            Ver Documento Adjunto
                          </a>
                        )}
                      </div>
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-full flex-shrink-0 self-start sm:self-center ${
                        inc.status === 'Aprobado' ? 'bg-emerald-50 text-emerald-700' : inc.status === 'Rechazado' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}>{inc.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </main>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            {(() => {
              const opt = PRESTACIONES_OPCIONES.find(o => o.id === requestType)!;
              const Icon = opt?.icon;
              return (
                <>
                  <div className={`${opt?.bg} ${opt?.border} border-b rounded-t-3xl px-8 py-6 flex items-center justify-between sticky top-0 z-10`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl ${opt?.accent} flex items-center justify-center`}>
                        {Icon && <Icon className="w-5 h-5 text-white" />}
                      </div>
                      <div>
                        <p className={`font-bold text-sm ${opt?.color}`}>{opt?.name}</p>
                        <p className="text-xs text-slate-500">Solicitud a Recursos Humanos</p>
                      </div>
                    </div>
                    <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <form onSubmit={submitRequest} className="p-8 space-y-5">
                    
                    {/* --- DYNAMIC FIELDS BASED ON REQUEST TYPE --- */}
                    
                    {/* Vacaciones */}
                    {requestType === 'vacaciones' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Seleccionar Días (Máx 6)</label>
                          <div className="flex gap-2">
                            <input type="date" value={requestDate} onChange={e => setRequestDate(e.target.value)}
                              className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                            <button type="button" onClick={addVacationDay} disabled={formData.vacationDays.length >= 6} className="bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl disabled:opacity-50 transition-colors">
                              <Plus className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                        {formData.vacationDays.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {formData.vacationDays.map((d: string) => (
                              <div key={d} className="flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1.5 rounded-full">
                                {d}
                                <button type="button" onClick={() => removeVacationDay(d)} className="hover:text-emerald-950"><X className="w-3.5 h-3.5" /></button>
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-slate-500">Días seleccionados: {formData.vacationDays.length}/6</p>
                      </div>
                    )}

                    {/* Horas Económicas */}
                    {requestType === 'horas_economicas' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cantidad de horas</label>
                          <input type="number" min="1" max="8" value={formData.ecoHours || ''} onChange={e => handleFormChange('ecoHours', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Día de aplicación</label>
                          <input type="date" value={formData.ecoDate || ''} onChange={e => handleFormChange('ecoDate', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                      </div>
                    )}

                    {/* Préstamo */}
                    {requestType === 'prestamo' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Monto solicitado ($)</label>
                          <input type="number" min="100" step="100" value={formData.loanAmount || ''} onChange={e => handleFormChange('loanAmount', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cantidad de pagos (Quincenas)</label>
                          <input type="number" min="1" max="24" value={formData.loanPayments || ''} onChange={e => handleFormChange('loanPayments', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Fecha en que requiere el préstamo</label>
                          <input type="date" value={formData.loanDate || ''} onChange={e => handleFormChange('loanDate', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Confirmar número de tarjeta de nómina</label>
                          <input type="text" value={formData.loanCard || ''} onChange={e => handleFormChange('loanCard', e.target.value)} required
                            placeholder="Ej. 4152 31XX XXXX XXXX"
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                      </div>
                    )}

                    {/* Útiles Escolares */}
                    {requestType === 'utiles' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">¿Para quién es el apoyo?</label>
                          <select value={formData.schoolTarget || 'Para hijo del colaborador'} onChange={e => handleFormChange('schoolTarget', e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20">
                            <option>Para hijo del colaborador</option>
                            <option>Para mí (colaborador estudiando)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Constancia, Boleta o Pago</label>
                          <input type="file" ref={benefitFileInputRef} onChange={processBenefitFile} accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" />
                          <button type="button" onClick={() => benefitFileInputRef.current?.click()}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50 text-indigo-600 font-semibold text-sm transition-colors">
                            <Upload className="w-4 h-4" /> {formData.file_name ? 'Cambiar archivo' : 'Subir archivo (PDF, JPG, PNG)'}
                          </button>
                          {formData.file_name && <p className="text-xs text-emerald-600 mt-2 font-semibold">Archivo listo: {formData.file_name}</p>}
                        </div>
                      </div>
                    )}

                    {/* Anteojos */}
                    {requestType === 'lentes' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Subir Comprobante / Recibo</label>
                          <input type="file" ref={benefitFileInputRef} onChange={processBenefitFile} accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" />
                          <button type="button" onClick={() => benefitFileInputRef.current?.click()}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50 text-indigo-600 font-semibold text-sm transition-colors">
                            <Upload className="w-4 h-4" /> {formData.file_name ? 'Cambiar recibo' : 'Subir recibo (PDF, JPG, PNG)'}
                          </button>
                          {formData.file_name && <p className="text-xs text-emerald-600 mt-2 font-semibold">Recibo listo: {formData.file_name}</p>}
                        </div>
                        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
                          <input type="checkbox" id="glassesNotice" checked={formData.glassesNotice || false} onChange={e => handleFormChange('glassesNotice', e.target.checked)} className="mt-1" />
                          <label htmlFor="glassesNotice" className="text-sm font-semibold text-amber-900 cursor-pointer">
                            Aviso: Entiendo que se deben utilizar los lentes obligatoriamente como lo indica el reglamento.
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Uniformes */}
                    {requestType === 'uniformes' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Fecha de Solicitud</label>
                          <input type="date" value={new Date().toISOString().split('T')[0]} readOnly disabled
                            className="w-full px-4 py-3 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-500" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cantidad de Prendas</label>
                          <input type="number" min="1" max="10" value={formData.uniformCount || '1'} onChange={e => handleFormChange('uniformCount', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                      </div>
                    )}

                    {/* COVID y Emergencia */}
                    {(requestType === 'covid' || requestType === 'emergencia') && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">¿Cuántas veces se te ha otorgado este apoyo?</label>
                          <input type="number" min="0" max="10" value={formData.supportTimes || '0'} onChange={e => handleFormChange('supportTimes', e.target.value)} required
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20" />
                        </div>
                        <p className="text-xs text-slate-500 italic">Nota: Recursos Humanos subirá el comprobante/receta a tu solicitud posteriormente.</p>
                      </div>
                    )}


                    {/* Prestaciones Dinamicas Extra */}
                    {requestType.startsWith('Solicitud: ') && (
                      <div className="space-y-4">
                        <p className="text-sm text-slate-600 mb-2">Por favor proporciona la información o documentos necesarios para solicitar esta prestación.</p>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Documento / Comprobante (Opcional)</label>
                          <input type="file" ref={benefitFileInputRef} onChange={processBenefitFile} accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" />
                          <button type="button" onClick={() => benefitFileInputRef.current?.click()}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50 text-indigo-600 font-semibold text-sm transition-colors">
                            <Upload className="w-4 h-4" /> {formData.file_name ? 'Cambiar archivo adjunto' : 'Adjuntar Archivo (PDF, JPG, PNG)'}
                          </button>
                          {formData.file_name && <p className="text-xs text-emerald-600 mt-2 font-semibold">Archivo listo: {formData.file_name}</p>}
                        </div>
                      </div>
                    )}

                    {/* COMMON REASON FIELD */}
                    <div className="pt-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Comentarios Adicionales <span className="font-normal text-slate-400">(Opcional)</span></label>
                      <textarea rows={3} value={requestReason} onChange={e => setRequestReason(e.target.value)}
                        placeholder="Escribe aquí más detalles..."
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all resize-none" />
                    </div>

                    {submitMessage && (
                      <div className={`p-4 rounded-xl text-xs font-semibold ${
                        submitMessage.includes('correctamente') ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>{submitMessage}</div>
                    )}
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setShowModal(false)}
                        className="flex-1 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                        Cancelar
                      </button>
                      <button type="submit" disabled={isSubmitting || (requestType === 'lentes' && !formData.glassesNotice)}
                        className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-70 flex items-center justify-center gap-2">
                        {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isSubmitting ? 'Enviando...' : 'Enviar Solicitud'}
                      </button>
                    </div>
                  </form>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
