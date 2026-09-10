import { Link } from 'react-router-dom';
import { 
  Users, 
  UserPlus, 
  Clock, 
  AlertCircle, 
  FileText, 
  Palmtree, 
  Calculator, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';
import { 
  initialEmployees, 
  initialAttendance, 
  initialIncidents, 
  initialOvertime, 
  getStoredData 
} from '../data/mockData';

export default function Dashboard() {
  const employees = getStoredData('employees', initialEmployees);
  const attendance = getStoredData('attendance', initialAttendance);
  const incidents = getStoredData('incidents', initialIncidents);
  const overtime = getStoredData('overtime', initialOvertime);

  const pendingIncidents = incidents.filter(i => i.status === 'Pendiente').length;
  const pendingOvertime = overtime.filter(o => o.status === 'Pendiente').length;
  const activeEmployees = employees.filter(e => e.status === 'Activo').length;
  const todayAttendanceRate = Math.round((attendance.filter(a => a.status === 'A Tiempo').length / (employees.length || 1)) * 100);

  const stats = [
    { 
      title: 'Plantilla de Empleados', 
      value: employees.length.toString(), 
      subtitle: `${activeEmployees} activos en planta`,
      icon: Users, 
      color: 'text-blue-600', 
      bg: 'bg-blue-50',
      link: '/empleados'
    },
    { 
      title: 'Puntualidad del Día', 
      value: `${todayAttendanceRate}%`, 
      subtitle: `${attendance.filter(a => a.status.includes('Retardo')).length} retardos registrados`,
      icon: Clock, 
      color: 'text-emerald-600', 
      bg: 'bg-emerald-50',
      link: '/asistencia'
    },
    { 
      title: 'Horas Extras Solicitadas', 
      value: `${overtime.reduce((acc, curr) => acc + curr.totalHours, 0)} hrs`, 
      subtitle: `${pendingOvertime} por autorizar`,
      icon: TrendingUp, 
      color: 'text-amber-600', 
      bg: 'bg-amber-50',
      link: '/horas-extras'
    },
    { 
      title: 'Incidencias Pendientes', 
      value: pendingIncidents.toString(), 
      subtitle: 'Requieren revisión RH',
      icon: AlertCircle, 
      color: 'text-red-600', 
      bg: 'bg-red-50',
      link: '/incidencias'
    },
  ];

  const quickModules = [
    {
      title: 'Control de Asistencia',
      desc: 'Reloj checador, cálculo de jornada y retardos',
      icon: Clock,
      link: '/asistencia',
      badge: 'Tiempo Real',
      color: 'text-blue-600 bg-blue-50'
    },
    {
      title: 'Incidencias y Permisos',
      desc: 'Incapacidades IMSS, permisos con/sin goce',
      icon: AlertCircle,
      link: '/incidencias',
      badge: `${pendingIncidents} pendientes`,
      color: 'text-purple-600 bg-purple-50'
    },
    {
      title: 'Prenómina LFT',
      desc: 'Cierre quincenal, horas extras y dispersión',
      icon: FileText,
      link: '/prenomina',
      badge: 'Quincena 1 Sep',
      color: 'text-emerald-600 bg-emerald-50'
    },
    {
      title: 'Vacaciones Dignas',
      desc: 'Saldos de ley según reforma Art. 76 LFT',
      icon: Palmtree,
      link: '/vacaciones',
      badge: 'LFT 2026',
      color: 'text-amber-600 bg-amber-50'
    },
    {
      title: 'Simulador Finiquitos',
      desc: 'Cálculo de liquidaciones y renuncias con LFT',
      icon: Calculator,
      link: '/bajas',
      badge: 'Checklist Baja',
      color: 'text-indigo-600 bg-indigo-50'
    },
    {
      title: 'Horas Extras Dobles/Triples',
      desc: 'Validación legal Art. 66-68 LFT y costo',
      icon: TrendingUp,
      link: '/horas-extras',
      badge: 'Doble/Triple',
      color: 'text-pink-600 bg-pink-50'
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner de Bienvenida */}
      <div className="glass-card p-6 bg-linear-to-r from-blue-600 to-indigo-700 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-white/20 text-white mb-3 backdrop-blur-md">
            Portal Corporativo de Recursos Humanos • ITISA
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Gestión Integral de Capital Humano
          </h2>
          <p className="text-sm text-blue-100 mt-2 leading-relaxed">
            Plataforma centralizada para el ciclo de vida laboral: expedientes digitales, checador biométrico, cálculo de tiempo extra, incidencias IMSS y prenómina quincenal.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 top-0 w-80 opacity-10 pointer-events-none flex items-center justify-center">
          <Users className="w-64 h-64 text-white" />
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, idx) => (
          <Link 
            to={stat.link} 
            key={idx} 
            className="glass-card p-5 flex items-center justify-between hover:-translate-y-1 transition-all duration-200 group border border-slate-200/50 hover:border-primary/40"
          >
            <div className="flex items-center gap-4">
              <div className={`p-3.5 rounded-xl ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{stat.title}</p>
                <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stat.value}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{stat.subtitle}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary transition-colors" />
          </Link>
        ))}
      </div>

      {/* Acceso Rápido a Todos los Módulos de Recursos Humanos */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Módulos de Recursos Humanos</h3>
            <p className="text-xs text-slate-500">Acceso directo a todos los flujos del departamento</p>
          </div>
          <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
            Todos los módulos activos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickModules.map((mod, i) => (
            <Link
              key={i}
              to={mod.link}
              className="glass-card p-5 hover:shadow-md transition-all group flex flex-col justify-between border border-slate-200/60 hover:border-primary/40"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-xl ${mod.color}`}>
                    <mod.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    {mod.badge}
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors">
                    {mod.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-primary">
                <span>Ingresar al módulo</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Resumen Operativo Semanal y Notificaciones */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Asistencia Semanal */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-800">Cumplimiento de Asistencia Semanal</h3>
              <p className="text-xs text-slate-500">% de puntualidad por día de la semana actual</p>
            </div>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              92.4% Promedio Semanal
            </span>
          </div>
          
          <div className="h-56 flex items-end justify-between gap-3 pb-4">
            {[
              { day: 'Lunes', val: 94, onTime: 133, late: 9 },
              { day: 'Martes', val: 96, onTime: 136, late: 6 },
              { day: 'Miércoles', val: 92, onTime: 130, late: 12 },
              { day: 'Jueves', val: 95, onTime: 135, late: 7 },
              { day: 'Viernes', val: 88, onTime: 125, late: 17 }
            ].map((item, i) => (
              <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group">
                <div className="w-full bg-slate-100 rounded-t-xl relative h-full flex items-end overflow-hidden">
                  <div 
                    className="w-full bg-primary group-hover:bg-blue-600 rounded-t-xl transition-all duration-700 ease-out relative"
                    style={{ height: `${item.val}%` }}
                  >
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded whitespace-nowrap shadow-md z-10">
                      {item.val}% ({item.onTime} puntuales)
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-600 mt-2">{item.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Panel lateral de Alertas Legales y Operativas */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800 mb-1">Avisos Operativos</h3>
            <p className="text-xs text-slate-500 mb-4">Alertas prioritarias para Recursos Humanos</p>

            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200/70">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-900">Horas Extras Pendientes</p>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Hay {pendingOvertime} solicitudes de tiempo extra pendientes de validación en Producción.
                  </p>
                  <Link to="/horas-extras" className="text-[11px] text-amber-900 font-semibold underline mt-1 inline-block">
                    Revisar ahora &rarr;
                  </Link>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-purple-50 border border-purple-200/70">
                <ShieldAlert className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-purple-900">Incapacidad Médica Activa</p>
                  <p className="text-[11px] text-purple-700 mt-0.5">
                    Roberto Gómez Estrada (Producción) cuenta con folio IMSS hasta el 12 de septiembre.
                  </p>
                  <Link to="/incidencias" className="text-[11px] text-purple-900 font-semibold underline mt-1 inline-block">
                    Ver folio IMSS &rarr;
                  </Link>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-emerald-900">Prenómina 1ra Quincena Sep</p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    Concentrado preliminar listo para validación y exportación de dispersión.
                  </p>
                  <Link to="/prenomina" className="text-[11px] text-emerald-900 font-semibold underline mt-1 inline-block">
                    Abrir prenómina &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
