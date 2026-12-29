import React, { useState, useEffect } from 'react';
import { Award, Plus, CheckCircle2, AlertTriangle, FileDown, Trash2 } from 'lucide-react';
import { getStoredData, saveStoredData, initialEmployees, type Employee } from '../data/mockData';
import { syncSaveTraining, fetchFromAppsScript } from '../services/api';

interface TrainingRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  courseName: string;
  thematicArea: string;
  dc3Folio: string;
  hours: number;
  startDate: string;
  completionDate: string;
  expiryDate: string;
  instructor: string;
  stpsRegistry: string;
}

export default function Training() {
  const [employees] = useState<Employee[]>(() => getStoredData('employees', initialEmployees));
  const [records, setRecords] = useState<TrainingRecord[]>(() => getStoredData('training_dc3', []));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    courseName: '',
    thematicArea: '6000 - Seguridad',
    dc3Folio: '',
    hours: 8,
    startDate: new Date().toISOString().split('T')[0],
    completionDate: new Date().toISOString().split('T')[0],
    expiryDate: '',
    instructor: 'Agente Capacitador Externo STPS',
    stpsRegistry: '',
  });

  useEffect(() => {
    saveStoredData('training_dc3', records);
  }, [records]);

  useEffect(() => {
    fetchFromAppsScript('getTrainings').then((rows) => {
      if (!rows || rows.length === 0) return;
      const mapped: TrainingRecord[] = rows.map((r: any) => ({
        id: String(r.id || `DC3-${Date.now()}`),
        employeeId: String(r.empleado_id || ''),
        employeeName: String(r.nombre || ''),
        courseName: String(r.curso || ''),
        thematicArea: String(r.area_tematica || '6000 - Seguridad'),
        dc3Folio: String(r.folio_dc3 || ''),
        hours: Number(r.horas) || 8,
        startDate: String(r.fecha_inicio || r.fecha_termino || ''),
        completionDate: String(r.fecha_termino || ''),
        expiryDate: r.vigencia && r.vigencia !== 'Permanente' ? String(r.vigencia) : '',
        instructor: String(r.instructor || ''),
        stpsRegistry: String(r.registro_stps || 'N/A'),
      }));
      setRecords(mapped);
    });
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((item) => item.id === form.employeeId);
    if (!emp || !form.courseName) return;

    const newRec: TrainingRecord = {
      id: `DC3-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      courseName: form.courseName,
      thematicArea: form.thematicArea,
      dc3Folio: form.dc3Folio || `STPS-${Math.floor(100000 + Math.random() * 900000)}`,
      hours: Number(form.hours) || 8,
      startDate: form.startDate,
      completionDate: form.completionDate,
      expiryDate: form.expiryDate,
      instructor: form.instructor,
      stpsRegistry: form.stpsRegistry || 'N/A',
    };
    setRecords([newRec, ...records]);
    syncSaveTraining(newRec).catch(console.error);
    setShowForm(false);
    setForm({ ...form, courseName: '', dc3Folio: '', expiryDate: '', stpsRegistry: '' });
  };

  const handleDelete = (id: string) => {
    setRecords(records.filter((r) => r.id !== id));
  };

  const handleExportCSV = () => {
    const headers = ['Folio_DC3', 'EmpleadoID', 'Colaborador', 'Curso', 'Area_Tematica', 'Horas', 'FechaInicio', 'FechaTermino', 'Vigencia', 'Instructor', 'Registro_STPS'];
    const rows = records.map((r) => [
      r.dc3Folio, r.employeeId, `"${r.employeeName}"`, `"${r.courseName}"`, `"${r.thematicArea || ''}"`, r.hours, r.startDate || '', r.completionDate, r.expiryDate || 'Permanente', `"${r.instructor}"`, `"${r.stpsRegistry || ''}"`
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `constancias_dc3_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Capacitación y Cumplimiento STPS (DC-3)</h2>
          <p className="text-sm text-slate-500 mt-1">Control de constancias de habilidades laborales y vigencias obligatorias</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCSV} className="btn-outline">
            <FileDown className="w-4 h-4 mr-2" /> Exportar DC-3
          </button>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary bg-indigo-600 hover:bg-indigo-700">
            <Plus className="w-4 h-4 mr-2" /> Registrar Constancia
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="glass-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Colaborador</label>
            <select
              required
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="">Seleccionar...</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name} ({e.id})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre del Curso / Habilidad</label>
            <input
              required
              type="text"
              placeholder="Ej. Seguridad en Montacargas / LOTO"
              value={form.courseName}
              onChange={(e) => setForm({ ...form, courseName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Área Temática STPS</label>
            <select
              value={form.thematicArea}
              onChange={(e) => setForm({ ...form, thematicArea: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="6000 - Seguridad">6000 - Seguridad</option>
              <option value="1000 - Producción">1000 - Producción general</option>
              <option value="3000 - Administración">3000 - Administración / RH</option>
              <option value="5000 - Mantenimiento">5000 - Mantenimiento y reparación</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Folio DC-3</label>
            <input
              type="text"
              placeholder="Opcional (se autogenera)"
              value={form.dc3Folio}
              onChange={(e) => setForm({ ...form, dc3Folio: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Duración (horas)</label>
            <input
              type="number"
              min={1}
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha de Inicio</label>
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha de Término</label>
            <input
              type="date"
              required
              value={form.completionDate}
              onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Vigencia (Opcional)</label>
            <input
              type="date"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Instructor / Agente Capacitador</label>
            <input
              type="text"
              required
              value={form.instructor}
              onChange={(e) => setForm({ ...form, instructor: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Registro STPS del Instructor</label>
            <input
              type="text"
              placeholder="Ej. STPS-ACE-12345"
              value={form.stpsRegistry}
              onChange={(e) => setForm({ ...form, stpsRegistry: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancelar</button>
            <button type="submit" className="btn-primary bg-indigo-600 hover:bg-indigo-700">Guardar DC-3</button>
          </div>
        </form>
      )}

      <div className="glass-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="p-4">Folio DC-3</th>
              <th className="p-4">Colaborador</th>
              <th className="p-4">Curso / Área</th>
              <th className="p-4">Horas</th>
              <th className="p-4">Vigencia</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  No hay constancias DC-3 registradas aún.
                </td>
              </tr>
            ) : (
              records.map((r) => {
                const expired = Boolean(r.expiryDate && r.expiryDate < today);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="p-4 font-mono text-xs font-semibold text-indigo-700">{r.dc3Folio}</td>
                    <td className="p-4 font-medium text-slate-900">{r.employeeName}</td>
                    <td className="p-4 text-slate-700">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{r.courseName}</span>
                      </div>
                      <span className="text-xs text-slate-400">{r.thematicArea || 'General'} · {r.instructor}</span>
                    </td>
                    <td className="p-4 text-slate-600">{r.hours} hrs</td>
                    <td className="p-4">
                      {expired ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                          <AlertTriangle className="w-3 h-3" /> Vencida ({r.expiryDate})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> {r.expiryDate ? `Vigente (${r.expiryDate})` : 'Permanente'}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <button onClick={() => handleDelete(r.id)} className="text-slate-400 hover:text-rose-600 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
