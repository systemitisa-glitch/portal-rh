import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  LayoutDashboard, 
  Clock, 
  Calendar, 
  FileText, 
  Settings,
  Award,
  ClipboardCheck,
  PackageCheck,
  LogOut,
  Bell,
  Palmtree,
  Calculator,
  Timer,
  Gift,
  X,
  Menu,
  ChevronDown,
  ChevronRight
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Expedientes', href: '/empleados', icon: Users },
  { name: 'Asistencia y Checador', href: '/asistencia', icon: Clock },
  { name: 'Incidencias y Prestaciones', href: '/incidencias', icon: Calendar },
  { name: 'Tiempo Extraordinario', href: '/horas-extras', icon: Timer },
  { name: 'Prenómina LFT', href: '/prenomina', icon: FileText },
  { name: 'Saldos de Vacaciones', href: '/vacaciones', icon: Palmtree },
  { name: 'Finiquitos y Bajas', href: '/bajas', icon: Calculator },
  { name: 'Capacitación DC-3', href: '/capacitacion', icon: Award },
  { name: 'Desempeño y NOM-035', href: '/evaluaciones', icon: ClipboardCheck },
  { name: 'Activos y EPP', href: '/activos', icon: PackageCheck },
  { name: 'Reclutamiento (ATS)', href: '/reclutamiento', icon: Users },
  { name: 'Configuración', href: '/configuracion', icon: Settings, alias: '/configuraciones' },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'Personal': true,
    'Tiempo y Asistencia': true,
  });

  const toggleGroup = (name: string) => {
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const navGroups = [
    {
      name: 'Personal',
      icon: Users,
      items: [
        { name: 'Reclutamiento (ATS)', href: '/reclutamiento', icon: Users },
        { name: 'Expedientes', href: '/empleados', icon: Users },
        { name: 'Activos y EPP', href: '/activos', icon: PackageCheck },
      ],
    },
    {
      name: 'Tiempo y Asistencia',
      icon: Clock,
      items: [
        { name: 'Asistencia y Checador', href: '/asistencia', icon: Clock },
        { name: 'Incidencias y Prestaciones', href: '/incidencias', icon: Calendar },
        { name: 'Tiempo Extraordinario', href: '/horas-extras', icon: Timer },
        { name: 'Saldos de Vacaciones', href: '/vacaciones', icon: Palmtree },
      ],
    },
    {
      name: 'Nómina y Bajas',
      icon: FileText,
      items: [
        { name: 'Prenómina LFT', href: '/prenomina', icon: FileText },
        { name: 'Finiquitos y Bajas', href: '/bajas', icon: Calculator },
      ],
    },
    {
      name: 'Cumplimiento STPS',
      icon: Award,
      items: [
        { name: 'Capacitación DC-3', href: '/capacitacion', icon: Award },
        { name: 'Desempeño y NOM-035', href: '/evaluaciones', icon: ClipboardCheck },
      ],
    },
  ];
  const [notifications, setNotifications] = useState<any[]>([]);
  const { user, logout } = useAuth();
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const loadNotifications = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('portal_rh_notifications') || '[]');
        setNotifications(stored);
      } catch(e) {}
    };
    loadNotifications();
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'portal_rh_notifications') loadNotifications();
    };
    window.addEventListener('storage', handleStorage);
    const int = setInterval(loadNotifications, 5000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(int);
    };
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const currentNav = navigation.find(
    n => n.href === location.pathname || (n.alias && location.pathname.startsWith(n.alias)) || (n.href !== '/' && location.pathname.startsWith(n.href))
  );

  const getNotificationPath = (title: string, message: string) => {
    const t = (title + ' ' + message).toLowerCase();
    if (t.includes('solicitud') || t.includes('prestación') || t.includes('incidencia') || t.includes('vacaciones')) return '/incidencias';
    if (t.includes('documento') || t.includes('perfil') || t.includes('empleado')) return '/empleados';
    if (t.includes('asistencia') || t.includes('checador')) return '/asistencia';
    return '/';
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-56 border-r' : 'w-0 overflow-hidden border-r-0'} glass border-slate-200/60 flex flex-col shrink-0 transition-all duration-200`}>
        <div
          onClick={() => setSidebarOpen(false)}
          className="h-14 flex items-center px-5 border-b border-slate-200/50 cursor-pointer hover:bg-slate-50/70 transition-colors"
          title="Ocultar menú"
        >
          <div className="flex items-center gap-3">
            <img src="/vintar_icon.jpg" alt="Vintar" className="w-8 h-8 rounded-xl object-cover shadow-sm" />
            <div>
              <span className="text-base font-bold text-slate-800 tracking-tight block leading-none">Vintar</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
          <Link
            to="/"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
              location.pathname === '/' ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 ${location.pathname === '/' ? 'text-primary' : 'text-slate-400'}`} />
            Dashboard
          </Link>

          {navGroups.map((group) => {
            const GroupIcon = group.icon;
            const isOpen = !!openGroups[group.name];
            const hasActive = group.items.some((i) => location.pathname === i.href);
            return (
              <div key={group.name} className="pt-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                    hasActive ? 'text-primary bg-primary/5' : 'text-slate-700 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <GroupIcon className={`w-4 h-4 ${hasActive ? 'text-primary' : 'text-slate-400'}`} />
                    {group.name}
                  </span>
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                </button>
                {isOpen && (
                  <div className="mt-0.5 ml-3 pl-2.5 border-l border-slate-200 space-y-0.5">
                    {group.items.map((item) => {
                      const active = location.pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors truncate ${
                            active ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                          }`}
                        >
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <Link
            to="/configuracion"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
              location.pathname.startsWith('/configuracion') ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
          >
            <Settings className={`w-4 h-4 ${location.pathname.startsWith('/configuracion') ? 'text-primary' : 'text-slate-400'}`} />
            Configuración
          </Link>
        </nav>

        <div className="p-2.5 border-t border-slate-200/50">
          <button 
            type="button"
            onClick={logout}
            className="flex items-center gap-2.5 px-3 py-2 w-full rounded-lg text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-400" />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-14 glass border-b border-slate-200/50 flex items-center justify-between px-4 lg:px-6 shrink-0 z-10">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="Mostrar menú"
              >
                <img src="/vintar_icon.jpg" alt="Vintar" className="w-7 h-7 rounded-lg object-cover shadow-sm" />
              </button>
            )}
            <h1 className="text-lg font-bold text-slate-800">
              {currentNav?.name || 'Recursos Humanos'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick nav mobile shortcut */}
            <div className="flex items-center gap-1 md:hidden overflow-x-auto max-w-[200px] text-xs">
              <Link to="/empleados" className="p-1.5 text-slate-600 hover:text-primary">Expedientes</Link>
              <Link to="/asistencia" className="p-1.5 text-slate-600 hover:text-primary">Asistencia</Link>
              <Link to="/prenomina" className="p-1.5 text-slate-600 hover:text-primary">Prenómina</Link>
            </div>

            <div className="relative" ref={notifRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <span className="text-xs font-bold text-slate-700">Notificaciones Recientes</span>
                    {notifications.length > 0 && (
                      <div className="flex gap-2">
                        {unreadCount > 0 && (
                          <button 
                            onClick={() => {
                              const updated = notifications.map(n => ({...n, read: true}));
                              setNotifications(updated);
                              localStorage.setItem('portal_rh_notifications', JSON.stringify(updated));
                            }}
                            className="text-[10px] text-indigo-600 font-semibold hover:underline"
                          >
                            Marcar leídas
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            setNotifications([]);
                            localStorage.setItem('portal_rh_notifications', JSON.stringify([]));
                          }}
                          className="text-[10px] text-rose-600 font-semibold hover:underline"
                        >
                          Eliminar todas
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center">
                        <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                        <p className="text-xs text-slate-500">No tienes notificaciones nuevas</p>
                      </div>
                    ) : (
                      notifications.map((n, i) => (
                        <div 
                          key={n.id || i} 
                          onClick={() => {
                            const updated = notifications.filter(notif => notif.id !== n.id && notif !== n);
                            setNotifications(updated);
                            localStorage.setItem('portal_rh_notifications', JSON.stringify(updated));
                            setShowNotifications(false);
                            navigate(getNotificationPath(n.title, n.message));
                          }}
                          className={`p-3 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer ${!n.read ? 'bg-indigo-50/30' : ''}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                              <Bell className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-slate-800 text-xs">{n.title}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{n.message}</p>
                              <p className="text-[10px] text-slate-400 mt-1">{new Date(n.timestamp).toLocaleString()}</p>
                            </div>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = notifications.filter(notif => notif.id !== n.id && notif !== n);
                                setNotifications(updated);
                                localStorage.setItem('portal_rh_notifications', JSON.stringify(updated));
                              }}
                              className="text-slate-300 hover:text-rose-500 transition-colors p-1"
                              title="Eliminar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-700">{user?.name || 'Administrador RH'}</div>
                <div className="text-[11px] text-slate-400">Vintar RH</div>
              </div>
              <img 
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Admin RH')}&background=3b82f6&color=fff&bold=true`}
                alt={user?.name || 'Profile'} 
                className="w-8 h-8 rounded-full ring-2 ring-white shadow-xs"
              />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 relative">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
