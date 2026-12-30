import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Shield, User, KeyRound, ArrowRight, ArrowLeft, ScanFace } from 'lucide-react';

const SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL as string;
const ADMIN_PASS_LOCAL = 'itisa2026';

export default function Login() {
  const { login } = useAuth();
  const [mode, setMode] = useState<'choose' | 'admin' | 'colaborador' | 'kiosk' | 'forgot_1' | 'forgot_2'>('choose');
  const [empId, setEmpId] = useState('');
  const [password, setPassword] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [showPassword, setShowPassword] = useState(false);
  const [ticket, setTicket] = useState('');
  const [curp, setCurp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      if (SCRIPT_URL && !SCRIPT_URL.includes('AQUI')) {
        const res = await fetch(`${SCRIPT_URL}?action=login`, {
          method: 'POST',
          redirect: 'follow',
          body: JSON.stringify({ action: 'login', empId: empId || 'ADMIN', password: adminPass })
        });
        const data = await res.json();
        if (data.ok) {
          const sheetRole = String(data.rol || '').toLowerCase();
          if (sheetRole === 'kiosk' || sheetRole === 'checador') {
            login({ role: 'kiosk', employeeId: data.empleado_id || empId, name: data.nombre || 'Checador' });
            return;
          }
          login({ role: 'admin', employeeId: data.empleado_id || 'ADMIN', name: data.nombre || 'Administrador RH' });
          return;
        }
      }
      if (adminPass === ADMIN_PASS_LOCAL || adminPass === 'admin') {
        login({ role: 'admin', employeeId: 'ADMIN', name: 'Administrador RH' });
      } else { setError('Contraseña incorrecta.'); }
    } catch {
      if (adminPass === ADMIN_PASS_LOCAL || adminPass === 'admin') {
        login({ role: 'admin', employeeId: 'ADMIN', name: 'Administrador RH' });
      } else { setError('Error de conexión. Verifica la contraseña.'); }
    } finally { setLoading(false); }
  };

  const handleKioskLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empId.trim() || !password.trim()) { setError('Completa todos los campos.'); return; }
    setLoading(true); setError('');
    try {
      if (SCRIPT_URL && !SCRIPT_URL.includes('AQUI')) {
        const res = await fetch(`${SCRIPT_URL}?action=login`, {
          method: 'POST',
          redirect: 'follow',
          body: JSON.stringify({ action: 'login', empId: empId.trim(), password })
        });
        const data = await res.json();
        if (data.ok) {
          login({ role: 'kiosk', employeeId: data.empleado_id || empId.trim(), name: data.nombre || 'Checador' });
          return;
        }
        setError(data.error || 'Credenciales incorrectas.');
      } else {
        setError('Sin conexión con Google Sheets.');
      }
    } catch {
      setError('Error de conexión con el servidor.');
    } finally { setLoading(false); }
  };

  const handleColabLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empId.trim() || !password.trim()) { setError('Completa todos los campos.'); return; }
    setLoading(true); setError('');
    try {
      if (SCRIPT_URL && !SCRIPT_URL.includes('AQUI')) {
        const res = await fetch(`${SCRIPT_URL}?action=login`, {
          method: 'POST',
          redirect: 'follow',
          body: JSON.stringify({ action: 'login', empId: empId.trim(), password })
        });
        const data = await res.json();
        if (data.ok) {
          if (data.es_temporal) {
            sessionStorage.setItem('rh_pending_change', JSON.stringify({ empleado_id: data.empleado_id, nombre: data.nombre }));
            login({ role: 'colaborador', employeeId: data.empleado_id, name: data.nombre, esTemporal: true, empleado: data.empleado });
          } else {
            login({ role: 'colaborador', employeeId: data.empleado_id, name: data.nombre, esTemporal: false, empleado: data.empleado });
          }
        } else { setError(data.error || 'Credenciales incorrectas.'); }
      } else { setError('No hay conexión con el servidor.'); }
    } catch { setError('Error de conexión.'); } 
    finally { setLoading(false); }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empId.trim()) { setError('Ingresa tu ID de Empleado.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${SCRIPT_URL}?action=requestPasswordReset`, {
        method: 'POST', body: JSON.stringify({ empId: empId.trim() })
      });
      const data = await res.json();
      if (data.ok) {
        setSuccess(`Ticket generado: ${data.ticket}`);
        setTicket(data.ticket);
        setMode('forgot_2');
      } else { setError(data.error || 'No se pudo generar el ticket.'); }
    } catch { setError('Error de conexión.'); }
    finally { setLoading(false); }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket.trim() || !curp.trim() || !newPassword.trim()) { setError('Completa todos los campos.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${SCRIPT_URL}?action=completePasswordReset`, {
        method: 'POST', body: JSON.stringify({ ticket: ticket.trim(), curp: curp.trim(), newPassword })
      });
      const data = await res.json();
      if (data.ok) {
        setSuccess('Contraseña actualizada correctamente. Ya puedes iniciar sesión.');
        setTimeout(() => { setMode('choose'); setSuccess(''); }, 3000);
      } else { setError(data.error || 'Datos de validación incorrectos.'); }
    } catch { setError('Error de conexión.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#0A192F] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px]"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 shadow-xl shadow-blue-900/50 mb-4">
            <span className="text-white font-black text-2xl tracking-tight">RH</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Portal Nexus ITISA</h1>
          <p className="text-blue-200/60 text-sm mt-1">Sistema de Recursos Humanos</p>
        </div>

        <div className="bg-[#112240] border border-blue-500/20 rounded-3xl p-8 shadow-2xl">
          {success && mode !== 'forgot_2' && <div className="mb-6 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-xl text-center">{success}</div>}

          {mode === 'choose' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white text-center mb-6">¿Cómo deseas ingresar?</h2>
              <button onClick={() => { setMode('admin'); setError(''); setSuccess(''); }} className="w-full group flex items-center gap-4 p-5 rounded-2xl bg-[#1d2d50] border border-blue-500/30 hover:border-blue-400/50 hover:bg-[#23355c] transition-all duration-200 text-left">
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0 group-hover:bg-blue-500/30 transition-colors">
                  <Shield className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <p className="text-white font-semibold">Administrador RH</p>
                  <p className="text-slate-400 text-xs mt-0.5">Acceso completo al sistema</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 ml-auto" />
              </button>

              <button onClick={() => { setMode('colaborador'); setError(''); setSuccess(''); }} className="w-full group flex items-center gap-4 p-5 rounded-2xl bg-[#1a3636] border border-emerald-500/30 hover:border-emerald-400/50 hover:bg-[#1f4242] transition-all duration-200 text-left">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/30 transition-colors">
                  <User className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <p className="text-white font-semibold">Colaborador</p>
                  <p className="text-slate-400 text-xs mt-0.5">Ver mi expediente personal</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 ml-auto" />
              </button>

              <button onClick={() => { setMode('kiosk'); setError(''); setSuccess(''); }} className="w-full group flex items-center gap-4 p-5 rounded-2xl bg-[#1e1b4b] border border-indigo-500/30 hover:border-indigo-400/50 hover:bg-[#272363] transition-all duration-200 text-left">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0 group-hover:bg-indigo-500/30 transition-colors">
                  <ScanFace className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <p className="text-white font-semibold">Checador / Kiosco</p>
                  <p className="text-slate-400 text-xs mt-0.5">Acceso único para checar asistencia</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 ml-auto" />
              </button>
            </div>
          )}

          {mode === 'kiosk' && (
            <form onSubmit={handleKioskLogin} className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <button type="button" onClick={() => { setMode('choose'); setError(''); }} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <h2 className="text-lg font-semibold text-white">Acceso Solo Checador</h2>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Usuario de Checador</label>
                <input type="text" required value={empId} onChange={(e) => setEmpId(e.target.value)} placeholder="Ej. checador" className="w-full px-4 py-3 bg-[#0a192f] border border-indigo-500/20 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Contraseña</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-4 py-3 pr-11 bg-[#0a192f] border border-indigo-500/20 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 text-sm" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                </div>
              </div>
              {error && <p className="text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/25 disabled:opacity-50 text-sm">{loading ? 'Verificando...' : 'Abrir Checador'}</button>
            </form>
          )}

          {mode === 'admin' && (
            <form onSubmit={handleAdminLogin} className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <button type="button" onClick={() => { setMode('choose'); setError(''); }} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <h2 className="text-lg font-semibold text-white">Acceso Administrador</h2>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Usuario</label>
                <input type="text" value={empId} onChange={e => { setEmpId(e.target.value); setError(''); }} placeholder="Usuario administrador" autoFocus className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-blue-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-400/50 transition-all" />
              </div>
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-300 mb-2">Contraseña</label>
                <input type={showPassword ? 'text' : 'password'} value={adminPass} onChange={e => { setAdminPass(e.target.value); setError(''); }} placeholder="••••••••" className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-blue-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-400/50 transition-all" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[34px] p-1 text-slate-400 hover:text-white">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <p className="text-rose-400 text-xs bg-rose-500/10 px-3 py-2 rounded-lg border border-rose-500/20">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-900/50 disabled:opacity-60">
                {loading ? 'Verificando...' : 'Ingresar al Sistema'}
              </button>
            </form>
          )}

          {mode === 'colaborador' && (
            <form onSubmit={handleColabLogin} className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <button type="button" onClick={() => { setMode('choose'); setError(''); }} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <h2 className="text-lg font-semibold text-white">Portal Colaborador</h2>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">ID de Empleado o Correo</label>
                <input type="text" value={empId} onChange={e => { setEmpId(e.target.value); setError(''); }} placeholder="EMP-1001 o tu@itisa.com.mx" autoFocus className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-emerald-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-400/50 transition-all" />
              </div>
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-300 mb-2">Contraseña</label>
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => { setPassword(e.target.value); setError(''); }} placeholder="••••••••" className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-emerald-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-400/50 transition-all" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[34px] p-1 text-slate-400 hover:text-white">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <p className="text-rose-400 text-xs bg-rose-500/10 px-3 py-2 rounded-lg border border-rose-500/20">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-all shadow-lg shadow-emerald-900/50 disabled:opacity-60">
                {loading ? 'Verificando...' : 'Ingresar'}
              </button>
              <button type="button" onClick={() => { setMode('forgot_1'); setError(''); }} className="w-full text-center text-slate-400 text-[11px] hover:text-white transition-colors">
                ¿Olvidaste tu contraseña? Generar un ticket temporal
              </button>
            </form>
          )}

          {mode === 'forgot_1' && (
            <form onSubmit={handleRequestReset} className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <button type="button" onClick={() => { setMode('colaborador'); setError(''); }} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <h2 className="text-lg font-semibold text-white">Recuperar Contraseña</h2>
              </div>
              <p className="text-xs text-slate-400">Ingresa tu ID de Empleado para generar un ticket de recuperación temporal.</p>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">ID de Empleado</label>
                <input type="text" value={empId} onChange={e => { setEmpId(e.target.value); setError(''); }} placeholder="EMP-1001" autoFocus className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-blue-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-400/50 transition-all" />
              </div>
              {error && <p className="text-rose-400 text-xs bg-rose-500/10 px-3 py-2 rounded-lg border border-rose-500/20">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-900/50 disabled:opacity-60 flex items-center justify-center gap-2">
                <KeyRound className="w-4 h-4" /> {loading ? 'Generando...' : 'Generar Ticket'}
              </button>
            </form>
          )}

          {mode === 'forgot_2' && (
            <form onSubmit={handleCompleteReset} className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <button type="button" onClick={() => { setMode('choose'); setError(''); }} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <h2 className="text-lg font-semibold text-white">Validar y Nueva Contraseña</h2>
              </div>
              {success && <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-xl text-center">{success}</div>}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Ticket Temporal</label>
                <input type="text" value={ticket} onChange={e => { setTicket(e.target.value); setError(''); }} placeholder="TCK-XXXX" className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-blue-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-400/50 transition-all" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Validación (CURP)</label>
                <input type="text" value={curp} onChange={e => { setCurp(e.target.value); setError(''); }} placeholder="Ingresa tu CURP completo" className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-blue-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-400/50 transition-all" />
              </div>
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-300 mb-2">Nueva Contraseña</label>
                <input type={showPassword ? 'text' : 'password'} value={newPassword} onChange={e => { setNewPassword(e.target.value); setError(''); }} placeholder="••••••••" className="w-full px-4 py-3 rounded-xl bg-[#0A192F] border border-blue-500/20 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-400/50 transition-all" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[34px] p-1 text-slate-400 hover:text-white">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <p className="text-rose-400 text-xs bg-rose-500/10 px-3 py-2 rounded-lg border border-rose-500/20">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-900/50 disabled:opacity-60">
                {loading ? 'Guardando...' : 'Crear Nueva Contraseña'}
              </button>
            </form>
          )}

        </div>
        <p className="text-center text-blue-200/40 text-xs mt-6">ITISA Portal RH © 2026 · Normativa LFT & IMSS</p>
      </div>
    </div>
  );
}

