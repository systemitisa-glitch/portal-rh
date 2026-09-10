import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { 
  Users, 
  LayoutDashboard, 
  Clock, 
  Calendar, 
  FileText, 
  Settings,
  LogOut,
  Bell,
  Palmtree,
  Calculator,
  Timer,
  Mic,
  MicOff
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Expedientes', href: '/empleados', icon: Users },
  { name: 'Asistencia y Checador', href: '/asistencia', icon: Clock },
  { name: 'Incidencias y Permisos', href: '/incidencias', icon: Calendar },
  { name: 'Tiempo Extraordinario', href: '/horas-extras', icon: Timer },
  { name: 'Prenómina LFT', href: '/prenomina', icon: FileText },
  { name: 'Vacaciones Dignas', href: '/vacaciones', icon: Palmtree },
  { name: 'Finiquitos y Bajas', href: '/bajas', icon: Calculator },
  { name: 'Configuración', href: '/configuracion', icon: Settings, alias: '/configuraciones' },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (isListening) alert("Tu navegador no soporta el reconocimiento de voz.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'es-MX';
    recognition.continuous = true;
    recognition.interimResults = true; // Cambiado a true para detectar mientras hablas

    recognition.onstart = () => console.log('🎤 Micrófono encendido y escuchando...');

    recognition.onresult = (event: any) => {
      // Leer todos los resultados disponibles (intermedios y finales)
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        console.log('🗣️ Voz detectada:', transcript);

        if (
          transcript.includes('abrir checador') || 
          transcript.includes('abrir kiosco') || 
          transcript.includes('abrir reloj') ||
          transcript.includes('checar')
        ) {
          setIsListening(false);
          navigate('/reloj');
          break;
        }
      }
    };

    recognition.onerror = (event: any) => {
       console.log('🎤 Error de voz:', event.error);
       if (event.error === 'not-allowed' || event.error === 'audio-capture') {
         setIsListening(false);
         alert("Permiso de micrófono denegado o no hay micrófono conectado.");
       }
    };

    recognition.onend = () => {
       console.log('🎤 Micrófono apagado o pausado automáticamente.');
       if (isListening) {
         try { recognition.start(); } catch(e) {}
       }
    };

    if (isListening) {
      try { recognition.start(); } catch(e) {}
    } else {
      recognition.stop();
    }

    return () => {
      recognition.stop();
    };
  }, [isListening, navigate]);

  const currentNav = navigation.find(
    n => n.href === location.pathname || (n.alias && location.pathname.startsWith(n.alias)) || (n.href !== '/' && location.pathname.startsWith(n.href))
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 glass border-r border-slate-200/60 flex flex-col hidden md:flex shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-slate-200/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
              <span className="text-white font-black text-lg tracking-tight">RH</span>
            </div>
            <div>
              <span className="text-base font-bold text-slate-800 tracking-tight block leading-none">Portal Nexus</span>
              <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">ITISA Planta</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Módulos de Gestión
          </div>
          {navigation.map((item) => {
            const isActive = 
              location.pathname === item.href || 
              (item.alias && location.pathname.startsWith(item.alias)) ||
              (item.href !== '/' && location.pathname.startsWith(item.href));

            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-xs font-medium ${
                  isActive 
                    ? 'bg-primary/10 text-primary font-semibold shadow-xs' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200/50">
          <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60 mb-2">
            <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
              <span className="font-semibold text-slate-700">Empresa ITISA</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
            <p className="text-[10px] text-slate-400">Normativa LFT & IMSS 2026</p>
          </div>
          <button 
            type="button"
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
        <header className="h-16 glass border-b border-slate-200/50 flex items-center justify-between px-6 lg:px-8 shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="md:hidden flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-xs">
                RH
              </div>
            </div>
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

            <button 
              onClick={() => setIsListening(!isListening)}
              className={`p-2 rounded-full transition-colors relative ${isListening ? 'text-red-500 bg-red-50 animate-pulse' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
              title={isListening ? 'Asistente de Voz Activo (Di "Abrir checador")' : 'Activar Asistente de Voz'}
            >
              {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-700">Administrador RH</div>
                <div className="text-[11px] text-slate-400">ITISA Planta Central</div>
              </div>
              <img 
                src="https://ui-avatars.com/api/?name=Admin+RH&background=3b82f6&color=fff&bold=true" 
                alt="Profile" 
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
