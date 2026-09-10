import { useState, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  Lock, 
  Unlock, 
  CheckCircle2, 
  AlertCircle, 
  DollarSign, 
  TrendingUp, 
  Search, 
  Eye, 
  X,
  Printer,
  Database
} from 'lucide-react';
import { 
  initialEmployees, 
  initialOvertime, 
  initialIncidents,
  type PayrollRow, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSavePayroll } from '../services/api';

export default function Payroll() {
  const [selectedPeriod, setSelectedPeriod] = useState('2026-Q1-SEP');
  const [isLocked, setIsLocked] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [inspectEmployee, setInspectEmployee] = useState<PayrollRow | null>(null);

  // Calculate prenomina rows based on employees and their incidents/overtime
  const payrollData: PayrollRow[] = useMemo(() => {
    return initialEmployees.map(emp => {
      const dailySal = emp.dailySalary;
      const periodDays = 15; // 15 días quincena

      // Check incidents
      const empIncidents = initialIncidents.filter(
        i => i.employeeId === emp.id && i.status === 'Aprobado'
      );
      const unpaidDays = empIncidents
        .filter(i => i.type.includes('sin Goce') || i.type.includes('Injustificada'))
        .reduce((sum, curr) => sum + curr.daysCount, 0);

      // Incapacity IMSS (subsidized by IMSS, not paid in company payroll)
      const imssDays = empIncidents
        .filter(i => i.type.includes('Incapacidad'))
        .reduce((sum, curr) => sum + curr.daysCount, 0);

      const daysWorked = Math.max(0, periodDays - unpaidDays - imssDays);

      // Overtime
      const empOvertime = initialOvertime.filter(
        o => o.employeeId === emp.id && o.status === 'Autorizado'
      );
      const doubleHours = empOvertime
        .filter(o => o.type.includes('Doble'))
        .reduce((sum, curr) => sum + curr.totalHours, 0);

      const tripleHours = empOvertime
        .filter(o => o.type.includes('Triple'))
        .reduce((sum, curr) => sum + curr.totalHours, 0);

      const hourlyRate = dailySal / 8;
      const doubleAmount = Math.round(doubleHours * (hourlyRate * 2) * 100) / 100;
      const tripleAmount = Math.round(tripleHours * (hourlyRate * 3) * 100) / 100;

      // Late minutes deduction example
      const lateMins = emp.id === 'EMP-1002' ? 12 : emp.id === 'EMP-1007' ? 15 : 0;
      const latePenalty = lateMins > 10 ? Math.round((lateMins / 60) * hourlyRate * 100) / 100 : 0;

      // Base salary calculation
      const basePay = daysWorked * dailySal;
      const bonuses = emp.department === 'Producción' ? 450 : 0; // Bono de productividad
      const sundayPremium = emp.id === 'EMP-1004' ? Math.round(dailySal * 0.25 * 100) / 100 : 0;

      const grossTotal = Math.round((basePay + doubleAmount + tripleAmount + sundayPremium + bonuses) * 100) / 100;
      const deductions = Math.round((latePenalty + (unpaidDays * dailySal)) * 100) / 100;
      
      // Net estimated after approximate tax / IMSS deductions (approx 12-14%)
      const netEstimated = Math.round((grossTotal - deductions) * 0.86 * 100) / 100;

      return {
        id: `PAY-${emp.id}`,
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        dailySalary: dailySal,
        daysWorked,
        absences: unpaidDays + imssDays,
        lateMinutes: lateMins,
        doubleOvertimeHours: doubleHours,
        doubleOvertimeAmount: doubleAmount,
        tripleOvertimeHours: tripleHours,
        tripleOvertimeAmount: tripleAmount,
        sundayPremium,
        bonuses,
        deductions,
        grossTotal,
        netEstimated
      };
    });
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredData = useMemo(() => {
    return payrollData.filter(row => {
      const matchSearch = `${row.employeeName} ${row.employeeId} ${row.department}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = selectedDept === 'Todos' || row.department === selectedDept;
      return matchSearch && matchDept;
    });
  }, [payrollData, searchTerm, selectedDept]);

  // Aggregate KPIs
  const totalGross = filteredData.reduce((sum, r) => sum + r.grossTotal, 0);
  const totalNet = filteredData.reduce((sum, r) => sum + r.netEstimated, 0);
  const totalOvertime = filteredData.reduce((sum, r) => sum + r.doubleOvertimeAmount + r.tripleOvertimeAmount, 0);
  const totalDeductions = filteredData.reduce((sum, r) => sum + r.deductions, 0);

  const handleToggleLock = () => {
    setIsLocked(!isLocked);
    showToast(
      !isLocked 
        ? 'Período cerrado exitosamente. Los registros quedan protegidos contra modificaciones.' 
        : 'Período reabierto para ajustes de prenómina.'
    );
  };

  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Empleado',
      'Departamento',
      'Salario Diario',
      'Dias Trabajados',
      'Faltas/Incapacidad',
      'Horas Extra Dobles',
      'Monto Extra Doble',
      'Horas Extra Triples',
      'Monto Extra Triple',
      'Prima Dominical',
      'Bonos',
      'Deducciones',
      'Total Bruto',
      'Neto Estimado'
    ];

    const rows = filteredData.map(r => [
      r.employeeId,
      `"${r.employeeName}"`,
      `"${r.department}"`,
      r.dailySalary,
      r.daysWorked,
      r.absences,
      r.doubleOvertimeHours,
      r.doubleOvertimeAmount,
      r.tripleOvertimeHours,
      r.tripleOvertimeAmount,
      r.sundayPremium,
      r.bonuses,
      r.deductions,
      r.grossTotal,
      r.netEstimated
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `prenomina_itisa_${selectedPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Prenómina exportada correctamente en formato CSV.');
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
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-800">Cierre de Prenómina Quincenal</h2>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
              isLocked 
                ? 'bg-red-50 text-red-700 border-red-200' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isLocked ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
              {isLocked ? 'Período Cerrado' : 'Abierto para Validación'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">Concentrado para dispersión bancaria y exportación contable con trazabilidad LFT.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select 
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-sm"
          >
            <option value="2026-Q1-SEP">1ra Quincena Septiembre 2026 (01 al 15)</option>
            <option value="2026-Q2-AGO">2da Quincena Agosto 2026 (16 al 31)</option>
            <option value="2026-Q1-AGO">1ra Quincena Agosto 2026 (01 al 15)</option>
          </select>

          <button 
            onClick={handleToggleLock}
            className={`btn-outline ${isLocked ? 'hover:bg-emerald-50 text-emerald-700' : 'hover:bg-amber-50 text-amber-700'}`}
          >
            {isLocked ? <Unlock className="w-4 h-4 mr-1.5" /> : <Lock className="w-4 h-4 mr-1.5" />}
            {isLocked ? 'Reabrir Período' : 'Cerrar Período'}
          </button>

          <button 
            onClick={() => {
              showToast('Guardando prenómina en Google Sheets...');
              syncSavePayroll(filteredData, selectedPeriod).then(res => {
                if (res.ok) showToast('Prenómina quincenal guardada en Google Sheets con éxito.');
              });
            }}
            className="btn-outline text-primary border-primary/30 hover:bg-primary/5"
          >
            <Database className="w-4 h-4 mr-1.5" />
            Guardar en Sheets
          </button>

          <button onClick={handleExportCSV} className="btn-primary">
            <Download className="w-4 h-4 mr-1.5" />
            Descargar CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-50 text-primary">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Bruto Período</p>
            <h3 className="text-2xl font-bold text-slate-800">
              ${totalGross.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className="text-xs text-slate-500">{filteredData.length} colaboradores activos</span>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Neto Estimado Dispersión</p>
            <h3 className="text-2xl font-bold text-emerald-700">
              ${totalNet.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className="text-xs text-emerald-600 font-medium">Bancos listos</span>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">T. Extra Acumulado</p>
            <h3 className="text-2xl font-bold text-slate-800">
              ${totalOvertime.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className="text-xs text-amber-600 font-medium">Dobles y Triples LFT</span>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-red-50 text-red-600">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Deducciones Totales</p>
            <h3 className="text-2xl font-bold text-slate-800">
              ${totalDeductions.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className="text-xs text-red-600 font-medium">Faltas y retardos</span>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por colaborador, ID o depto..."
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

      {/* Prenomina Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase tracking-wider border-b border-slate-200/80">
                <th className="px-4 py-3.5 font-semibold">Colaborador</th>
                <th className="px-4 py-3.5 font-semibold text-right">Salario D.</th>
                <th className="px-3 py-3.5 font-semibold text-center">Días Trab.</th>
                <th className="px-3 py-3.5 font-semibold text-center">Ausencias</th>
                <th className="px-3 py-3.5 font-semibold text-center">H. Dobles</th>
                <th className="px-3 py-3.5 font-semibold text-center">H. Triples</th>
                <th className="px-4 py-3.5 font-semibold text-right">T. Extra ($)</th>
                <th className="px-3 py-3.5 font-semibold text-right">Bonos</th>
                <th className="px-4 py-3.5 font-semibold text-right">Deducciones</th>
                <th className="px-4 py-3.5 font-semibold text-right">Total Bruto</th>
                <th className="px-4 py-3.5 font-semibold text-right">Neto Estimado</th>
                <th className="px-3 py-3.5 font-semibold text-center">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredData.map(row => (
                <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-800">{row.employeeName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{row.employeeId} • {row.department}</div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-700">
                    ${row.dailySalary.toFixed(2)}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    <span className="font-bold text-slate-800">{row.daysWorked}</span> / 15
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    {row.absences > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-semibold border border-red-100">
                        {row.absences} d
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    {row.doubleOvertimeHours > 0 ? (
                      <span className="font-semibold text-blue-700">{row.doubleOvertimeHours}h</span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    {row.tripleOvertimeHours > 0 ? (
                      <span className="font-semibold text-purple-700">{row.tripleOvertimeHours}h</span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-700">
                    ${(row.doubleOvertimeAmount + row.tripleOvertimeAmount).toFixed(2)}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono text-slate-700">
                    ${row.bonuses.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-red-600 font-medium">
                    -${row.deductions.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-800">
                    ${row.grossTotal.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-700">
                    ${row.netEstimated.toFixed(2)}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    <button
                      onClick={() => setInspectEmployee(row)}
                      className="p-1 rounded text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors"
                      title="Ver Desglose de Cálculo"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Trazabilidad y Recibo Desglosado */}
      {inspectEmployee && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-slate-800">
                  Desglose y Trazabilidad de Prenómina
                </h3>
              </div>
              <button 
                onClick={() => setInspectEmployee(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="font-bold text-slate-800 text-base">{inspectEmployee.employeeName}</p>
                  <p className="text-xs text-slate-500 font-mono">{inspectEmployee.employeeId} • {inspectEmployee.department}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 uppercase font-semibold">Salario Diario</p>
                  <p className="font-mono font-bold text-slate-800">${inspectEmployee.dailySalary.toFixed(2)}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">Percepciones Quincenales</h4>
                <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-600">Sueldo Base ({inspectEmployee.daysWorked} días laborados):</span>
                    <span className="font-mono font-medium text-slate-800">
                      ${(inspectEmployee.daysWorked * inspectEmployee.dailySalary).toFixed(2)}
                    </span>
                  </div>
                  {inspectEmployee.doubleOvertimeHours > 0 && (
                    <div className="p-2.5 flex justify-between bg-blue-50/50">
                      <span className="text-blue-900">Horas Extras Dobles ({inspectEmployee.doubleOvertimeHours}h al 200%):</span>
                      <span className="font-mono font-medium text-blue-900">+${inspectEmployee.doubleOvertimeAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {inspectEmployee.tripleOvertimeHours > 0 && (
                    <div className="p-2.5 flex justify-between bg-purple-50/50">
                      <span className="text-purple-900">Horas Extras Triples ({inspectEmployee.tripleOvertimeHours}h al 300%):</span>
                      <span className="font-mono font-medium text-purple-900">+${inspectEmployee.tripleOvertimeAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {inspectEmployee.bonuses > 0 && (
                    <div className="p-2.5 flex justify-between">
                      <span className="text-slate-600">Bono de Productividad / Asistencia:</span>
                      <span className="font-mono font-medium text-emerald-700">+${inspectEmployee.bonuses.toFixed(2)}</span>
                    </div>
                  )}
                  {inspectEmployee.sundayPremium > 0 && (
                    <div className="p-2.5 flex justify-between">
                      <span className="text-slate-600">Prima Dominical (25% LFT):</span>
                      <span className="font-mono font-medium text-slate-800">+${inspectEmployee.sundayPremium.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="p-2.5 flex justify-between font-bold bg-slate-50">
                    <span className="text-slate-800">Total Percepciones Brutas:</span>
                    <span className="font-mono text-slate-900">${inspectEmployee.grossTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">Deducciones y Retenciones</h4>
                <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-600">Deducciones por faltas / retardos:</span>
                    <span className="font-mono text-red-600 font-medium">-${inspectEmployee.deductions.toFixed(2)}</span>
                  </div>
                  <div className="p-2.5 flex justify-between">
                    <span className="text-slate-600">Retención estimada ISR e IMSS (14%):</span>
                    <span className="font-mono text-slate-600">
                      -${((inspectEmployee.grossTotal - inspectEmployee.deductions) * 0.14).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex justify-between items-center">
                <div>
                  <p className="text-xs font-bold text-emerald-800 uppercase">Neto Estimado a Pagar</p>
                  <p className="text-xs text-emerald-600">Dispersión bancaria autorizada</p>
                </div>
                <p className="text-xl font-mono font-bold text-emerald-800">
                  ${inspectEmployee.netEstimated.toFixed(2)}
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setInspectEmployee(null)}
                  className="btn-primary w-full"
                >
                  Cerrar Desglose
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
