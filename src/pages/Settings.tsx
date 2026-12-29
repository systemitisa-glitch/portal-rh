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
  Sliders,
  Gift,
  X,
  Plus
} from 'lucide-react';
import { 
  type CompanyConfig, 
  initialCompanyConfig,
  type Employee,
  initialEmployees,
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

  const [activeTab, setActiveTab] = useState('empresa');

  // Employee data for shift assignments
  const [employees, setEmployees] = useState<Employee[]>(() =>
    getStoredData('employees', initialEmployees)
  );
  const [shiftModalOpen, setShiftModalOpen] = useState<string | null>(null);

  // Custom Benefits Modal State
  const [benefitModalOpen, setBenefitModalOpen] = useState(false);
  const [editingBenefit, setEditingBenefit] = useState<any>(null);
  
  // Handlers for Shift Modal
  const handleAssignShift = (shiftName: string) => {
    setShiftModalOpen(shiftName);
  };

  const toggleEmployeeShift = (empId: string, shiftName: string) => {
    setEmployees(prev => prev.map(emp => {
      if (emp.id === empId) {
        // Si ya tiene este turno, lo quitamos (lo dejamos sin turno o "No Asignado"). 
        // Si no lo tiene, se lo asignamos.
        return { ...emp, shift: emp.shift === shiftName ? 'No Asignado' : shiftName };
      }
      return emp;
    }));
  };

  const closeShiftModal = () => {
    saveStoredData('employees', employees); // Save changes when modal closes
    setShiftModalOpen(null);
    showToast('Asignaciones de turno guardadas.');
  };

  const TABS = [
    { id: 'empresa', label: 'Datos Empresa', icon: Building2 },
    { id: 'parametros', label: 'Parámetros LFT', icon: Scale },
    { id: 'turnos', label: 'Turnos', icon: Clock },
    { id: 'sistema', label: 'Sistema / API', icon: Database },
    { id: 'festivos', label: 'Días Festivos', icon: Calendar },
    { id: 'prestaciones', label: 'Prestaciones Extra', icon: Gift },
  ];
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

      {/* Premium Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-blue-900 to-indigo-800 p-6 rounded-2xl shadow-lg text-white">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black tracking-tight">Configuración del Portal y Parámetros</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30 backdrop-blur-sm">
              Versión 1.0 ITISA
            </span>
          </div>
          <p className="text-sm text-blue-100 mt-1.5 opacity-90 font-medium">Definición de parámetros laborales legales (LFT, UMA, Salarios), turnos y enlace a Google Sheets.</p>
        </div>

        <button onClick={handleSave} className="flex items-center gap-2 px-5 py-2.5 bg-white text-blue-900 hover:bg-blue-50 font-bold rounded-xl transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5">
          <Save className="w-4 h-4" />
          Guardar Cambios
        </button>
      </div>



      <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-6 items-start">
        
        {/* Menú Lateral */}
        <div className="w-full md:w-64 shrink-0 flex flex-col gap-1 bg-white p-3 rounded-2xl shadow-sm border border-slate-200/60">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Contenido Principal */}
        <div className="flex-1 space-y-6 w-full min-w-0">

        {/* Section 1: Empresa */}
        {activeTab === 'empresa' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 space-y-5 hover:shadow-md transition-shadow animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Datos Patronales de la Empresa</h3>
          </div>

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
        )}

        {/* Section 2: Parámetros Legales Laborales */}
        {activeTab === 'parametros' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 space-y-5 hover:shadow-md transition-shadow animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Scale className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Parámetros Legales y Salarios Mínimos (LFT)</h3>
          </div>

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

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                Jornada Semanal LFT (Transición 2027)
              </label>
              <select
                defaultValue={localStorage.getItem('lft_weekly_hours') || '40'}
                onChange={(e) => localStorage.setItem('lft_weekly_hours', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
              >
                <option value="48">48 horas / semana (Esquema tradicional)</option>
                <option value="46">46 horas / semana (Transición)</option>
                <option value="44">44 horas / semana (Transición)</option>
                <option value="42">42 horas / semana (Transición)</option>
                <option value="40">40 horas / semana (Reforma LFT 2027)</option>
              </select>
              <span className="text-[11px] text-slate-400 mt-1 block">Base semanal para cálculo de horas ordinarias vs. extras</span>
            </div>
          </div>
        </div>
        )}

        {/* Section 3: Turnos de Planta */}
        {activeTab === 'turnos' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 space-y-5 hover:shadow-md transition-shadow animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Catálogo de Turnos Operativos</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.shifts.map((shift, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200/60 space-y-3 relative group">
                <button
                  type="button"
                  onClick={() => {
                    const newShifts = [...config.shifts];
                    newShifts.splice(idx, 1);
                    setConfig({ ...config, shifts: newShifts });
                  }}
                  className="absolute top-3 right-3 text-slate-400 hover:text-red-500 bg-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity shadow-sm border border-slate-200"
                  title="Eliminar turno"
                >
                  <X className="w-4 h-4" />
                </button>
                
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={shift.name}
                    onChange={(e) => {
                      const newShifts = [...config.shifts];
                      newShifts[idx].name = e.target.value;
                      setConfig({ ...config, shifts: newShifts });
                    }}
                    className="flex-1 font-bold text-slate-800 text-sm bg-transparent border-b border-dashed border-slate-300 focus:border-blue-500 focus:outline-none focus:bg-white px-1 py-0.5 rounded-sm"
                    placeholder="Nombre del turno"
                  />
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={shift.isActive !== false}
                      onChange={(e) => {
                        const newShifts = [...config.shifts];
                        newShifts[idx].isActive = e.target.checked;
                        setConfig({ ...config, shifts: newShifts });
                      }}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className={shift.isActive !== false ? 'text-blue-700' : 'text-slate-400'}>
                      {shift.isActive !== false ? 'Activo' : 'Inactivo'}
                    </span>
                  </label>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-500 mb-1">Entrada</label>
                    <input
                      type="time"
                      value={shift.start}
                      onChange={(e) => {
                        const newShifts = [...config.shifts];
                        newShifts[idx].start = e.target.value;
                        setConfig({ ...config, shifts: newShifts });
                      }}
                      className="w-full bg-white border border-slate-200 rounded px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Salida</label>
                    <input
                      type="time"
                      value={shift.end}
                      onChange={(e) => {
                        const newShifts = [...config.shifts];
                        newShifts[idx].end = e.target.value;
                        setConfig({ ...config, shifts: newShifts });
                      }}
                      className="w-full bg-white border border-slate-200 rounded px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-slate-500 mb-1">Receso (minutos)</label>
                    <input
                      type="number"
                      value={shift.breakMins}
                      onChange={(e) => {
                        const newShifts = [...config.shifts];
                        newShifts[idx].breakMins = parseInt(e.target.value) || 0;
                        setConfig({ ...config, shifts: newShifts });
                      }}
                      className="w-full bg-white border border-slate-200 rounded px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">
                    {employees.filter(e => e.shift === shift.name).length} asignados
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAssignShift(shift.name)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-md transition-colors"
                  >
                    Asignar Colaboradores
                  </button>
                </div>
              </div>
            ))}
            
            <button
              type="button"
              onClick={() => {
                setConfig({
                  ...config,
                  shifts: [...config.shifts, { name: 'Nuevo Turno', start: '09:00', end: '18:00', breakMins: 60, isActive: true }]
                });
              }}
              className="flex flex-col items-center justify-center gap-2 p-4 bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-colors h-full min-h-[160px]"
            >
              <Plus className="w-6 h-6" />
              <span className="text-sm font-semibold">Añadir Turno</span>
            </button>
          </div>
        </div>
        )}

        {/* Section 4: Google Sheets & Apps Script Sync */}
        {activeTab === 'sistema' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 space-y-5 hover:shadow-md transition-shadow animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                <Database className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Sincronización con Google Sheets / Apps Script</h3>
            </div>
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
        )}

        {/* Section 5: Días Festivos Oficiales */}
        {activeTab === 'festivos' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 space-y-5 hover:shadow-md transition-shadow animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Calendario de Días Festivos Oficiales LFT (2026)</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {config.holidays.map((h, i) => (
              <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200/50 relative group flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const newHolidays = [...config.holidays];
                    newHolidays.splice(i, 1);
                    setConfig({ ...config, holidays: newHolidays });
                  }}
                  className="absolute top-2 right-2 text-slate-400 hover:text-red-500 bg-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity shadow-sm border border-slate-200 z-10"
                  title="Eliminar festivo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <input
                  type="date"
                  value={h.date}
                  onChange={(e) => {
                    const newHolidays = [...config.holidays];
                    newHolidays[i].date = e.target.value;
                    setConfig({ ...config, holidays: newHolidays });
                  }}
                  className="font-mono text-sm font-bold text-primary bg-transparent border-b border-dashed border-slate-300 focus:border-blue-500 focus:outline-none focus:bg-white px-1 py-0.5 rounded-sm"
                />
                <input
                  type="text"
                  value={h.description}
                  onChange={(e) => {
                    const newHolidays = [...config.holidays];
                    newHolidays[i].description = e.target.value;
                    setConfig({ ...config, holidays: newHolidays });
                  }}
                  className="text-sm font-medium text-slate-700 bg-transparent border-b border-dashed border-slate-300 focus:border-blue-500 focus:outline-none focus:bg-white px-1 py-0.5 rounded-sm"
                  placeholder="Descripción del festivo"
                />
              </div>
            ))}
            
            <button
              type="button"
              onClick={() => {
                setConfig({
                  ...config,
                  holidays: [...config.holidays, { date: new Date().toISOString().split('T')[0], description: 'Nuevo Festivo' }]
                });
              }}
              className="flex flex-col items-center justify-center gap-2 p-3 bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-purple-400 hover:text-purple-500 transition-colors min-h-[90px]"
            >
              <Plus className="w-5 h-5" />
              <span className="text-sm font-semibold">Añadir Festivo</span>
            </button>
          </div>
        </div>
        )}

        {/* Section 6: Prestaciones Personalizadas */}
        {activeTab === 'prestaciones' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60 space-y-5 hover:shadow-md transition-shadow animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                <Gift className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Catálogo de Prestaciones Extra</h3>
            </div>
            <button 
              type="button"
              onClick={() => {
                setEditingBenefit({
                  id: `B-${Date.now()}`,
                  name: '',
                  type: 'Dias',
                  frequency: 'Anual',
                  amount: 0,
                  startDate: '',
                  endDate: ''
                });
                setBenefitModalOpen(true);
              }}
              className="btn-outline text-xs px-3 py-1.5"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Agregar Prestación
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(config.customBenefits || []).map((b) => (
              <div key={b.id} className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100 flex flex-col relative group cursor-pointer hover:border-indigo-300 transition-colors"
                onClick={() => {
                  setEditingBenefit(b);
                  setBenefitModalOpen(true);
                }}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-bold text-indigo-900 pr-6">{b.name}</span>
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`¿Eliminar la prestación ${b.name}?`)) {
                        setConfig({
                          ...config,
                          customBenefits: config.customBenefits.filter(x => x.id !== b.id)
                        });
                      }
                    }}
                    className="absolute top-3 right-3 p-1.5 text-indigo-400 hover:text-red-500 hover:bg-white rounded-lg transition-colors opacity-0 group-hover:opacity-100 shadow-sm border border-transparent hover:border-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tipo:</span>
                    <span className="font-semibold">{b.type || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Cantidad:</span>
                    <span className="font-semibold">{b.amount || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Frecuencia:</span>
                    <span className="font-semibold">{b.frequency || 'N/A'}</span>
                  </div>
                  {(b.startDate || b.endDate) && (
                    <div className="flex justify-between pt-1 border-t border-indigo-100 mt-1">
                      <span className="text-slate-400">Vigencia:</span>
                      <span className="font-semibold">{b.startDate || '-'} a {b.endDate || '-'}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {(!config.customBenefits || config.customBenefits.length === 0) && (
              <div className="col-span-full py-8 text-center text-slate-400 text-sm border-2 border-dashed border-slate-200 rounded-xl">
                No hay prestaciones extra configuradas.
              </div>
            )}
          </div>
        </div>
        )}

        </div>
      </form>

      {/* Modal for Assigning Shift to Employees */}
      {shiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-500" />
                Asignar Turno: {shiftModalOpen}
              </h3>
              <button onClick={closeShiftModal} className="p-1 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto space-y-2">
              <p className="text-xs text-slate-500 mb-3">
                Selecciona los colaboradores que estarán en este turno.
              </p>
              {employees.filter(e => e.status === 'Activo').map(emp => {
                const isAssigned = emp.shift === shiftModalOpen;
                return (
                  <label key={emp.id} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-colors ${
                    isAssigned ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}>
                    <input 
                      type="checkbox"
                      checked={isAssigned}
                      onChange={() => toggleEmployeeShift(emp.id, shiftModalOpen)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{emp.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{emp.department} • {emp.role}</p>
                    </div>
                  </label>
                );
              })}
            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button onClick={closeShiftModal} className="btn-primary w-full justify-center">
                <CheckCircle2 className="w-4 h-4 mr-2" /> Listo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Custom Benefits */}
      {benefitModalOpen && editingBenefit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Gift className="w-5 h-5 text-rose-500" />
                Configurar Prestación
              </h3>
              <button onClick={() => setBenefitModalOpen(false)} className="p-1 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Nombre de la prestación
                </label>
                <input
                  type="text"
                  value={editingBenefit.name}
                  onChange={(e) => setEditingBenefit({...editingBenefit, name: e.target.value})}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  placeholder="Ej. Apoyo de Lentes"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Tipo
                  </label>
                  <select
                    value={editingBenefit.type}
                    onChange={(e) => setEditingBenefit({...editingBenefit, type: e.target.value})}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  >
                    <option value="Dias">Días Libres</option>
                    <option value="Horas">Horas</option>
                    <option value="Monto">Monto Económico</option>
                    <option value="Evento">Evento / Especie</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    value={editingBenefit.amount}
                    onChange={(e) => setEditingBenefit({...editingBenefit, amount: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    placeholder="Ej. 24"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Frecuencia de otorgamiento
                </label>
                <select
                  value={editingBenefit.frequency}
                  onChange={(e) => setEditingBenefit({...editingBenefit, frequency: e.target.value})}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                >
                  <option value="Anual">Anual</option>
                  <option value="Mensual">Mensual</option>
                  <option value="Única vez">Única vez</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Fecha Inicio (Opcional)
                  </label>
                  <input
                    type="date"
                    value={editingBenefit.startDate || ''}
                    onChange={(e) => setEditingBenefit({...editingBenefit, startDate: e.target.value})}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Fecha Fin (Opcional)
                  </label>
                  <input
                    type="date"
                    value={editingBenefit.endDate || ''}
                    onChange={(e) => setEditingBenefit({...editingBenefit, endDate: e.target.value})}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={() => setBenefitModalOpen(false)} 
                className="btn-outline px-4 py-2"
              >
                Cancelar
              </button>
              <button 
                type="button" 
                onClick={() => {
                  if (!editingBenefit.name.trim()) return;
                  const newBenefits = [...(config.customBenefits || [])];
                  const existingIdx = newBenefits.findIndex(b => b.id === editingBenefit.id);
                  if (existingIdx >= 0) {
                    newBenefits[existingIdx] = editingBenefit;
                  } else {
                    newBenefits.push(editingBenefit);
                  }
                  setConfig({ ...config, customBenefits: newBenefits });
                  setBenefitModalOpen(false);
                }} 
                className="btn-primary px-4 py-2"
              >
                <Save className="w-4 h-4 mr-2" /> Guardar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
