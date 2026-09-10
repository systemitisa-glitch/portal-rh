import { useState } from 'react';
import { 
  Building2, 
  Scale, 
  Clock, 
  Calendar, 
  Database, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  Sliders
} from 'lucide-react';
import { 
  type CompanyConfig, 
  initialCompanyConfig, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveConfig } from '../services/api';

export default function Settings() {
  const [config, setConfig] = useState<CompanyConfig>(() =>
    getStoredData('config', initialCompanyConfig)
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveStoredData('config', config);
    showToast('Parámetros guardados localmente. Sincronizando con Sheets...');
    syncSaveConfig(config).then((res) => {
      if (res.ok) showToast('Configuración guardada en Google Sheets con éxito.');
    });
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setTestResult(null);

    const envUrl = import.meta.env.VITE_APPS_SCRIPT_URL || '';
    const url = (config.appsScriptUrl || envUrl).trim();

    if (!url || url.includes('AQUÍ_VA_TU_URL')) {
      setTimeout(() => {
        setTestingConnection(false);
        setTestResult({
          ok: false,
          message: 'URL no configurada. Por favor introduce la URL del Web App de Google Apps Script.'
        });
      }, 500);
      return;
    }

    try {
      const testUrl = url.includes('?') ? url : `${url}?action=getEmployees`;
      const response = await fetch(testUrl, {
        method: 'GET',
        redirect: 'follow'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setTestResult({
        ok: true,
        message: '¡Conexión exitosa con Google Apps Script y Google Sheets! Los datos de empleados se reciben correctamente.'
      });
    } catch (err: any) {
      const isCorsOrFetch = err.message?.includes('Failed to fetch') || err.name === 'TypeError';
      setTestResult({
        ok: false,
        message: isCorsOrFetch
          ? 'Error "Failed to fetch": Google Apps Script redirigió a la pantalla de login porque el acceso está restringido. En Apps Script debes configurar "Quién tiene acceso" como "Cualquier persona" (Anyone).'
          : `Error al contactar Google Sheets: ${err.message}`
      });
    } finally {
      setTestingConnection(false);
    }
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
            <h2 className="text-2xl font-bold text-slate-800">Configuración del Portal y Parámetros</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
              Versión 1.0 ITISA
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">Definición de parámetros laborales legales (LFT, UMA, Salarios), turnos y enlace a Google Sheets.</p>
        </div>

        <button onClick={handleSave} className="btn-primary">
          <Save className="w-4 h-4 mr-2" />
          Guardar Cambios
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Empresa */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Datos Patronales de la Empresa
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Razón Social
              </label>
              <input
                type="text"
                value={config.companyName}
                onChange={(e) => setConfig({ ...config, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                RFC Patronal
              </label>
              <input
                type="text"
                value={config.rfc}
                onChange={(e) => setConfig({ ...config, rfc: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Registro Patronal IMSS
              </label>
              <input
                type="text"
                value={config.imssEmployerId}
                onChange={(e) => setConfig({ ...config, imssEmployerId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Domicilio Fiscal / Planta Matriz
              </label>
              <input
                type="text"
                value={config.address}
                onChange={(e) => setConfig({ ...config, address: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                required
              />
            </div>
          </div>
        </div>

        {/* Section 2: Parámetros Legales Laborales */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Scale className="w-5 h-5 text-primary" />
            Parámetros Legales y Salarios Mínimos (LFT)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Salario Mínimo General ($ MXN)
              </label>
              <input
                type="number"
                step="0.01"
                value={config.generalMinWage}
                onChange={(e) => setConfig({ ...config, generalMinWage: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Zona Centro / Sur de la República</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Salario Frontera Norte ($ MXN)
              </label>
              <input
                type="number"
                step="0.01"
                value={config.borderMinWage}
                onChange={(e) => setConfig({ ...config, borderMinWage: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Zona Libre de la Frontera Norte</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Valor Diario de la UMA ($ MXN)
              </label>
              <input
                type="number"
                step="0.01"
                value={config.umaValue}
                onChange={(e) => setConfig({ ...config, umaValue: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Unidad de Medida y Actualización</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                % Prima Vacacional Mínima
              </label>
              <input
                type="number"
                step="0.05"
                value={config.vacationPremiumRate * 100}
                onChange={(e) => setConfig({ ...config, vacationPremiumRate: (parseFloat(e.target.value) || 25) / 100 })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">25% mínimo legal por Art. 80 LFT</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Días Mínimos de Aguinaldo
              </label>
              <input
                type="number"
                value={config.minChristmasBonusDays}
                onChange={(e) => setConfig({ ...config, minChristmasBonusDays: parseInt(e.target.value) || 15 })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">15 días de salario mínimo por LFT</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Tolerancia de Entrada (minutos)
              </label>
              <input
                type="number"
                value={config.checkInToleranceMins}
                onChange={(e) => setConfig({ ...config, checkInToleranceMins: parseInt(e.target.value) || 10 })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Margen antes de considerarse retardo</span>
            </div>
          </div>
        </div>

        {/* Section 3: Turnos de Planta */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Catálogo de Turnos Operativos
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {config.shifts.map((shift, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200/60 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 text-sm">{shift.name}</span>
                  <span className="text-[10px] uppercase font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                    Activo
                  </span>
                </div>
                <div className="text-xs text-slate-600 font-mono">
                  {shift.start} a {shift.end}
                </div>
                <div className="text-xs text-slate-500">
                  Comida / Receso: <span className="font-medium text-slate-700">{shift.breakMins} min</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Google Sheets & Apps Script Sync */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex justify-between items-start">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" />
              Sincronización con Google Sheets / Apps Script
            </h3>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              API REST Activa
            </span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            El sistema se conecta a Google Apps Script para sincronizar las checadas, expedientes y registros directamente con la hoja de cálculo corporativa de ITISA.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
              URL del Despliegue de Apps Script (Web App Exec)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                value={config.appsScriptUrl}
                onChange={(e) => setConfig({ ...config, appsScriptUrl: e.target.value })}
                className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingConnection}
                className="btn-outline whitespace-nowrap flex items-center justify-center"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${testingConnection ? 'animate-spin' : ''}`} />
                Probar Conexión
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-slate-400">URL del archivo .env:</span>
              <button
                type="button"
                onClick={() => {
                  const envUrl = import.meta.env.VITE_APPS_SCRIPT_URL || '';
                  setConfig({ ...config, appsScriptUrl: envUrl });
                  showToast('URL de .env cargada en el campo.');
                }}
                className="text-primary hover:underline font-medium"
              >
                Cargar URL desde .env
              </button>
            </div>
          </div>

          {testResult && (
            <div className={`p-4 rounded-xl text-xs flex items-start gap-3 border ${
              testResult.ok 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              {testResult.ok ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="leading-relaxed">
                <strong>{testResult.ok ? 'Conexión Correcta: ' : 'Aviso de Conexión: '}</strong>
                {testResult.message}
              </div>
            </div>
          )}

          {/* Guía rápida para solucionar Failed to Fetch */}
          <div className="p-4 bg-slate-50/90 rounded-xl border border-slate-200 text-xs space-y-2">
            <p className="font-bold text-slate-800 flex items-center gap-1.5">
              <span>💡</span> ¿Por qué ocurre "Failed to fetch" en Google Apps Script?
            </p>
            <p className="text-slate-600 leading-relaxed">
              Google Apps Script requiere que la aplicación web esté desplegada con acceso público para responder a llamadas de navegadores sin pedir contraseña de Google:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-slate-700 font-medium pl-1">
              <li>En el editor de Apps Script, ve al botón azul <strong>Implementar (Deploy)</strong> &gt; <strong>Administrar implementaciones</strong>.</li>
              <li>Haz clic en el ícono del lápiz (Editar) o crea una <strong>Nueva versión</strong>.</li>
              <li>En el campo <strong>Quién tiene acceso (Who has access)</strong>, selecciona obligatoriamente: <strong>Cualquier persona (Anyone)</strong>.</li>
              <li>En <strong>Ejecutar como (Execute as)</strong>, selecciona: <strong>Yo (tu cuenta de correo)</strong>.</li>
              <li>Guarda los cambios y copia la URL que termina en <code>/exec</code>.</li>
            </ol>
          </div>
        </div>

        {/* Section 5: Días Festivos Oficiales */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Calendario de Días Festivos Oficiales LFT (2026)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {config.holidays.map((h, i) => (
              <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200/50">
                <p className="font-mono text-xs font-bold text-primary">{h.date}</p>
                <p className="text-xs font-medium text-slate-700 mt-1">{h.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="submit" className="btn-primary">
            <Save className="w-4 h-4 mr-2" />
            Guardar Configuración
          </button>
        </div>
      </form>
    </div>
  );
}
