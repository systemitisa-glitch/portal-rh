import { useState, useMemo, useEffect } from 'react';
import { 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Search, 
  Filter, 
  Download,
  History,
  ShieldCheck, 
  Calendar,
  AlertCircle,
  X,
  Fingerprint,
  MapPin,
  Camera
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { 
  type AttendanceRecord, 
  initialAttendance, 
  initialEmployees, 
  getStoredData 
} from '../data/mockData';

import { getAttendanceAudits, type AttendanceAuditEntry } from '../utils/auditLog';

export default function Attendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    const data = getStoredData('attendance', initialAttendance);
    return Array.isArray(data) ? data : [];
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  
  // Por defecto usa la fecha de hoy para inicializar
  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AttendanceAuditEntry[]>([]);

  const handleOpenAudit = () => {
    setAuditEntries(getAttendanceAudits());
    setShowAuditModal(true);
  };

  const handleBackupLFT = () => {
    const headers = ['ID', 'EmpleadoID', 'Nombre', 'Departamento', 'Fecha', 'Entrada', 'SalidaComida', 'RegresoComida', 'Salida', 'Estatus', 'VerificadoFace', 'Lat', 'Lng'];
    const rows = records.map(r => [
      r.id, r.employeeId, `"${r.employeeName}"`, `"${r.department}"`, r.date,
      r.checkIn || '', r.lunchOut || '', r.lunchIn || '', r.checkOut || '',
      r.status, (r as any).faceVerified ? 'SI' : 'NO',
      r.gpsLocation?.lat ?? '', r.gpsLocation?.lng ?? ''
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `respaldo_lft_asistencia_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [employees, setEmployees] = useState(() => {
    const data = getStoredData('employees', initialEmployees);
    return Array.isArray(data) ? data : [];
  });
  
  // Escuchar cambios en localStorage (ej. cuando el Kiosko registra una checada en otra pestaña/ventana)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'portal_rh_attendance') {
        setRecords(getStoredData('attendance', initialAttendance));
      }
      if (e.key === 'portal_rh_employees') {
        setEmployees(getStoredData('employees', initialEmployees));
      }
    };
    window.addEventListener('storage', handleStorageChange);
    
    // También hacemos un poll cada cierto tiempo por si acaso
    const interval = setInterval(() => {
      setRecords(getStoredData('attendance', initialAttendance));
      setEmployees(getStoredData('employees', initialEmployees));
    }, 5000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // KPIs basados en la fecha seleccionada y generación de faltas virtuales
  const dateRecords = useMemo(() => {
    const existing = records.filter(r => !selectedDate || r.date === selectedDate);
    
    if (!selectedDate) return existing;

    const todayStr = new Date().toISOString().split('T')[0];
    const isPast = selectedDate < todayStr;
    const isToday = selectedDate === todayStr;
    
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    // Encontrar empleados activos que no tienen checada en esta fecha
    const missingRecords: AttendanceRecord[] = [];
    employees.forEach((emp: any) => {
      if (emp.status !== 'Activo') return;
      const hasCheckedIn = existing.some(r => r.employeeId === emp.id);
      
      if (!hasCheckedIn) {
        let isFalta = false;
        
        if (isPast) {
          isFalta = true; // Si es un día pasado y no checó, es falta
        } else if (isToday) {
          const shiftMatch = emp.shift?.match(/\((\d{2}:\d{2})/);
          const shiftStart = shiftMatch ? shiftMatch[1] : '07:00';
          const [sh, sm] = shiftStart.split(':').map(Number);
          const shiftMins = sh * 60 + sm;
          
          if (currentMins - shiftMins > 30) {
            isFalta = true; // Si es hoy y pasaron >30 mins de su entrada, es falta
          }
        }

        if (isFalta) {
          missingRecords.push({
            id: `VIRTUAL-${emp.id}-${selectedDate}`,
            employeeId: emp.id,
            employeeName: emp.name,
            department: emp.department,
            date: selectedDate,
            checkIn: '--:--',
            checkOut: '--:--',
            status: 'Falta',
            shift: emp.shift?.split(' ')[0] || 'Diurno',
            workHours: 0,
            overtimeHours: 0,
            notes: 'No se registró checada'
          });
        }
      }
    });

    return [...existing, ...missingRecords];
  }, [records, selectedDate, employees]);

  const filteredRecords = useMemo(() => {
    return dateRecords.filter(r => {
      const matchSearch = `${r.employeeName} ${r.employeeId} ${r.department}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = selectedDept === 'Todos' || r.department === selectedDept;
      const matchStatus = selectedStatus === 'Todos' || r.status === selectedStatus;
      return matchSearch && matchDept && matchStatus;
    });
  }, [dateRecords, searchTerm, selectedDept, selectedStatus]);

  const totalEmployees = employees.filter((e: any) => e.status === 'Activo').length;
  const onTimeCount = dateRecords.filter(r => r?.status === 'A Tiempo').length;
  const lateCount = dateRecords.filter(r => r?.status?.includes('Retardo')).length;
  const absentCount = dateRecords.filter(r => r?.status === 'Falta').length;
  const punctualityRate = Math.round((onTimeCount / (totalEmployees || 1)) * 100);
  
  const totalOvertime = dateRecords.reduce((acc, r) => acc + (r?.overtimeHours || 0), 0);

  const handleExportCSV = () => {
    const headers = ['ID Empleado', 'Nombre', 'Departamento', 'Fecha', 'Entrada', 'Salida', 'Horas', 'Horas Extra', 'Estatus', 'Notas'];
    const rows = filteredRecords.map(r => [
      r.employeeId,
      `"${r.employeeName}"`,
      `"${r.department}"`,
      r.date,
      r.checkIn,
      r.checkOut || '--',
      r.workHours,
      r.overtimeHours,
      r.status,
      `"${r.notes || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `asistencia_itisa_${selectedDate || 'reporte'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Reporte de asistencia descargado en formato CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Control de Asistencia y Checador</h2>
          <p className="text-sm text-slate-500 mt-1">Monitoreo en tiempo real de checadas, retardos y cumplimiento de jornada (LFT).</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/reloj" className="btn-primary bg-indigo-600 hover:bg-indigo-700">
            <Fingerprint className="w-4 h-4 mr-2" />
            Abrir Kiosco Biométrico
          </Link>
          <button onClick={handleExportCSV} className="btn-outline">
            <Download className="w-4 h-4 mr-2 text-slate-500" />
            Exportar CSV
          </button>
          <button onClick={handleBackupLFT} className="btn-outline" title="Descarga respaldo completo para retención STPS/IMSS">
            <ShieldCheck className="w-4 h-4 mr-2 text-emerald-600" />
            Respaldo LFT
          </button>
          <button onClick={handleOpenAudit} className="btn-outline" title="Ver historial inalterable de cambios">
            <History className="w-4 h-4 mr-2 text-indigo-600" />
            Bitácora
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">A Tiempo</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{onTimeCount}</h3>
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                {punctualityRate}% puntualidad
              </span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Retardos del Día</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{lateCount}</h3>
              <span className="text-xs text-slate-500">Tolerancia 10 min</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-red-50 text-red-600">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Faltas / Omisiones</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{absentCount}</h3>
              <span className="text-xs text-red-600">Descuento aplicable</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Horas Extraordinarias</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{totalOvertime.toFixed(1)} hrs</h3>
              <span className="text-xs text-blue-600 font-medium">Autorizadas hoy</span>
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
              placeholder="Buscar colaborador o departamento..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Calendar className="w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary font-sans"
              />
            </div>

            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Todos">Todos los Departamentos</option>
              <option value="Producción">Producción</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Calidad">Calidad</option>
              <option value="Recursos Humanos">Recursos Humanos</option>
              <option value="Logística">Logística</option>
              <option value="Finanzas">Finanzas</option>
              <option value="Seguridad Industrial">Seguridad Industrial</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Todos">Todos los Estatus</option>
              <option value="A Tiempo">A Tiempo</option>
              <option value="Retardo Leve">Retardo Leve</option>
              <option value="Falta">Falta</option>
              <option value="Permiso">Permiso</option>
            </select>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200/80">
                <th className="px-6 py-3.5 font-semibold">Colaborador</th>
                <th className="px-6 py-3.5 font-semibold">Turno</th>
                <th className="px-6 py-3.5 font-semibold">Entrada</th>
                <th className="px-6 py-3.5 font-semibold">Comida</th>
                <th className="px-6 py-3.5 font-semibold">Salida</th>
                <th className="px-6 py-3.5 font-semibold text-center">Jornada</th>
                <th className="px-6 py-3.5 font-semibold text-center">T. Extra</th>
                <th className="px-6 py-3.5 font-semibold">Estatus</th>
                <th className="px-6 py-3.5 font-semibold text-right">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <p className="text-base font-medium">No se encontraron registros de checada con los filtros seleccionados.</p>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {r.employeeName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{r.employeeName}</p>
                          <p className="text-xs text-slate-500 font-mono">{r.employeeId} • {r.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-600">
                      {r.shift}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-sm font-semibold text-slate-700">
                        {r.checkIn}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                      {r.lunchOut && r.lunchIn ? `${r.lunchOut} - ${r.lunchIn}` : '--'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-sm text-slate-700">
                        {r.checkOut || '--:--'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-xs font-medium px-2 py-1 rounded bg-slate-100 text-slate-700">
                        {r.workHours}h
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {r.overtimeHours > 0 ? (
                        <span className="text-xs font-semibold px-2 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">
                           +{r.overtimeHours}h
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">0h</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                        r.status === 'A Tiempo' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : r.status.includes('Retardo')
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : r.status === 'Falta'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          r.status === 'A Tiempo' ? 'bg-emerald-500' : r.status.includes('Retardo') ? 'bg-amber-500' : 'bg-red-500'
                        }`}></span>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-xs">
                      <div className="flex items-center justify-end gap-2">
                        {r.verifiedByFace && (
                          <span title="Verificado con FaceID" className="p-1 bg-indigo-50 text-indigo-600 rounded">
                            <Fingerprint className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {r.gpsLocation && (
                          <a
                            href={`https://www.google.com/maps?q=${r.gpsLocation.lat},${r.gpsLocation.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Ver ubicación en mapa: ${r.gpsLocation.lat.toFixed(4)}, ${r.gpsLocation.lng.toFixed(4)}`}
                            className="p-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded cursor-pointer transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {r.photoBase64 && (
                          <div 
                            className="relative group cursor-pointer"
                            onClick={() => setSelectedPhoto(r.photoBase64 || null)}
                          >
                            <span title="Fotografía de auditoría" className="p-1 bg-amber-50 text-amber-600 rounded flex items-center justify-center hover:bg-amber-100 transition-colors">
                              <Camera className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        )}
                        <span className="text-slate-500 italic max-w-[120px] truncate ml-1">
                          {r.notes || 'Normal'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Photo Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowAuditModal(false)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                Bitácora de Auditoría de Asistencia
              </h3>
              <button onClick={() => setShowAuditModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-semibold">Cerrar</button>
            </div>
            <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
              {auditEntries.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No hay modificaciones manuales registradas. Todas las checadas están intactas.</p>
              ) : (
                auditEntries.map(entry => (
                  <div key={entry.id} className="py-3 text-sm">
                    <div className="flex justify-between font-medium text-slate-800">
                      <span>{entry.employeeName} ({entry.employeeId})</span>
                      <span className="text-xs text-slate-400">{new Date(entry.timestamp).toLocaleString('es-MX')}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      <strong>{entry.field}:</strong> {entry.oldValue || '—'} → {entry.newValue || '—'} · <em>{entry.reason}</em> (por {entry.actor})
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedPhoto && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
          <div className="bg-white rounded-2xl shadow-2xl p-2 max-w-lg w-full relative" onClick={e => e.stopPropagation()}>
            <div className="absolute top-4 right-4 z-10 bg-black/20 rounded-full p-1 cursor-pointer hover:bg-black/40 transition-colors" onClick={() => setSelectedPhoto(null)}>
              <X className="w-6 h-6 text-white" />
            </div>
            <img src={selectedPhoto} alt="Evidencia de checada ampliada" className="w-full h-auto rounded-xl object-contain bg-slate-900" />
          </div>
        </div>
      )}
    </div>
  );
}

