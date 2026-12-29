import { Link } from 'react-router-dom';
import { 
  Users, 
  Clock, 
  AlertCircle, 
  FileText, 
  Palmtree, 
  Calculator, 
  TrendingUp,
  ShieldAlert,
  ChevronRight,
  Activity,
  BriefcaseMedical,
  Award,
  ClipboardCheck,
  PackageCheck,
  ScanFace,
  UserPlus
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  initialEmployees, 
  initialAttendance, 
  initialIncidents, 
  initialOvertime, 
  getStoredData 
} from '../data/mockData';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function Dashboard() {
  const employees = getStoredData('employees', initialEmployees) || [];
  const attendance = getStoredData('attendance', initialAttendance) || [];
  const incidents = getStoredData('incidents', initialIncidents) || [];
  const overtime = getStoredData('overtime', initialOvertime) || [];

  // --- KPI Calculations ---
  const activeEmployees = employees.filter((e: any) => e.status === 'Activo').length;
  const pendingIncidents = incidents.filter((i: any) => i.status === 'Pendiente');
  const pendingOvertime = overtime.filter((o: any) => o.status === 'Pendiente');
  
  const todayStr = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter((a: any) => a?.date === todayStr);
  const todayOnTime = todayAttendance.filter((a: any) => a?.status === 'A Tiempo').length;
  const todayLates = todayAttendance.filter((a: any) => a?.status?.includes('Retardo')).length;
  const todayAttendanceRate = todayAttendance.length > 0 ? Math.round((todayOnTime / todayAttendance.length) * 100) : 100;

  const totalOvertimeHours = overtime.reduce((acc: number, curr: any) => acc + (curr?.totalHours || 0), 0);

  // --- Chart Data: Incidents Distribution ---
  const incidentsByType = incidents.reduce((acc: any, curr: any) => {
    if (curr?.type) {
      acc[curr.type] = (acc[curr.type] || 0) + 1;
    }
    return acc;
  }, {});
  const incidentsPieData = Object.keys(incidentsByType).map(key => ({
    name: key,
    value: incidentsByType[key]
  }));

  // --- Chart Data: Attendance Trend (Last 7 Days) ---
  const last7Days = Array.from({length: 7}, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

  const attendanceTrendData = last7Days.map(dateStr => {
    const dayRecords = attendance.filter((a: any) => a?.date === dateStr);
    const onTime = dayRecords.filter((a: any) => a?.status === 'A Tiempo').length;
    const lates = dayRecords.filter((a: any) => a?.status?.includes('Retardo')).length;
    const absences = dayRecords.filter((a: any) => a?.status === 'Falta').length;
    
    // Format date for display
    const d = new Date(dateStr);
    const dayName = d.toLocaleDateString('es-MX', { weekday: 'short' });
    
    return {
      name: dayName.charAt(0).toUpperCase() + dayName.slice(1),
      Puntuales: onTime,
      Retardos: lates,
      Faltas: absences
    };
  });

  const stats = [
    { 
      title: 'Plantilla Activa', 
      value: activeEmployees.toString(), 
      subtitle: `De ${employees.length} empleados registrados`,
      icon: Users, 
      color: 'text-blue-600', 
      bg: 'bg-blue-50',
      border: 'border-blue-200'
    },
    { 
      title: 'Puntualidad Hoy', 
      value: `${todayAttendanceRate}%`, 
      subtitle: `${todayLates} retardos registrados hoy`,
      icon: Clock, 
      color: 'text-emerald-600', 
      bg: 'bg-emerald-50',
      border: 'border-emerald-200'
    },
    { 
      title: 'Horas Extras (Mes)', 
      value: `${totalOvertimeHours} hrs`, 
      subtitle: `${pendingOvertime.length} solicitudes por autorizar`,
      icon: TrendingUp, 
      color: 'text-amber-600', 
      bg: 'bg-amber-50',
      border: 'border-amber-200'
    },
    { 
      title: 'Alertas Pendientes', 
      value: (pendingIncidents.length + pendingOvertime.length).toString(), 
      subtitle: 'Requieren validación de RH',
      icon: AlertCircle, 
      color: 'text-rose-600', 
      bg: 'bg-rose-50',
      border: 'border-rose-200'
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      
      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, idx) => (
          <div key={idx} className={`bg-white rounded-2xl p-5 shadow-sm border ${stat.border} relative overflow-hidden group`}>
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:scale-110 transition-transform duration-300">
              <stat.icon className="w-24 h-24" />
            </div>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
            <div className="relative z-10">
              <h3 className="text-3xl font-black text-slate-800 tracking-tight">{stat.value}</h3>
              <p className="text-sm font-bold text-slate-600 mt-1">{stat.title}</p>
              <p className="text-xs text-slate-400 mt-1">{stat.subtitle}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Tendencia de Asistencia */}
        <div className="p-6 lg:col-span-2 border border-slate-200/60 shadow-sm rounded-2xl bg-white">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-500" />
                Tendencia de Asistencia
              </h3>
              <p className="text-xs text-slate-500 mt-1">Comparativa de puntualidad de los últimos 7 días</p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPuntuales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRetardos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: '#1e293b', marginBottom: '4px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                <Area type="monotone" dataKey="Puntuales" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorPuntuales)" />
                <Area type="monotone" dataKey="Retardos" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#colorRetardos)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Distribución de Incidencias */}
        <div className="p-6 border border-slate-200/60 shadow-sm rounded-2xl bg-white flex flex-col">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <BriefcaseMedical className="w-5 h-5 text-purple-500" />
              Distribución de Incidencias
            </h3>
            <p className="text-xs text-slate-500 mt-1">Clasificación general histórica</p>
          </div>
          
          <div className="h-[220px] relative mt-4">
            {incidentsPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incidentsPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {incidentsPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ fontSize: '13px', fontWeight: 'bold' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                No hay datos de incidencias
              </div>
            )}
          </div>

          {/* Custom Legend */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {incidentsPieData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2 text-[11px] text-slate-600">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                <span className="truncate">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Avisos Operativos y Accesos Directos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Avisos Operativos */}
        <div className="p-6 lg:col-span-2 border border-slate-200/60 shadow-sm rounded-2xl bg-white">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-lg font-bold text-slate-800">Avisos Operativos</h3>
            <Link to="/incidencias" className="text-xs font-semibold text-blue-600 hover:underline flex items-center">
              Ver todos <ChevronRight className="w-3 h-3 ml-0.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {pendingOvertime.length > 0 && (
              <div className="flex items-start gap-4 p-4 rounded-xl bg-amber-50 border border-amber-200/70 transition-colors hover:bg-amber-100/50">
                <div className="p-2 bg-amber-100 rounded-lg shrink-0">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between">
                    <p className="text-sm font-bold text-amber-900">Horas Extras Pendientes de Autorizar</p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-800">{pendingOvertime.length}</span>
                  </div>
                  <p className="text-xs text-amber-700 mt-1">
                    Existen solicitudes de tiempo extra que requieren validación legal para proceder a pago.
                  </p>
                  <Link to="/horas-extras" className="text-xs text-amber-900 font-semibold underline mt-2 inline-block">
                    Revisar solicitudes &rarr;
                  </Link>
                </div>
              </div>
            )}

            {pendingIncidents.length > 0 && (
              <div className="flex items-start gap-4 p-4 rounded-xl bg-rose-50 border border-rose-200/70 transition-colors hover:bg-rose-100/50">
                <div className="p-2 bg-rose-100 rounded-lg shrink-0">
                  <ShieldAlert className="w-5 h-5 text-rose-600" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between">
                    <p className="text-sm font-bold text-rose-900">Incidencias y Permisos Pendientes</p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-200 text-rose-800">{pendingIncidents.length}</span>
                  </div>
                  <p className="text-xs text-rose-700 mt-1">
                    Hay solicitudes de permisos e incidencias esperando respuesta.
                  </p>
                  <Link to="/incidencias" className="text-xs text-rose-900 font-semibold underline mt-2 inline-block">
                    Gestionar incidencias &rarr;
                  </Link>
                </div>
              </div>
            )}

            {pendingOvertime.length === 0 && pendingIncidents.length === 0 && (
              <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-xl">
                <p className="text-sm font-semibold text-slate-500">Todo al día</p>
                <p className="text-xs text-slate-400 mt-1">No hay alertas operativas pendientes.</p>
              </div>
            )}
          </div>
        </div>

        {/* Accesos Directos Compactos */}
        <div className="p-6 border border-slate-200/60 shadow-sm rounded-2xl bg-slate-900 text-white relative overflow-hidden flex flex-col">
          <div className="absolute right-0 top-0 w-40 opacity-10 pointer-events-none">
            <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
              <path fill="#ffffff" d="M45.7,-76.4C58.9,-69.3,69.2,-55.4,76.5,-40.7C83.8,-26,88.1,-10.5,86.2,4.4C84.3,19.3,76.2,33.5,65.8,45C55.4,56.5,42.7,65.3,28.6,71.2C14.5,77.1,-1,80.1,-16.1,78.5C-31.2,76.9,-45.9,70.7,-57.1,60.5C-68.3,50.3,-76.1,36,-80.6,20.6C-85.1,5.2,-86.3,-11.3,-81,-25.7C-75.7,-40.1,-63.9,-52.4,-50.2,-59.5C-36.5,-66.6,-20.9,-68.5,-5.3,-62.1C10.3,-55.7,20.5,-41,32.5,-48.5C44.5,-56,58.5,-85.7,45.7,-76.4Z" transform="translate(100 100)" />
            </svg>
          </div>
          
          <div className="relative z-10">
            <h3 className="text-lg font-bold mb-1">Módulos Rápidos</h3>
            <p className="text-xs text-slate-400 mb-6">Accede a las herramientas clave.</p>
            
            <div className="space-y-2 flex-1">
              {[
                { name: 'Reclutamiento (ATS)', path: '/reclutamiento', icon: UserPlus, color: 'text-sky-400' },
                { name: 'Control de Asistencia', path: '/asistencia', icon: Clock, color: 'text-blue-400' },
                { name: 'Prenómina LFT', path: '/prenomina', icon: FileText, color: 'text-emerald-400' },
                { name: 'Vacaciones Dignas', path: '/vacaciones', icon: Palmtree, color: 'text-amber-400' },
                { name: 'Simulador de Finiquitos', path: '/bajas', icon: Calculator, color: 'text-indigo-400' }
              ].map((mod, i) => (
                <Link key={i} to={mod.path} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group">
                  <div className="flex items-center gap-3">
                    <mod.icon className={`w-5 h-5 ${mod.color}`} />
                    <span className="text-sm font-semibold">{mod.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Resumen de Reclutamiento, Cumplimiento STPS, Activos y Kiosco */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {(() => {
          const ats = getStoredData<any[]>('recruitment_ats', []);
          const activeCandidates = ats.filter((c) => c.stage !== 'Contratado' && c.stage !== 'Descartado').length;
          const dc3 = getStoredData<any[]>('training_dc3', []);
          const today = new Date().toISOString().split('T')[0];
          const expiredDc3 = dc3.filter((d) => d.expiryDate && d.expiryDate < today).length;
          const evals = getStoredData<any[]>('evaluations_nom035', []);
          const highRisk = evals.filter((e) => e.riskLevel === 'Alto').length;
          const assets = getStoredData<any[]>('assets_epp', []);
          const assignedAssets = assets.filter((a) => a.status === 'Asignado').length;
          const weeklyHours = localStorage.getItem('lft_weekly_hours') || '40';

          return (
            <>
              <Link to="/reclutamiento" className="glass-card p-5 hover:shadow-md transition-all border border-slate-200/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Reclutamiento</span>
                  <UserPlus className="w-5 h-5 text-sky-500" />
                </div>
                <div className="text-2xl font-bold text-slate-800">{ats.length}</div>
                <p className="text-xs text-slate-500 mt-1">
                  {activeCandidates} en proceso activo
                </p>
              </Link>

              <Link to="/capacitacion" className="glass-card p-5 hover:shadow-md transition-all border border-slate-200/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Capacitación DC-3</span>
                  <Award className="w-5 h-5 text-amber-500" />
                </div>
                <div className="text-2xl font-bold text-slate-800">{dc3.length}</div>
                <p className="text-xs text-slate-500 mt-1">
                  {expiredDc3 > 0 ? `${expiredDc3} constancia(s) vencida(s)` : 'Todas vigentes'}
                </p>
              </Link>

              <Link to="/evaluaciones" className="glass-card p-5 hover:shadow-md transition-all border border-slate-200/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Desempeño / NOM-035</span>
                  <ClipboardCheck className="w-5 h-5 text-indigo-500" />
                </div>
                <div className="text-2xl font-bold text-slate-800">{evals.length}</div>
                <p className="text-xs text-slate-500 mt-1">
                  {highRisk > 0 ? `${highRisk} alerta(s) riesgo alto` : 'Sin riesgo alto'}
                </p>
              </Link>

              <Link to="/activos" className="glass-card p-5 hover:shadow-md transition-all border border-slate-200/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Activos y EPP</span>
                  <PackageCheck className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-slate-800">{assignedAssets}</div>
                <p className="text-xs text-slate-500 mt-1">Resguardos activos</p>
              </Link>

              <Link to="/reloj" className="glass-card p-5 hover:shadow-md transition-all border border-slate-200/60 bg-indigo-50/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-indigo-700 uppercase">Kiosco Facial</span>
                  <ScanFace className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="text-2xl font-bold text-indigo-900">{weeklyHours} hrs/sem</div>
                <p className="text-xs text-indigo-600 mt-1">Abrir checador biométrico →</p>
              </Link>
            </>
          );
        })()}
      </div>

    </div>
  );
}
