import { useState, useMemo } from 'react';
import { 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Search, 
  Filter, 
  Download, 
  Plus, 
  Calendar,
  AlertCircle,
  X,
  Fingerprint,
  MapPin
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { 
  type AttendanceRecord, 
  initialAttendance, 
  initialEmployees, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveAttendance } from '../services/api';

export default function Attendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>(() => 
    getStoredData('attendance', initialAttendance)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [selectedDate, setSelectedDate] = useState('2026-09-09');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New check-in modal state
  const [newCheck, setNewCheck] = useState({
    employeeId: initialEmployees[0]?.id || '',
    type: 'Entrada' as 'Entrada' | 'Salida',
    time: '07:02',
    date: '2026-09-09',
    notes: ''
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchSearch = `${r.employeeName} ${r.employeeId} ${r.department}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = selectedDept === 'Todos' || r.department === selectedDept;
      const matchStatus = selectedStatus === 'Todos' || r.status === selectedStatus;
      const matchDate = !selectedDate || r.date === selectedDate;
      return matchSearch && matchDept && matchStatus && matchDate;
    });
  }, [records, searchTerm, selectedDept, selectedStatus, selectedDate]);

  // KPIs
  const totalEmployees = initialEmployees.length;
  const onTimeCount = records.filter(r => r.status === 'A Tiempo').length;
  const lateCount = records.filter(r => r.status.includes('Retardo')).length;
  const absentCount = records.filter(r => r.status === 'Falta').length;
  const punctualityRate = Math.round((onTimeCount / (totalEmployees || 1)) * 100);

  const handleRegisterCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = initialEmployees.find(e => e.id === newCheck.employeeId);
    if (!emp) return;

    // Check if record exists for date
    const existingIndex = records.findIndex(r => r.employeeId === newCheck.employeeId && r.date === newCheck.date);
    let updatedRecords = [...records];

    if (existingIndex >= 0) {
      const existing = updatedRecords[existingIndex];
      if (newCheck.type === 'Salida') {
        existing.checkOut = newCheck.time;
        // calculate hours approximate
        existing.workHours = 8.0;
        if (newCheck.notes) existing.notes = newCheck.notes;
      } else {
        existing.checkIn = newCheck.time;
      }
      updatedRecords[existingIndex] = existing;
    } else {
      // New row
      const isLate = newCheck.time > '07:10';
      const newRec: AttendanceRecord = {
        id: `ATT-${Date.now()}`,
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        date: newCheck.date,
        checkIn: newCheck.time,
        checkOut: '--:--',
        status: isLate ? 'Retardo Leve' : 'A Tiempo',
        shift: emp.shift.split(' ')[0] || 'Matutino',
        workHours: 8.0,
        overtimeHours: 0,
        notes: newCheck.notes || undefined
      };
      updatedRecords.unshift(newRec);
    }

    setRecords(updatedRecords);
    saveStoredData('attendance', updatedRecords);
    setIsModalOpen(false);
    showToast(`Checada de ${emp.name} registrada.`);
    const savedRec = existingIndex >= 0 ? updatedRecords[existingIndex] : updatedRecords[0];
    syncSaveAttendance(savedRec).then((res) => {
      if (res.ok) {
        showToast(`Checada sincronizada con Google Sheets.`);
      }
    });
  };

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
          <button onClick={() => setIsModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Checada Manual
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
              <h3 className="text-2xl font-bold text-slate-800">5.0 hrs</h3>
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
                          <span title={`Ubicación registrada: ${r.gpsLocation.lat.toFixed(4)}, ${r.gpsLocation.lng.toFixed(4)}`} className="p-1 bg-emerald-50 text-emerald-600 rounded cursor-help">
                            <MapPin className="w-3.5 h-3.5" />
                          </span>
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

      {/* Modal: Registrar Checada Manual */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Registrar Checada en Reloj
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterCheck} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Colaborador
                </label>
                <select 
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  value={newCheck.employeeId}
                  onChange={(e) => setNewCheck({ ...newCheck, employeeId: e.target.value })}
                  required
                >
                  {initialEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id} - {emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Tipo de Marca
                  </label>
                  <select 
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    value={newCheck.type}
                    onChange={(e) => setNewCheck({ ...newCheck, type: e.target.value as any })}
                  >
                    <option value="Entrada">Entrada de Turno</option>
                    <option value="Salida">Salida de Turno</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Hora Marcada
                  </label>
                  <input 
                    type="time" 
                    value={newCheck.time}
                    onChange={(e) => setNewCheck({ ...newCheck, time: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Fecha
                </label>
                <input 
                  type="date" 
                  value={newCheck.date}
                  onChange={(e) => setNewCheck({ ...newCheck, date: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Justificación u Observación
                </label>
                <textarea 
                  rows={2}
                  value={newCheck.notes}
                  onChange={(e) => setNewCheck({ ...newCheck, notes: e.target.value })}
                  placeholder="Ej. Falla en biométrico, autorización verbal de supervisor..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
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
                  Guardar Checada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
