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
  Database,
  Upload,
  Loader2,
  PieChart as PieChartIcon,
  Clock
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  initialEmployees, 
  initialOvertime, 
  initialIncidents,
  type PayrollRow, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSavePayroll } from '../services/api';

const SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL as string;
const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6'];

export default function Payroll() {
  const [selectedPeriod, setSelectedPeriod] = useState('2026-W38');
  const [isLocked, setIsLocked] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [inspectEmployee, setInspectEmployee] = useState<any | null>(null); // Extended PayrollRow
  
  const [uploadingReceipt, setUploadingReceipt] = useState<string | null>(null);

  // Calculate prenomina rows based on weekly period (7 days)
  const payrollData = useMemo(() => {
    const employees = getStoredData('employees', initialEmployees) || [];
    const incidents = getStoredData('incidents', initialIncidents) || [];
    const overtime = getStoredData('overtime', initialOvertime) || [];

    return employees.map((emp: any) => {
      const dailySal = Number(emp.dailySalary) || 0;
      const periodDays = 7; // Semana

      // Check incidents
      const empIncidents = incidents.filter(
        (i: any) => i.employeeId === emp.id && i.status === 'Aprobado'
      );
      
      const rawUnpaidAbsences = empIncidents
        .filter((i: any) => i.type.includes('sin Goce') || i.type.includes('Injustificada'))
        .reduce((sum: number, curr: any) => sum + (curr.daysCount || 0), 0);

      // Ley LFT: 1 falta injustificada descuenta el día + 1/6 del 7mo día (1.1667)
      const proportionalUnpaidDays = rawUnpaidAbsences > 0 ? rawUnpaidAbsences * (1 + (1/6)) : 0;

      // Incapacidad IMSS (no se paga el 7mo dia completo si es toda la semana, pero dejaremos 1:1 para simplificar si es incapacidad)
      const imssDays = empIncidents
        .filter((i: any) => i.type.includes('Incapacidad'))
        .reduce((sum: number, curr: any) => sum + (curr.daysCount || 0), 0);

      const daysWorked = Math.max(0, periodDays - rawUnpaidAbsences - imssDays);
      const paidDays = Math.max(0, periodDays - proportionalUnpaidDays - imssDays);

      // Overtime
      const empOvertime = overtime.filter(
        (o: any) => o.employeeId === emp.id && o.status === 'Autorizado'
      );
      const doubleHours = empOvertime
        .filter((o: any) => o.type.includes('Doble'))
        .reduce((sum: number, curr: any) => sum + (curr.totalHours || 0), 0);

      const tripleHours = empOvertime
        .filter((o: any) => o.type.includes('Triple'))
        .reduce((sum: number, curr: any) => sum + (curr.totalHours || 0), 0);

      const hourlyRate = dailySal / 8;
      const doubleAmount = Math.round(doubleHours * (hourlyRate * 2) * 100) / 100;
      const tripleAmount = Math.round(tripleHours * (hourlyRate * 3) * 100) / 100;

      // Late minutes deduction
      const lateMins = emp.id === 'EMP-1002' ? 12 : emp.id === 'EMP-1007' ? 15 : 0;
      const latePenalty = lateMins > 10 ? Math.round((lateMins / 60) * hourlyRate * 100) / 100 : 0;

      // Base salary calculation
      const basePay = paidDays * dailySal; 
      const bonuses = emp.department === 'Producción' ? 450 : 0; // Bono semanal
      const sundayPremium = emp.id === 'EMP-1004' ? Math.round(dailySal * 0.25 * 100) / 100 : 0;

      const grossTotal = Math.round((basePay + doubleAmount + tripleAmount + sundayPremium + bonuses) * 100) / 100;
      const totalAbsenceDeduction = Math.round(proportionalUnpaidDays * dailySal * 100) / 100;
      const deductions = Math.round((latePenalty + totalAbsenceDeduction) * 100) / 100;
      
      // Net estimated after approximate tax / IMSS deductions (approx 12-14%)
      const netEstimated = Math.round((grossTotal - deductions) * 0.86 * 100) / 100;

      return {
        id: `PAY-${emp.id}`,
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        dailySalary: dailySal,
        daysWorked,
        paidDays,
        rawAbsences: rawUnpaidAbsences,
        imssDays,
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
  const totalBonuses = filteredData.reduce((sum, r) => sum + r.bonuses, 0);
  const totalBase = totalGross - totalOvertime - totalBonuses;

  const chartData = [
    { name: 'Sueldo Base', value: totalBase },
    { name: 'Tiempo Extra', value: totalOvertime },
    { name: 'Bonos', value: totalBonuses }
  ];

  // Department Aggregation for Bar Chart
  const deptData = useMemo(() => {
    const depts: any = {};
    filteredData.forEach(r => {
      if (!depts[r.department]) depts[r.department] = { name: r.department, Bruto: 0, Neto: 0 };
      depts[r.department].Bruto += r.grossTotal;
      depts[r.department].Neto += r.netEstimated;
    });
    return Object.values(depts);
  }, [filteredData]);

  const handleToggleLock = () => {
    setIsLocked(!isLocked);
    showToast(
      !isLocked 
        ? 'Período cerrado exitosamente. Los registros quedan protegidos.' 
        : 'Período reabierto para ajustes.'
    );
  };

  const uploadReceipt = async (employeeId: string, file: File) => {
    setUploadingReceipt(employeeId);
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target?.result as string;
        const base64 = dataUrl.split(',')[1];
        
        const res = await fetch(`${SCRIPT_URL}?action=uploadDocument`, {
          method: 'POST', redirect: 'follow',
          body: JSON.stringify({
            action: 'uploadDocument',
            empleado_id: employeeId,
            doc_name: 'Recibos de Nómina',
            file_base64: base64,
            file_mime: file.type || 'application/pdf',
            file_name: file.name,
          })
        });
        const data = await res.json();
        
        if (data.ok) showToast(`Recibo subido para ${employeeId}`);
        else showToast(`Error: ${data.error}`);
        setUploadingReceipt(null);
      };
      reader.readAsDataURL(file);
    } catch {
      showToast('Error de conexión.');
      setUploadingReceipt(null);
    }
  };

  const handleExportCFDI = () => {
    const payload = filteredData.map((r) => ({
      version: '4.0',
      tipoComprobante: 'N',
      receptor: { empleadoId: r.employeeId, nombre: r.employeeName },
      nomina: {
        diasPagados: r.paidDays,
        totalPercepciones: r.grossTotal,
        totalDeducciones: r.deductions,
        netoAPagar: r.netEstimated,
      },
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cfdi40_nomina_${selectedPeriod}.json`;
    a.click();
  };

  const handleExportBankLayout = () => {
    const headers = ['EmpleadoID', 'Nombre', 'Neto_Dispersar', 'Referencia'];
    const rows = filteredData.map((r) => [r.employeeId, `"${r.employeeName}"`, r.netEstimated.toFixed(2), `NOM-${selectedPeriod}`]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `layout_banco_${selectedPeriod}.csv`;
    a.click();
  };

  const handleExportIDSE = () => {
    const headers = ['EmpleadoID', 'Nombre', 'Dias_Cotizados_IMSS', 'Salario_Diario'];
    const rows = filteredData.map((r) => [r.employeeId, `"${r.employeeName}"`, r.imssDays, r.dailySalary.toFixed(2)]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `layout_idse_sua_${selectedPeriod}.csv`;
    a.click();
  };

  const handleExportCSV = () => {
    const headers = [
      'ID', 'Empleado', 'Departamento', 'Salario Diario', 'Dias Trabajados', 'Dias Pagados', 'Faltas', 
      'Horas Extra Dobles', 'Monto Doble', 'Horas Extra Triples', 'Monto Triple', 
      'Bonos', 'Deducciones', 'Total Bruto', 'Neto Estimado'
    ];

    const rows = filteredData.map(r => [
      r.employeeId, `"${r.employeeName}"`, `"${r.department}"`, r.dailySalary, r.daysWorked, r.paidDays, r.rawAbsences,
      r.doubleOvertimeHours, r.doubleOvertimeAmount, r.tripleOvertimeHours, r.tripleOvertimeAmount,
      r.bonuses, r.deductions, r.grossTotal, r.netEstimated
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `prenomina_semanal_${selectedPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exportación CSV completada.');
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-800">Cierre de Prenómina Semanal</h2>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
              isLocked ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              <span className={`w-2 h-2 rounded-full mr-1.5 ${isLocked ? 'bg-red-500' : 'bg-emerald-500'} animate-pulse`}></span>
              {isLocked ? 'Período Cerrado' : 'Abierto para Validación'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">Corte Sábado a Viernes • Descuento proporcional del 7mo día activado.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select 
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-shadow cursor-pointer"
          >
            <option value="2026-W38">Sem 38: Sáb 19 Sep al Vie 25 Sep</option>
            <option value="2026-W37">Sem 37: Sáb 12 Sep al Vie 18 Sep</option>
            <option value="2026-W36">Sem 36: Sáb 05 Sep al Vie 11 Sep</option>
          </select>

          <button onClick={handleToggleLock} className={`btn-outline ${isLocked ? 'hover:bg-emerald-50 text-emerald-700' : 'hover:bg-amber-50 text-amber-700'}`}>
            {isLocked ? <Unlock className="w-4 h-4 mr-1.5" /> : <Lock className="w-4 h-4 mr-1.5" />}
            {isLocked ? 'Reabrir Período' : 'Cerrar Período'}
          </button>
          
          <button onClick={() => {
              showToast('Guardando prenómina...');
              syncSavePayroll(filteredData as any, selectedPeriod).then(res => {
                if (res.ok) showToast('Guardado exitoso.');
              });
            }} className="btn-outline text-blue-600 border-blue-200 hover:bg-blue-50">
            <Database className="w-4 h-4 mr-1.5" /> Guardar en BD
          </button>

          <button onClick={handleExportCSV} className="btn-primary">
            <Download className="w-4 h-4 mr-1.5" /> Exportar CSV
          </button>
          <button onClick={handleExportCFDI} className="btn-outline" title="Exportar estructura CFDI 4.0 para PAC">
            <Download className="w-4 h-4 mr-1.5 text-indigo-600" /> CFDI 4.0
          </button>
          <button onClick={handleExportBankLayout} className="btn-outline" title="Layout de dispersión bancaria">
            <Download className="w-4 h-4 mr-1.5 text-emerald-600" /> Banco
          </button>
          <button onClick={handleExportIDSE} className="btn-outline" title="Layout IMSS / IDSE / SUA">
            <Download className="w-4 h-4 mr-1.5 text-amber-600" /> IDSE/SUA
          </button>
        </div>
      </div>

      {/* KPI Cards & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* KPIs */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><DollarSign className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Bruto</p>
              <h3 className="text-2xl font-black text-slate-800">${totalGross.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-emerald-200 flex items-center gap-4 relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1 bg-emerald-500"></div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><TrendingUp className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Neto a Dispersar</p>
              <h3 className="text-2xl font-black text-emerald-700">${totalNet.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><Clock className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Costo T. Extra</p>
              <h3 className="text-xl font-black text-slate-800">${totalOvertime.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-red-50 text-red-600 rounded-xl"><AlertCircle className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Descuentos</p>
              <h3 className="text-xl font-black text-slate-800">${totalDeductions.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</h3>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
            <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-blue-500" /> Composición del Pago Bruto
            </h3>
            <div className="flex-1 min-h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value: any) => `$${Number(value || 0).toLocaleString('es-MX', {minimumFractionDigits:2})}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
            <h3 className="text-sm font-bold text-slate-700 mb-4">Nómina por Departamento</h3>
            <div className="flex-1 min-h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{top: 10, right: 10, left: 0, bottom: 0}}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                  <YAxis tick={{fontSize: 10}} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val/1000}k`} />
                  <Tooltip cursor={{fill: '#f8fafc'}} formatter={(val: any) => `$${Number(val || 0).toLocaleString()}`} />
                  <Bar dataKey="Bruto" fill="#94a3b8" radius={[4,4,0,0]} barSize={20} />
                  <Bar dataKey="Neto" fill="#10b981" radius={[4,4,0,0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      </div>

      {/* Filter and Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50/50">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Buscar por colaborador..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
          </div>
          <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}
            className="px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold focus:outline-none w-full md:w-auto">
            <option value="Todos">Todos los Departamentos</option>
            <option value="Producción">Producción</option>
            <option value="Calidad">Calidad</option>
            <option value="Recursos Humanos">Recursos Humanos</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="px-5 py-4 font-bold">Colaborador</th>
                <th className="px-4 py-4 font-bold text-center">Salario<br/>Diario</th>
                <th className="px-3 py-4 font-bold text-center">Días<br/>Trab.</th>
                <th className="px-3 py-4 font-bold text-center">Faltas<br/>(Sem.)</th>
                <th className="px-3 py-4 font-bold text-center">T. Extra<br/>(Hrs)</th>
                <th className="px-4 py-4 font-bold text-right">Percepciones</th>
                <th className="px-4 py-4 font-bold text-right text-red-600">Deducciones</th>
                <th className="px-4 py-4 font-bold text-right text-slate-800">Total Bruto</th>
                <th className="px-5 py-4 font-black text-right text-emerald-700">Neto Est.</th>
                <th className="px-4 py-4 font-bold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map(row => (
                <tr key={row.id} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-800">{row.employeeName}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">{row.employeeId} • {row.department}</div>
                  </td>
                  <td className="px-4 py-4 text-center font-mono font-medium text-slate-600">${row.dailySalary.toFixed(2)}</td>
                  <td className="px-3 py-4 text-center">
                    <span className="font-black text-slate-800">{row.daysWorked}</span><span className="text-slate-400">/7</span>
                  </td>
                  <td className="px-3 py-4 text-center">
                    {row.rawAbsences > 0 ? (
                      <span className="px-2 py-1 rounded-md bg-red-100 text-red-800 font-bold">{row.rawAbsences} d</span>
                    ) : <span className="text-slate-300">-</span>}
                  </td>
                  <td className="px-3 py-4 text-center">
                    {(row.doubleOvertimeHours + row.tripleOvertimeHours) > 0 ? (
                      <span className="font-bold text-blue-700">{row.doubleOvertimeHours + row.tripleOvertimeHours}h</span>
                    ) : <span className="text-slate-300">-</span>}
                  </td>
                  <td className="px-4 py-4 text-right font-mono text-slate-600">
                    +${(row.doubleOvertimeAmount + row.tripleOvertimeAmount + row.bonuses + row.sundayPremium).toFixed(2)}
                  </td>
                  <td className="px-4 py-4 text-right font-mono font-medium text-red-600">
                    -${row.deductions.toFixed(2)}
                  </td>
                  <td className="px-4 py-4 text-right font-mono font-bold text-slate-800">
                    ${row.grossTotal.toFixed(2)}
                  </td>
                  <td className="px-5 py-4 text-right font-mono font-black text-emerald-700 bg-emerald-50/30">
                    ${row.netEstimated.toFixed(2)}
                  </td>
                  <td className="px-4 py-4 flex items-center justify-center gap-2">
                    <button onClick={() => setInspectEmployee(row)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-100 transition-colors" title="Ver Desglose">
                      <Eye className="w-4 h-4" />
                    </button>
                    <div>
                      <input type="file" id={`receipt-${row.employeeId}`} className="hidden" accept=".pdf,.jpg,.png" 
                        onChange={e => { const file = e.target.files?.[0]; if (file) uploadReceipt(row.employeeId, file); }} />
                      <label htmlFor={`receipt-${row.employeeId}`} className="cursor-pointer p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-100 transition-colors flex items-center justify-center" title="Subir Recibo">
                        {uploadingReceipt === row.employeeId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      </label>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trazabilidad Modal */}
      {inspectEmployee && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><FileText className="w-5 h-5" /></div>
                <h3 className="text-base font-bold text-slate-800">Desglose de Prenómina Semanal</h3>
              </div>
              <button onClick={() => setInspectEmployee(null)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <p className="font-black text-slate-800 text-base">{inspectEmployee.employeeName}</p>
                  <p className="text-xs text-slate-500 font-mono mt-1">{inspectEmployee.employeeId} • {inspectEmployee.department}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Salario Diario</p>
                  <p className="font-mono font-black text-slate-800 text-lg">${inspectEmployee.dailySalary.toFixed(2)}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Percepciones Semanales</h4>
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 shadow-sm">
                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Sueldo Base ({inspectEmployee.paidDays.toFixed(2)} días pagados):</span>
                    <span className="font-mono font-bold text-slate-800">${(inspectEmployee.paidDays * inspectEmployee.dailySalary).toFixed(2)}</span>
                  </div>
                  {inspectEmployee.doubleOvertimeHours > 0 && (
                    <div className="p-3 flex justify-between items-center bg-blue-50/50">
                      <span className="text-blue-900 font-medium">Horas Extras Dobles ({inspectEmployee.doubleOvertimeHours}h al 200%):</span>
                      <span className="font-mono font-bold text-blue-700">+${inspectEmployee.doubleOvertimeAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {inspectEmployee.tripleOvertimeHours > 0 && (
                    <div className="p-3 flex justify-between items-center bg-purple-50/50">
                      <span className="text-purple-900 font-medium">Horas Extras Triples ({inspectEmployee.tripleOvertimeHours}h al 300%):</span>
                      <span className="font-mono font-bold text-purple-700">+${inspectEmployee.tripleOvertimeAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {inspectEmployee.bonuses > 0 && (
                    <div className="p-3 flex justify-between items-center bg-emerald-50/30">
                      <span className="text-emerald-900 font-medium">Bono de Productividad Semanal:</span>
                      <span className="font-mono font-bold text-emerald-700">+${inspectEmployee.bonuses.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="p-3 flex justify-between items-center bg-slate-50 rounded-b-xl border-t-2 border-slate-200">
                    <span className="font-bold text-slate-800">Total Bruto Semanal:</span>
                    <span className="font-mono font-black text-slate-900 text-base">${inspectEmployee.grossTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Deducciones LFT</h4>
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 shadow-sm">
                  <div className="p-3 flex justify-between items-start">
                    <div>
                      <span className="text-slate-600 font-medium block">Faltas y Retardos:</span>
                      {inspectEmployee.rawAbsences > 0 && (
                        <span className="text-[10px] text-red-500 font-medium mt-0.5 block">
                          Incluye descuento proporcional 7mo día (x1.166)
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-red-600">-${inspectEmployee.deductions.toFixed(2)}</span>
                  </div>
                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Retención de Impuestos (ISR/IMSS ~14%):</span>
                    <span className="font-mono font-medium text-slate-500">
                      -${((inspectEmployee.grossTotal - inspectEmployee.deductions) * 0.14).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl flex justify-between items-center shadow-md text-white mt-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">Neto Estimado a Pagar</p>
                  <p className="text-[10px] text-emerald-50 mt-0.5">Dispersión en Viernes</p>
                </div>
                <p className="text-2xl font-mono font-black">
                  ${inspectEmployee.netEstimated.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
