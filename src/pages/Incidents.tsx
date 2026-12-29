import { useState, useMemo, useEffect } from 'react';
import { 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Check, 
  X, 
  ShieldAlert,
  UserCheck,
  Gift,
  Wallet, BookOpen, Glasses, Shirt, Activity, HeartPulse, Clock4, Receipt, FileBadge, Upload, Loader2
} from 'lucide-react';
import { 
  type IncidentRecord, 
  initialIncidents, 
  initialEmployees, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveIncident, syncUpdateIncidentStatus } from '../services/api';

const SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL as string;

const BENEFIT_TYPES = [
  { id: 'Solicitud: Préstamo Personal', name: 'Préstamo Personal', icon: Wallet, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  { id: 'Solicitud: Apoyo Útiles Escolares', name: 'Útiles Escolares', icon: BookOpen, color: 'text-fuchsia-600', bg: 'bg-fuchsia-50', border: 'border-fuchsia-200' },
  { id: 'Solicitud: Apoyo Anteojos', name: 'Apoyo Anteojos', icon: Glasses, color: 'text-cyan-600', bg: 'bg-cyan-50', border: 'border-cyan-200' },
  { id: 'Solicitud: Uniformes', name: 'Uniformes', icon: Shirt, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' },
  { id: 'Solicitud: Apoyo COVID-19', name: 'Apoyo COVID-19', icon: Activity, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
  { id: 'Solicitud: Apoyo Emergencia Salud', name: 'Emergencia Salud', icon: HeartPulse, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200' },
  { id: 'Solicitud: Horas Económicas', name: 'Horas Económicas', icon: Clock4, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-200' }
];

export default function Incidents() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() => 
    getStoredData('incidents', initialIncidents)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('Todos');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'incidencias' | 'prestaciones'>('incidencias');
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'portal_rh_incidents' || e.key === 'portal_rh_notifications') {
        setIncidents(getStoredData('incidents', []));
      }
    };
    window.addEventListener('storage', handleStorage);
    const int = setInterval(() => setIncidents(getStoredData('incidents', [])), 5000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(int);
    };
  }, []);

  // Real employees from local storage
  const storedEmployees = useMemo(() => getStoredData('employees', initialEmployees), []);

  // New incident form state
  const [formData, setFormData] = useState({
    employeeId: storedEmployees[0]?.id || '',
    type: 'Vacaciones LFT' as IncidentRecord['type'],
    startDate: '2026-09-15',
    endDate: '2026-09-18',
    folioIMSS: '',
    reason: ''
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Calculate days between start and end
  const calculateDays = (start: string, end: string) => {
    try {
      const d1 = new Date(start);
      const d2 = new Date(end);
      const diffTime = Math.abs(d2.getTime() - d1.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      return diffDays > 0 ? diffDays : 1;
    } catch {
      return 1;
    }
  };

  const handleStatusChange = (id: string, newStatus: 'Aprobado' | 'Rechazado') => {
    const approverName = newStatus === 'Aprobado' ? 'Lic. María Elena Torres (RH ITISA)' : 'Rechazado por Jefatura';
    const updated = incidents.map(inc => {
      if (inc.id === id) {
        return {
          ...inc,
          status: newStatus,
          approver: approverName
        };
      }
      return inc;
    });

    setIncidents(updated);
    saveStoredData('incidents', updated);
    showToast(`Incidencia ${newStatus === 'Aprobado' ? 'autorizada' : 'rechazada'}. Sincronizando con Sheets...`);
    syncUpdateIncidentStatus(id, newStatus, approverName).then((res) => {
      if (res.ok) showToast(`Estatus actualizado en Google Sheets.`);
    });
  };

  const handleCreateIncident = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = storedEmployees.find((e: any) => e.id === formData.employeeId);
    if (!emp) return;

    const days = calculateDays(formData.startDate, formData.endDate);

    const newInc: IncidentRecord = {
      id: `INC-2026-${Date.now().toString().slice(-4)}`,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      type: formData.type,
      startDate: formData.startDate,
      endDate: formData.endDate,
      daysCount: days,
      status: 'Pendiente',
      folioIMSS: formData.folioIMSS.trim() || undefined,
      reason: formData.reason,
      requestedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
    };

    const updated = [newInc, ...incidents];
    setIncidents(updated);
    saveStoredData('incidents', updated);
    setIsModalOpen(false);
    setFormData({
      employeeId: storedEmployees[0]?.id || '',
      type: 'Vacaciones LFT',
      startDate: '2026-09-15',
      endDate: '2026-09-18',
      folioIMSS: '',
      reason: ''
    });
    showToast(`Guardando incidencia en Google Sheets...`);
    syncSaveIncident(newInc).then((res) => {
      if (res.ok) showToast(`Incidencia guardada en Google Sheets con éxito.`);
    });
  };

  const filteredIncidents = useMemo(() => {
    return incidents.filter(inc => {
      const matchSearch = `${inc.employeeName} ${inc.employeeId} ${inc.department} ${inc.reason}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchType = selectedType === 'Todos' || inc.type.includes(selectedType);
      const matchStatus = selectedStatus === 'Todos' || inc.status === selectedStatus;
      return matchSearch && matchType && matchStatus;
    });
  }, [incidents, searchTerm, selectedType, selectedStatus]);

  // Metrics
  const pendingCount = incidents.filter(i => i.status === 'Pendiente').length;
  const approvedCount = incidents.filter(i => i.status === 'Aprobado').length;
  const imssCount = incidents.filter(i => i.type === 'Incapacidad IMSS').length;
  const totalDays = incidents.reduce((acc, curr) => acc + (curr.status === 'Aprobado' ? curr.daysCount : 0), 0);

  // Dynamically create benefit types from configuration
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
      icon: Gift,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      border: 'border-orange-200'
    }));
    return [...BENEFIT_TYPES, ...dinamicas];
  }, [customBenefits]);

  const benefitRequests = useMemo(() => {
    return incidents.filter(i => i.type.startsWith('Solicitud:'));
  }, [incidents]);

  const uploadRecipeForIncident = async (incident: IncidentRecord, file: File) => {
    setUploadingFor(incident.id);
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target?.result as string;
        const base64 = dataUrl.split(',')[1];
        
        const res = await fetch(`${SCRIPT_URL}?action=uploadDocument`, {
          method: 'POST', redirect: 'follow',
          body: JSON.stringify({
            action: 'uploadDocument',
            empleado_id: incident.employeeId,
            doc_name: `Receta_${incident.id}`,
            file_base64: base64,
            file_mime: file.type || 'application/pdf',
            file_name: file.name,
          })
        });
        const data = await res.json();
        
        if (data.ok && data.url) {
          const updated = incidents.map(inc => 
            inc.id === incident.id ? { ...inc, folioIMSS: data.url } : inc
          );
          setIncidents(updated);
          localStorage.setItem('incidents', JSON.stringify(updated));
          showToast('Receta/comprobante médico adjuntado correctamente.');
        } else {
          showToast('Error al subir comprobante.');
        }
        setUploadingFor(null);
      };
      reader.readAsDataURL(file);
    } catch {
      showToast('Error de conexión al subir comprobante.');
      setUploadingFor(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Incidencias, Permisos e Incapacidades</h2>
          <p className="text-sm text-slate-500 mt-1">Gestión legal y operativa conforme a la Ley Federal del Trabajo y normativa IMSS.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Nueva Solicitud
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('incidencias')}
          className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
            activeTab === 'incidencias' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          <AlertCircle className="w-4 h-4" /> 📋 Lista de Incidencias
        </button>
        <button 
          onClick={() => setActiveTab('prestaciones')}
          className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
            activeTab === 'prestaciones' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          <Gift className="w-4 h-4" /> 🎁 Solicitudes de Prestaciones
        </button>
      </div>

      {activeTab === 'incidencias' ? (
        <>
          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Por Autorizar</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{pendingCount}</h3>
              <span className="text-xs text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full">
                Pendientes RH
              </span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Aprobadas</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{approvedCount}</h3>
              <span className="text-xs text-emerald-600 font-medium">Listas prenómina</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-purple-50 text-purple-600">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Incapacidades IMSS</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{imssCount}</h3>
              <span className="text-xs text-purple-600 font-medium">Con folio oficial</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Días Acumulados</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{totalDays} d</h3>
              <span className="text-xs text-slate-500">Autorizados período</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por colaborador, motivo o ID..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Todos">Todos los Tipos</option>
              <option value="Vacaciones">Vacaciones LFT</option>
              <option value="Incapacidad">Incapacidad IMSS</option>
              <option value="Permiso con Goce">Permiso con Goce</option>
              <option value="Permiso sin Goce">Permiso sin Goce</option>
              <option value="Solicitud">Solicitud (Prestaciones)</option>
              <option value="Falta">Faltas</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Todos">Todos los Estados</option>
              <option value="Pendiente">Pendientes</option>
              <option value="Aprobado">Aprobadas</option>
              <option value="Rechazado">Rechazadas</option>
            </select>
          </div>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200/80">
                <th className="px-6 py-3.5 font-semibold">Folio / Empleado</th>
                <th className="px-6 py-3.5 font-semibold">Tipo Incidencia</th>
                <th className="px-6 py-3.5 font-semibold">Período</th>
                <th className="px-6 py-3.5 font-semibold text-center">Días</th>
                <th className="px-6 py-3.5 font-semibold">Justificación / Folio IMSS</th>
                <th className="px-6 py-3.5 font-semibold">Estado</th>
                <th className="px-6 py-3.5 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-base font-medium">No se encontraron solicitudes de incidencias.</p>
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {inc.employeeName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{inc.employeeName}</p>
                          <p className="text-xs text-slate-500 font-mono">{inc.id} • {inc.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                        inc.type.includes('Vacaciones') 
                          ? 'bg-blue-50 text-blue-700 border border-blue-100'
                          : inc.type.includes('Incapacidad')
                          ? 'bg-purple-50 text-purple-700 border border-purple-100'
                          : inc.type.includes('con Goce')
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {inc.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                      {inc.startDate} al {inc.endDate}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-bold text-slate-800 text-sm">{inc.daysCount}</span>
                      <span className="text-xs text-slate-400 ml-1">días</span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600 max-w-xs">
                      {inc.folioIMSS && (
                        <span className="inline-block font-mono font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded mr-1.5 mb-1">
                          {inc.folioIMSS}
                        </span>
                      )}
                      <p className="truncate" title={inc.reason}>{inc.reason}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                        inc.status === 'Aprobado'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : inc.status === 'Pendiente'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          inc.status === 'Aprobado' ? 'bg-emerald-500' : inc.status === 'Pendiente' ? 'bg-amber-500' : 'bg-red-500'
                        }`}></span>
                        {inc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {inc.status === 'Pendiente' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleStatusChange(inc.id, 'Aprobado')}
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                            title="Aprobar Solicitud"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleStatusChange(inc.id, 'Rechazado')}
                            className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
                            title="Rechazar Solicitud"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          {inc.approver ? 'Autorizado' : 'Finalizado'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Nueva Solicitud */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Registrar Solicitud de Incidencia
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateIncident} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Colaborador
                </label>
                <select 
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  required
                >
                  {storedEmployees.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id} - {emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Tipo de Incidencia
                </label>
                <select 
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                >
                  <option value="Vacaciones LFT">Vacaciones LFT (Reforma Vacaciones Dignas)</option>
                  <option value="Incapacidad IMSS">Incapacidad IMSS (Enfermedad / Riesgo de Trabajo)</option>
                  <option value="Permiso con Goce">Permiso con Goce (Duelo, Paternidad, Matrimonio)</option>
                  <option value="Permiso sin Goce">Permiso sin Goce de Sueldo</option>
                  <option value="Falta Justificada">Falta Justificada por Causa de Fuerza Mayor</option>
                  <option value="Falta Injustificada">Falta Injustificada</option>
                  <option value="Suspensión">Suspensión Disciplinaria</option>
                  <option value="Solicitud Especial">Solicitud Especial (Prestaciones)</option>
                </select>
              </div>

              {formData.type === 'Incapacidad IMSS' && (
                <div className="p-3 bg-purple-50 border border-purple-100 rounded-lg space-y-2">
                  <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider">
                    Folio Oficial IMSS (Certificado de Incapacidad)
                  </label>
                  <input 
                    type="text" 
                    placeholder="Ej. IMSS-HGZ24-XXXXX"
                    value={formData.folioIMSS}
                    onChange={(e) => setFormData({ ...formData, folioIMSS: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-400 font-mono"
                    required
                  />
                  <p className="text-xs text-purple-700">Requerido para control ante el Seguro Social y exención en prenómina.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Fecha Inicio
                  </label>
                  <input 
                    type="date" 
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Fecha Fin
                  </label>
                  <input 
                    type="date" 
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 flex items-center justify-between">
                <span>Días calculados para la solicitud:</span>
                <span className="font-bold text-slate-800 text-sm">
                  {calculateDays(formData.startDate, formData.endDate)} día(s)
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Motivo / Justificación Detallada
                </label>
                <textarea 
                  rows={3}
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Detallar causa, documentación comprobatoria o motivo legal..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="btn-outline"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn-primary"
                >
                  Registrar Incidencia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      ) : (
        /* TAB: PRESTACIONES */
        <>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p className="text-sm text-slate-500 mt-1">Gestión visual de los beneficios solicitados por los colaboradores.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {TODAS_LAS_PRESTACIONES.map(benefit => {
              const requestsForBenefit = benefitRequests.filter(r => r.type === benefit.id);
              if (requestsForBenefit.length === 0) return null;

              const Icon = benefit.icon;
              return (
                <div key={benefit.id} className={`rounded-2xl border ${benefit.border} bg-white shadow-sm overflow-hidden flex flex-col`}>
                  <div className={`${benefit.bg} px-4 py-3 border-b ${benefit.border} flex items-center justify-between`}>
                    <div className="flex items-center gap-2">
                      <Icon className={`w-5 h-5 ${benefit.color}`} />
                      <h3 className={`font-bold ${benefit.color}`}>{benefit.name}</h3>
                    </div>
                    <span className="bg-white text-xs font-bold px-2 py-0.5 rounded-full shadow-sm text-slate-600">
                      {requestsForBenefit.length}
                    </span>
                  </div>
                  
                  <div className="p-4 space-y-3 bg-slate-50/50 flex-1 min-h-[150px]">
                    {requestsForBenefit.map(req => (
                      <div key={req.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="text-sm font-bold text-slate-800">{req.employeeName}</p>
                            <p className="text-xs text-slate-500">{req.department}</p>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            req.status === 'Pendiente' ? 'bg-amber-100 text-amber-700' :
                            req.status === 'Aprobado' ? 'bg-emerald-100 text-emerald-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {req.status}
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-600 mb-3 bg-slate-50 p-2 rounded-lg border border-slate-100 whitespace-pre-wrap">
                          {req.reason || 'Sin justificación'}
                        </p>
                        
                        {req.folioIMSS && req.folioIMSS.includes('http') ? (
                          <a href={req.folioIMSS} target="_blank" rel="noreferrer" className="block mb-3 text-xs text-indigo-600 font-bold hover:underline">
                            Ver Documento Adjunto
                          </a>
                        ) : (
                          (req.type === 'Solicitud: Apoyo COVID-19' || req.type === 'Solicitud: Apoyo Emergencia Salud') && (
                            <div className="mb-3">
                              <input type="file" id={`upload-${req.id}`} className="hidden" accept=".pdf,.jpg,.png" 
                                onChange={e => {
                                  const file = e.target.files?.[0];
                                  if (file) uploadRecipeForIncident(req, file);
                                }} />
                              <label htmlFor={`upload-${req.id}`} className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">
                                {uploadingFor === req.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                                {uploadingFor === req.id ? 'Subiendo...' : 'Adjuntar Receta (RH)'}
                              </label>
                            </div>
                          )
                        )}
                        
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1 text-[10px] text-slate-400">
                            <Clock className="w-3 h-3" />
                            {req.requestedAt?.split(' ')[0] || req.startDate}
                          </div>
                          
                          {req.status === 'Pendiente' && (
                            <div className="flex gap-1">
                              <button 
                                onClick={() => handleStatusChange(req.id, 'Aprobado')}
                                className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100" title="Aprobar">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={() => handleStatusChange(req.id, 'Rechazado')}
                                className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100" title="Rechazar">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            
            {benefitRequests.length === 0 && (
              <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 bg-white rounded-2xl border border-slate-200 border-dashed">
                <Activity className="w-12 h-12 mb-3 text-slate-300" />
                <p className="text-lg font-medium">No hay solicitudes de prestaciones activas</p>
                <p className="text-sm">Las solicitudes de los colaboradores aparecerán aquí agrupadas por tipo.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
