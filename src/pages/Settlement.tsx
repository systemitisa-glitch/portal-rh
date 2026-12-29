import { useState, useMemo } from 'react';
import { 
  Calculator, 
  FileSpreadsheet, 
  CheckSquare, 
  DollarSign, 
  AlertTriangle, 
  Printer, 
  ShieldAlert, 
  UserMinus,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { initialEmployees, initialCompanyConfig, getStoredData } from '../data/mockData';

export default function Settlement() {
  const employees = getStoredData('employees', initialEmployees) || [];
  const config = getStoredData('config', initialCompanyConfig) || initialCompanyConfig;

  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '');
  const [terminationType, setTerminationType] = useState<'Renuncia' | 'Despido'>('Renuncia');
  const [exitDate, setExitDate] = useState('2026-09-15');
  const [unpaidDays, setUnpaidDays] = useState(15);
  const [checklist, setChecklist] = useState({
    badgeAndKeys: true,
    toolsReturned: true,
    itAccountsRevoked: false,
    imssBajaSubmitted: false,
    exitInterviewDone: true
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedEmp = useMemo(() => {
    return employees.find((e: any) => e.id === selectedEmpId) || employees[0];
  }, [selectedEmpId, employees]);

  // Calculations according to LFT
  const calculation = useMemo(() => {
    if (!selectedEmp) return null;
    const dailySal = selectedEmp.dailySalary;
    const hire = new Date(selectedEmp.hireDate);
    const exit = new Date(exitDate);

    // Seniority in days and years
    const diffTime = Math.max(0, exit.getTime() - hire.getTime());
    const totalDaysWorked = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const yearsWorked = totalDaysWorked / 365.25;

    // Days worked in current year (from Jan 1 to exit date)
    const startOfYear = new Date(exit.getFullYear(), 0, 1);
    const daysInCurrentYear = Math.max(0, Math.floor((exit.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)));

    // 1. Días trabajados pendientes de pago
    const unpaidSalary = unpaidDays * dailySal;

    // 2. Aguinaldo proporcional (15 días al año por LFT)
    const aguinaldoDays = (15 / 365) * daysInCurrentYear;
    const aguinaldoAmount = aguinaldoDays * dailySal;

    // 3. Vacaciones proporcionales
    // Estimar días de vacaciones según años
    let vacationDaysLegal = 12;
    if (yearsWorked >= 5) vacationDaysLegal = 20;
    else if (yearsWorked >= 4) vacationDaysLegal = 18;
    else if (yearsWorked >= 3) vacationDaysLegal = 16;
    else if (yearsWorked >= 2) vacationDaysLegal = 14;

    const vacationProportionalDays = (vacationDaysLegal / 365) * daysInCurrentYear;
    const vacationAmount = vacationProportionalDays * dailySal;

    // 4. Prima Vacacional (25% LFT)
    const vacationPremium = vacationAmount * 0.25;

    // 5. Prima de Antigüedad (12 días por año, topado a 2 salarios mínimos)
    // Para renuncia aplica si tiene >= 15 años. Para despido aplica siempre.
    const doubleMinWage = (config.generalMinWage || 248.93) * 2;
    const wageForSeniority = Math.min(dailySal, doubleMinWage);
    const qualifiesSeniority = terminationType === 'Despido' || yearsWorked >= 15;
    const seniorityPremium = qualifiesSeniority ? (12 * yearsWorked * wageForSeniority) : 0;

    // 6. Indemnización Constitucional (3 meses de salario integrado) - Solo despido injustificado
    // Factor de integración aproximado (1.0493 base)
    const integratedDailyWage = dailySal * 1.0493;
    const constitutionalIndemnity = terminationType === 'Despido' ? (90 * integratedDailyWage) : 0;

    // 7. Veinte días por año - Solo despido injustificado
    const twentyDaysPerYear = terminationType === 'Despido' ? (20 * yearsWorked * integratedDailyWage) : 0;

    // Total Finiquito / Liquidación
    const subtotalFiniquito = unpaidSalary + aguinaldoAmount + vacationAmount + vacationPremium;
    const subtotalIndemnizaciones = constitutionalIndemnity + twentyDaysPerYear + seniorityPremium;
    const grandTotal = subtotalFiniquito + subtotalIndemnizaciones;

    return {
      yearsWorked: yearsWorked.toFixed(2),
      daysInCurrentYear,
      unpaidSalary,
      aguinaldoAmount,
      vacationAmount,
      vacationPremium,
      seniorityPremium,
      constitutionalIndemnity,
      twentyDaysPerYear,
      subtotalFiniquito,
      subtotalIndemnizaciones,
      grandTotal
    };
  }, [selectedEmp, exitDate, unpaidDays, terminationType]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handlePrint = () => {
    window.print();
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
            <h2 className="text-2xl font-bold text-slate-800">Simulador Legal de Finiquitos y Liquidaciones</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
              Art. 48 - 50 & 76 - 87 LFT
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">Cálculo desglosado de prestaciones devengadas y checklist de desvinculación laboral.</p>
        </div>

        <button onClick={handlePrint} className="btn-outline">
          <Printer className="w-4 h-4 mr-2" />
          Imprimir Carátula
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form & Inputs */}
        <div className="glass-card p-6 space-y-5 lg:col-span-1">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <UserMinus className="w-5 h-5 text-primary" />
            Parámetros de la Baja
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
              Colaborador
            </label>
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
            >
              {employees.map((emp: any) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.department})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
              Tipo de Separación Laboral
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTerminationType('Renuncia')}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${
                  terminationType === 'Renuncia'
                    ? 'bg-blue-50 border-primary text-primary shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Renuncia Voluntaria (Finiquito)
              </button>
              <button
                type="button"
                onClick={() => setTerminationType('Despido')}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${
                  terminationType === 'Despido'
                    ? 'bg-purple-50 border-purple-500 text-purple-700 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Despido Injustificado (Liquidación)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Fecha de Salida
              </label>
              <input
                type="date"
                value={exitDate}
                onChange={(e) => setExitDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Días Pend. Pago
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={unpaidDays}
                onChange={(e) => setUnpaidDays(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
              />
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl space-y-2 border border-slate-200/60 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Fecha de Ingreso:</span>
              <span className="font-semibold text-slate-800">{selectedEmp.hireDate}</span>
            </div>
            <div className="flex justify-between">
              <span>Antigüedad Calculada:</span>
              <span className="font-semibold text-slate-800">{calculation?.yearsWorked} años</span>
            </div>
            <div className="flex justify-between">
              <span>Salario Diario Base:</span>
              <span className="font-semibold text-slate-800 font-mono">${selectedEmp.dailySalary.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>NSS / CURP:</span>
              <span className="font-mono text-slate-700">{selectedEmp.nss}</span>
            </div>
          </div>

          {/* Checklist */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-emerald-600" />
              Checklist de Desvinculación
            </h4>
            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.badgeAndKeys}
                  onChange={(e) => setChecklist({ ...checklist, badgeAndKeys: e.target.checked })}
                  className="rounded text-primary focus:ring-0"
                />
                <span>Entrega de gafete, llaves y credenciales</span>
              </label>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.toolsReturned}
                  onChange={(e) => setChecklist({ ...checklist, toolsReturned: e.target.checked })}
                  className="rounded text-primary focus:ring-0"
                />
                <span>Devolución de equipo, EPP y laptop</span>
              </label>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.itAccountsRevoked}
                  onChange={(e) => setChecklist({ ...checklist, itAccountsRevoked: e.target.checked })}
                  className="rounded text-primary focus:ring-0"
                />
                <span>Baja de correos, VPN y sistemas IT</span>
              </label>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.imssBajaSubmitted}
                  onChange={(e) => setChecklist({ ...checklist, imssBajaSubmitted: e.target.checked })}
                  className="rounded text-primary focus:ring-0"
                />
                <span>Trámite de Baja IMSS (IDSE / AFIL-04)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Calculations & Results */}
        <div className="glass-card p-6 lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-200/60">
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                {terminationType === 'Renuncia' ? 'Finiquito Legal por Renuncia Voluntaria' : 'Liquidación Constitucional por Despido'}
              </h3>
              <p className="text-xs text-slate-500">Expediente de {selectedEmp.name} ({selectedEmp.id})</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 font-semibold uppercase">Total a Liquidar</span>
              <p className="text-3xl font-bold font-mono text-emerald-700">
                ${calculation?.grandTotal.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Detailed breakdown */}
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                1. Prestaciones Devengadas (Finiquito Ordinario)
              </h4>
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden text-sm">
                <div className="p-3 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-slate-800">Días laborados no pagados ({unpaidDays} días):</span>
                    <span className="text-xs text-slate-400 block">{unpaidDays} × ${selectedEmp.dailySalary.toFixed(2)}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-800">${calculation?.unpaidSalary.toFixed(2)}</span>
                </div>

                <div className="p-3 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-slate-800">Aguinaldo proporcional ({calculation?.daysInCurrentYear} días transcurridos):</span>
                    <span className="text-xs text-slate-400 block">15 días anuales prorrateados</span>
                  </div>
                  <span className="font-mono font-bold text-slate-800">${calculation?.aguinaldoAmount.toFixed(2)}</span>
                </div>

                <div className="p-3 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-slate-800">Vacaciones proporcionales no disfrutadas:</span>
                    <span className="text-xs text-slate-400 block">Conforme a la tabla de Vacaciones Dignas</span>
                  </div>
                  <span className="font-mono font-bold text-slate-800">${calculation?.vacationAmount.toFixed(2)}</span>
                </div>

                <div className="p-3 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-slate-800">Prima Vacacional de Ley (25%):</span>
                    <span className="text-xs text-slate-400 block">25% sobre el monto de vacaciones</span>
                  </div>
                  <span className="font-mono font-bold text-slate-800">${calculation?.vacationPremium.toFixed(2)}</span>
                </div>

                <div className="p-3 flex justify-between items-center bg-slate-50/80 font-bold">
                  <span className="text-slate-800">Subtotal Prestaciones Devengadas:</span>
                  <span className="font-mono text-primary text-base">${calculation?.subtotalFiniquito.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Indemnifications if dismissal or seniority >= 15 */}
            <div>
              <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                2. Indemnizaciones Laborales {terminationType === 'Renuncia' ? '(Solo si aplica antigüedad > 15 años)' : '(Art. 48, 50, 162 LFT)'}
              </h4>
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden text-sm">
                {terminationType === 'Despido' && (
                  <>
                    <div className="p-3 flex justify-between items-center bg-purple-50/40">
                      <div>
                        <span className="font-semibold text-purple-900">Indemnización Constitucional (90 días de SDI):</span>
                        <span className="text-xs text-purple-700 block">3 meses de salario diario integrado</span>
                      </div>
                      <span className="font-mono font-bold text-purple-900">${calculation?.constitutionalIndemnity.toFixed(2)}</span>
                    </div>

                    <div className="p-3 flex justify-between items-center bg-purple-50/40">
                      <div>
                        <span className="font-semibold text-purple-900">20 Días por cada año de servicio:</span>
                        <span className="text-xs text-purple-700 block">{calculation?.yearsWorked} años laborados</span>
                      </div>
                      <span className="font-mono font-bold text-purple-900">${calculation?.twentyDaysPerYear.toFixed(2)}</span>
                    </div>
                  </>
                )}

                <div className="p-3 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-slate-800">Prima de Antigüedad (12 días por año):</span>
                    <span className="text-xs text-slate-400 block">
                      {terminationType === 'Renuncia' && Number(calculation?.yearsWorked) < 15 
                        ? 'No aplica para renuncia menor a 15 años' 
                        : 'Topada a 2 salarios mínimos generales'}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-slate-800">${calculation?.seniorityPremium.toFixed(2)}</span>
                </div>

                <div className="p-3 flex justify-between items-center bg-slate-50/80 font-bold">
                  <span className="text-slate-800">Subtotal Indemnizaciones:</span>
                  <span className="font-mono text-purple-700 text-base">${calculation?.subtotalIndemnizaciones.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <p className="text-sm font-bold text-emerald-900">Carta Finiquito Lista para Firma y Ratificación</p>
              <p className="text-xs text-emerald-700">Conforme a lineamientos ante el Centro Federal de Conciliación y Registro Laboral.</p>
            </div>
            <button
              onClick={() => showToast('Finiquito registrado en bitácora de auditoría.')}
              className="btn-primary whitespace-nowrap"
            >
              Registrar Movimiento de Baja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
