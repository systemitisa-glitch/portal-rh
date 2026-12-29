import { useState, useMemo, useEffect } from 'react';
import { 
  Palmtree, 
  Calendar, 
  DollarSign, 
  Award, 
  Search, 
  Plus, 
  CheckCircle2, 
  ShieldCheck, 
  Info,
  X
} from 'lucide-react';
import { 
  initialEmployees, 
  initialIncidents, 
  type IncidentRecord,
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveIncident } from '../services/api';

// Mexican LFT Vacaciones Dignas table
function getVacationDaysBySeniority(years: number): number {
  if (years < 1) return 0;
  if (years === 1) return 12;
  if (years === 2) return 14;
  if (years === 3) return 16;
  if (years === 4) return 18;
  if (years === 5) return 20;
  if (years <= 10) return 22;
  if (years <= 15) return 24;
  if (years <= 20) return 26;
  if (years <= 25) return 28;
  return 30;
}

function calculateSeniorityYears(hireDate: string): number {
  const hire = new Date(hireDate);
  const now = new Date('2026-09-09');
  let years = now.getFullYear() - hire.getFullYear();
  const m = now.getMonth() - hire.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < hire.getDate())) {
    years--;
  }
  return Math.max(0, years);
}

export default function Vacations() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() =>
    getStoredData('incidents', initialIncidents)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'portal_rh_incidents' || e.key === 'portal_rh_notifications') {
        setIncidents(getStoredData('incidents', initialIncidents));
      }
    };
    window.addEventListener('storage', handleStorage);
    const int = setInterval(() => setIncidents(getStoredData('incidents', initialIncidents)), 5000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(int);
    };
  }, []);

  const storedEmployees = useMemo(() => getStoredData('employees', initialEmployees), []);

  const [requestForm, setRequestForm] = useState({
    employeeId: storedEmployees[0]?.id || '',
    startDate: '2026-09-21',
    endDate: '2026-09-25',
    reason: 'Vacaciones de descanso anual'
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const vacationSummary = useMemo(() => {
    return storedEmployees.map((emp: any) => {
      const years = calculateSeniorityYears(emp.hireDate);
      const totalLegalDays = getVacationDaysBySeniority(years);

      // Days enjoyed (approved incidents of type Vacaciones LFT)
      const enjoyedDays = incidents
        .filter(i => i.employeeId === emp.id && i.type === 'Vacaciones LFT' && i.status === 'Aprobado')
        .reduce((sum, curr) => sum + curr.daysCount, 0);

      const pendingDays = incidents
        .filter(i => i.employeeId === emp.id && i.type === 'Vacaciones LFT' && i.status === 'Pendiente')
        .reduce((sum, curr) => sum + curr.daysCount, 0);

      const availableDays = Math.max(0, totalLegalDays - enjoyedDays);
      const vacationPremium = Math.round(availableDays * emp.dailySalary * 0.25 * 100) / 100;

      return {
        employee: emp,
        yearsOfService: years,
        totalLegalDays,
        enjoyedDays,
        pendingDays,
        availableDays,
        vacationPremium
      };
    });
  }, [incidents]);

  const filteredSummary = useMemo(() => {
    return vacationSummary.filter(item => {
      const matchSearch = `${item.employee.name} ${item.employee.id} ${item.employee.department}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = selectedDept === 'Todos' || item.employee.department === selectedDept;
      return matchSearch && matchDept;
    });
  }, [vacationSummary, searchTerm, selectedDept]);

  const totalAvailableAcrossCompany = vacationSummary.reduce((acc, curr) => acc + curr.availableDays, 0);
  const totalEnjoyed = vacationSummary.reduce((acc, curr) => acc + curr.enjoyedDays, 0);

  const handleCreateVacation = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = storedEmployees.find((e: any) => e.id === requestForm.employeeId);
    if (!emp) return;

    const d1 = new Date(requestForm.startDate);
    const d2 = new Date(requestForm.endDate);
    const days = Math.max(1, Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1);

    const newInc: IncidentRecord = {
      id: `INC-VAC-${Date.now().toString().slice(-4)}`,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      type: 'Vacaciones LFT',
      startDate: requestForm.startDate,
      endDate: requestForm.endDate,
      daysCount: days,
      status: 'Aprobado',
      reason: requestForm.reason,
      approver: 'RH ITISA (Autorizado inmediato)',
      requestedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
    };

    const updated = [newInc, ...incidents];
    setIncidents(updated);
    saveStoredData('incidents', updated);
    setIsModalOpen(false);
    showToast(`Registrando ${days} días de vacaciones para ${emp.name}...`);
    syncSaveIncident(newInc).then((res) => {
      if (res.ok) showToast('Vacaciones guardadas en Google Sheets con éxito.');
    });
  };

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
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-800">Saldos de Vacaciones LFT</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              Reforma Art. 76 LFT
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">Control de derechos vacacionales, primas de ley (25%) y períodos de disfrute.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Registrar Vacaciones
        </button>
      </div>

      {/* Legal Banner */}
      <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200/70 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-900 leading-relaxed">
          <strong>Ley de Vacaciones Dignas:</strong> Los trabajadores que tengan más de un año de servicios disfrutarán de un período anual de vacaciones pagadas que en ningún caso podrá ser inferior a <strong>12 días laborables</strong>, aumentando en 2 días por cada año subsecuente hasta llegar a 20, y posteriormente 2 días por cada cinco años.
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
            <Palmtree className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Días Disponibles Planta</p>
            <h3 className="text-2xl font-bold text-slate-800">{totalAvailableAcrossCompany} días</h3>
            <span className="text-xs text-blue-600 font-medium">Saldo a favor colaboradores</span>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Días Gozados Este Año</p>
            <h3 className="text-2xl font-bold text-emerald-700">{totalEnjoyed} días</h3>
            <span className="text-xs text-slate-500">Autorizados y tomados</span>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Prima Vacacional Base</p>
            <h3 className="text-2xl font-bold text-slate-800">25% LFT</h3>
            <span className="text-xs text-amber-700 font-medium">Mínimo legal aplicable</span>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-purple-50 text-purple-600">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Promedio Antigüedad</p>
            <h3 className="text-2xl font-bold text-slate-800">3.8 años</h3>
            <span className="text-xs text-purple-600 font-medium">Plantilla ITISA</span>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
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

        <div className="flex items-center gap-2 w-full md:w-auto">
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
        </div>
      </div>

      {/* Vacations Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200/80">
                <th className="px-6 py-3.5 font-semibold">Colaborador</th>
                <th className="px-6 py-3.5 font-semibold">Fecha Ingreso</th>
                <th className="px-6 py-3.5 font-semibold text-center">Antigüedad</th>
                <th className="px-6 py-3.5 font-semibold text-center">Derecho Ley</th>
                <th className="px-6 py-3.5 font-semibold text-center">Gozados</th>
                <th className="px-6 py-3.5 font-semibold text-center">Disponibles</th>
                <th className="px-6 py-3.5 font-semibold text-right">Prima Vacacional (25%)</th>
                <th className="px-6 py-3.5 font-semibold">Progreso Disfrute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredSummary.map((item) => {
                const percentEnjoyed = item.totalLegalDays > 0 
                  ? Math.min(100, Math.round((item.enjoyedDays / item.totalLegalDays) * 100)) 
                  : 0;

                return (
                  <tr key={item.employee.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800 text-sm">{item.employee.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{item.employee.id} • {item.employee.department}</div>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-600">
                      {item.employee.hireDate}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-block font-semibold text-xs px-2 py-1 rounded bg-slate-100 text-slate-700">
                        {item.yearsOfService} años
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-bold text-slate-800">{item.totalLegalDays}</span>
                      <span className="text-xs text-slate-400 ml-1">días</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-semibold text-amber-700">{item.enjoyedDays}</span>
                      <span className="text-xs text-slate-400 ml-1">días</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-bold text-emerald-700 text-base">{item.availableDays}</span>
                      <span className="text-xs text-emerald-600 font-medium ml-1">días</span>
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold text-slate-800">
                      ${item.vacationPremium.toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-36 space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                          <span>{percentEnjoyed}% usado</span>
                          <span>{item.availableDays} d libres</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              percentEnjoyed > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${percentEnjoyed}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Registrar Vacaciones */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Palmtree className="w-5 h-5 text-emerald-600" />
                Registrar Período Vacacional
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVacation} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Colaborador
                </label>
                <select 
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  value={requestForm.employeeId}
                  onChange={(e) => setRequestForm({ ...requestForm, employeeId: e.target.value })}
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
                    Fecha Inicio
                  </label>
                  <input 
                    type="date" 
                    value={requestForm.startDate}
                    onChange={(e) => setRequestForm({ ...requestForm, startDate: e.target.value })}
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
                    value={requestForm.endDate}
                    onChange={(e) => setRequestForm({ ...requestForm, endDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Observaciones / Motivo
                </label>
                <textarea 
                  rows={2}
                  value={requestForm.reason}
                  onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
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
                  Autorizar Días
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
