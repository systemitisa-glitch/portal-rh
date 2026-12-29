import { useState, useMemo } from 'react';
import { 
  Clock, 
  Plus, 
  CheckCircle2, 
  X, 
  Search, 
  Filter, 
  AlertCircle, 
  DollarSign, 
  Check, 
  ShieldCheck 
} from 'lucide-react';
import { 
  type OvertimeRecord, 
  initialOvertime, 
  initialEmployees, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveOvertime, syncUpdateOvertimeStatus } from '../services/api';

export default function Overtime() {
  const [records, setRecords] = useState<OvertimeRecord[]>(() => 
    getStoredData('overtime', initialOvertime)
  );
  
  // Usar empleados reales de la base de datos local
  const storedEmployees = useMemo(() => getStoredData('employees', initialEmployees), []);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New overtime request modal state
  const [newRequest, setNewRequest] = useState({
    employeeId: storedEmployees[0]?.id || '',
    date: '2026-09-10',
    startTime: '15:00',
    endTime: '18:00',
    hours: 3,
    type: 'Doble (LFT)' as OvertimeRecord['type'],
    motive: ''
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleStatusChange = (id: string, newStatus: OvertimeRecord['status']) => {
    const approver = newStatus === 'Autorizado' ? 'Ing. Fernando Varela (Gerente Planta)' : undefined;
    const updated = records.map(r => {
      if (r.id === id) {
        return {
          ...r,
          status: newStatus,
          authorizedBy: approver
        };
      }
      return r;
    });

    setRecords(updated);
    saveStoredData('overtime', updated);
    showToast(`Horas extras ${newStatus.toLowerCase()}. Sincronizando con Sheets...`);
    syncUpdateOvertimeStatus(id, newStatus, approver).then((res) => {
      if (res.ok) showToast('Estatus de tiempo extra actualizado en Google Sheets.');
    });
  };

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = storedEmployees.find((e: any) => e.id === newRequest.employeeId);
    if (!emp) return;

    const newRec: OvertimeRecord = {
      id: `HEX-2026-${Date.now().toString().slice(-4)}`,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      date: newRequest.date,
      startTime: newRequest.startTime,
      endTime: newRequest.endTime,
      totalHours: Number(newRequest.hours),
      type: newRequest.type,
      motive: newRequest.motive,
      status: 'Pendiente'
    };

    const updated = [newRec, ...records];
    setRecords(updated);
    saveStoredData('overtime', updated);
    setIsModalOpen(false);
    setNewRequest({
      employeeId: storedEmployees[0]?.id || '',
      date: '2026-09-10',
      startTime: '15:00',
      endTime: '18:00',
      hours: 3,
      type: 'Doble (LFT)',
      motive: ''
    });
    showToast(`Guardando tiempo extra en Google Sheets...`);
    syncSaveOvertime(newRec).then((res) => {
      if (res.ok) showToast('Tiempo extra guardado en Google Sheets con éxito.');
    });
  };

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchSearch = `${r.employeeName} ${r.employeeId} ${r.department} ${r.motive}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = selectedStatus === 'Todos' || r.status === selectedStatus;
      return matchSearch && matchStatus;
    });
  }, [records, searchTerm, selectedStatus]);

  // Aggregate metrics
  const totalHours = records.reduce((sum, r) => sum + (r.status === 'Autorizado' ? r.totalHours : 0), 0);
  const doubleHours = records.filter(r => r.type.includes('Doble') && r.status === 'Autorizado').reduce((sum, r) => sum + r.totalHours, 0);
  const tripleHours = records.filter(r => r.type.includes('Triple') && r.status === 'Autorizado').reduce((sum, r) => sum + r.totalHours, 0);
  const pendingCount = records.filter(r => r.status === 'Pendiente').length;

  // Calculo de horas por colaborador (para la barra de progreso de LFT)
  // LFT: 9 horas dobles máximo a la semana.
  const hoursByEmployee = useMemo(() => {
    const totals: Record<string, { double: number, triple: number }> = {};
    records.forEach(r => {
      if (r.status === 'Rechazado') return; // Solo contamos autorizadas y pendientes para el riesgo
      if (!totals[r.employeeId]) totals[r.employeeId] = { double: 0, triple: 0 };
      
      if (r.type.includes('Doble')) totals[r.employeeId].double += r.totalHours;
      if (r.type.includes('Triple')) totals[r.employeeId].triple += r.totalHours;
    });
    return totals;
  }, [records]);

  // Agrupación Kanban
  const kanbanColumns = [
    { id: 'Pendiente', title: 'Por Autorizar', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
    { id: 'Autorizado', title: 'Autorizadas (Prenómina)', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' },
    { id: 'Rechazado', title: 'Rechazadas', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
  ];

  return (
    <div className="space-y-6">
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
          <h2 className="text-2xl font-bold text-slate-800">Control de Tiempo Extraordinario</h2>
          <p className="text-sm text-slate-500 mt-1">Autorización y clasificación legal de horas dobles y triples (Art. 66 - 68 LFT).</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Solicitar Horas Extras
        </button>
      </div>

      {/* Legal Banner Alert */}
      <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200/60 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 leading-relaxed">
          <span className="font-bold">Marco Legal LFT:</span> Las primeras 9 horas extraordinarias de la semana se liquidan al <strong>200% (Dobles)</strong> con un tope de 3 hrs diarias máximo 3 veces por semana. Cualquier excedente de 9 horas semanales se remunera al <strong>300% (Triples)</strong> conforme al Artículo 68 de la Ley Federal del Trabajo.
        </div>
      </div>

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
              <span className="text-xs text-amber-600 font-medium">Revisión jefatura</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Horas Dobles</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{doubleHours}h</h3>
              <span className="text-xs text-blue-600 font-medium">Pago al 200%</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-purple-50 text-purple-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Horas Triples</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{tripleHours}h</h3>
              <span className="text-xs text-purple-600 font-medium">Pago al 300%</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Aprobadas</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-slate-800">{totalHours}h</h3>
              <span className="text-xs text-emerald-600 font-medium">En prenómina</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por colaborador o motivo..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="Todos">Todos los Estados</option>
            <option value="Pendiente">Pendiente de Aprobación</option>
            <option value="Autorizado">Autorizado</option>
            <option value="Rechazado">Rechazado</option>
          </select>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {kanbanColumns.map(col => {
          const colRecords = filteredRecords.filter(r => r.status === col.id);
          
          return (
            <div key={col.id} className={`rounded-2xl border ${col.border} bg-white shadow-sm overflow-hidden flex flex-col`}>
              <div className={`${col.bg} px-4 py-3 border-b ${col.border} flex items-center justify-between`}>
                <h3 className={`font-bold ${col.color}`}>{col.title}</h3>
                <span className="bg-white text-xs font-bold px-2 py-0.5 rounded-full shadow-sm text-slate-600">
                  {colRecords.length}
                </span>
              </div>
              
              <div className="p-4 space-y-4 bg-slate-50/50 flex-1 min-h-[300px]">
                {colRecords.length === 0 && (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    No hay registros en esta columna.
                  </div>
                )}
                
                {colRecords.map(r => {
                  const empTotals = hoursByEmployee[r.employeeId] || { double: 0, triple: 0 };
                  // 9 hours is the limit for double.
                  const isExceeding = empTotals.double >= 9;
                  const progressPct = Math.min((empTotals.double / 9) * 100, 100);

                  return (
                    <div key={r.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{r.employeeName}</p>
                          <p className="text-[11px] text-slate-500">{r.department}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${
                          r.type.includes('Doble') ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-purple-50 text-purple-700 border border-purple-100'
                        }`}>
                          {r.totalHours}h {r.type.includes('Doble') ? 'Dobles' : 'Triples'}
                        </span>
                      </div>
                      
                      <div className="text-xs text-slate-600 mb-3 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5" />
                        {r.date} | {r.startTime} a {r.endTime}
                      </div>

                      <div className="text-xs text-slate-600 mb-3 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                        "{r.motive}"
                      </div>
                      
                      {/* LFT Progress Bar */}
                      <div className="mb-4">
                        <div className="flex justify-between items-end mb-1">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Límite LFT (9h Dobles)</span>
                          <span className={`text-[10px] font-bold ${isExceeding ? 'text-red-500' : 'text-slate-700'}`}>
                            {empTotals.double}h / 9h
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                          <div 
                            className={`h-full transition-all duration-500 ${isExceeding ? 'bg-red-500' : progressPct > 70 ? 'bg-amber-500' : 'bg-blue-500'}`} 
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        {empTotals.triple > 0 && (
                          <div className="mt-1 text-[10px] font-medium text-purple-600 flex justify-end">
                            + {empTotals.triple}h Triples acumuladas
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                        {r.status === 'Pendiente' ? (
                          <div className="flex gap-2 w-full">
                            <button 
                              onClick={() => handleStatusChange(r.id, 'Rechazado')}
                              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                              Rechazar
                            </button>
                            <button 
                              onClick={() => handleStatusChange(r.id, 'Autorizado')}
                              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors">
                              Aprobar
                            </button>
                          </div>
                        ) : (
                          <div className="w-full text-center text-xs text-slate-400 italic">
                            {r.authorizedBy ? `Aprobado por ${r.authorizedBy.split('(')[0]}` : 'Finalizado'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Solicitar Horas Extras */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Solicitud de Tiempo Extraordinario
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Colaborador
                </label>
                <select 
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  value={newRequest.employeeId}
                  onChange={(e) => setNewRequest({ ...newRequest, employeeId: e.target.value })}
                  required
                >
                  {storedEmployees.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id} - {emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Fecha de Ejecución
                  </label>
                  <input 
                    type="date" 
                    value={newRequest.date}
                    onChange={(e) => setNewRequest({ ...newRequest, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Total Horas
                  </label>
                  <input 
                    type="number" 
                    step="0.5"
                    min="1"
                    max="6"
                    value={newRequest.hours}
                    onChange={(e) => {
                      const h = parseFloat(e.target.value) || 1;
                      setNewRequest({ 
                        ...newRequest, 
                        hours: h,
                        type: h > 3 ? 'Triple (LFT)' : 'Doble (LFT)'
                      });
                    }}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Hora Inicio
                  </label>
                  <input 
                    type="time" 
                    value={newRequest.startTime}
                    onChange={(e) => setNewRequest({ ...newRequest, startTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Hora Fin
                  </label>
                  <input 
                    type="time" 
                    value={newRequest.endTime}
                    onChange={(e) => setNewRequest({ ...newRequest, endTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Clasificación LFT
                </label>
                <select 
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  value={newRequest.type}
                  onChange={(e) => setNewRequest({ ...newRequest, type: e.target.value as any })}
                >
                  <option value="Doble (LFT)">Doble al 200% (Hasta 9h semanales)</option>
                  <option value="Triple (LFT)">Triple al 300% (Excedente de 9h semanales / Descanso)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Justificación Operativa Obligatoria
                </label>
                <textarea 
                  rows={2}
                  value={newRequest.motive}
                  onChange={(e) => setNewRequest({ ...newRequest, motive: e.target.value })}
                  placeholder="Ej. Descarga de materiales críticos, reparación de maquinaria fuera de turno..."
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
                  Registrar Solicitud
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
