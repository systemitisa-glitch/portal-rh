import React, { useState, useEffect } from 'react';
import { ClipboardCheck, Plus, ShieldAlert, CheckCircle2, Trash2 } from 'lucide-react';
import { getStoredData, saveStoredData, initialEmployees, type Employee } from '../data/mockData';
import { syncSaveEvaluation, fetchFromAppsScript } from '../services/api';

interface EvaluationRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'DESEMPENO' | 'NOM035';
  nomGuide: string;
  evaluator: string;
  period: string;
  score: number;
  riskLevel: 'Bajo' | 'Medio' | 'Alto';
  followUpDate: string;
  notes: string;
  date: string;
}

export default function Evaluations() {
  const [employees] = useState<Employee[]>(() => getStoredData('employees', initialEmployees));
  const [records, setRecords] = useState<EvaluationRecord[]>(() => getStoredData('evaluations_nom035', []));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    type: 'DESEMPENO' as 'DESEMPENO' | 'NOM035',
    nomGuide: 'Guía III (Entorno Organizacional)',
    evaluator: 'Recursos Humanos',
    period: '2026-Q4',
    score: 90,
    riskLevel: 'Bajo' as 'Bajo' | 'Medio' | 'Alto',
    followUpDate: '',
    notes: '',
  });

  useEffect(() => {
    saveStoredData('evaluations_nom035', records);
  }, [records]);

  useEffect(() => {
    fetchFromAppsScript('getEvaluations').then((rows) => {
      if (!rows || rows.length === 0) return;
      const mapped: EvaluationRecord[] = rows.map((r: any) => ({
        id: String(r.id || `EV-${Date.now()}`),
        employeeId: String(r.empleado_id || ''),
        employeeName: String(r.nombre || ''),
        type: (r.tipo === 'NOM035' ? 'NOM035' : 'DESEMPENO'),
        nomGuide: String(r.guia || 'Guía III (Entorno Organizacional)'),
        evaluator: String(r.evaluador || 'Recursos Humanos'),
        period: String(r.periodo || ''),
        score: Number(r.puntaje) || 0,
        riskLevel: (r.nivel_riesgo === 'Alto' || r.nivel_riesgo === 'Medio' ? r.nivel_riesgo : 'Bajo'),
        followUpDate: String(r.seguimiento || ''),
        notes: String(r.observaciones || ''),
        date: String(r.fecha || ''),
      }));
      setRecords(mapped);
    });
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((item) => item.id === form.employeeId);
    if (!emp) return;

    const newRec: EvaluationRecord = {
      id: `EV-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      type: form.type,
      nomGuide: form.nomGuide,
      evaluator: form.evaluator || 'Recursos Humanos',
      period: form.period,
      score: Number(form.score),
      riskLevel: form.riskLevel,
      followUpDate: form.followUpDate,
      notes: form.notes,
      date: new Date().toISOString().split('T')[0],
    };
    setRecords([newRec, ...records]);
    syncSaveEvaluation(newRec).catch(console.error);
    setShowForm(false);
    setForm({ ...form, notes: '', followUpDate: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Evaluación de Desempeño y NOM-035</h2>
          <p className="text-sm text-slate-500 mt-1">Seguimiento de objetivos, competencias y riesgo psicosocial STPS</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary bg-indigo-600 hover:bg-indigo-700">
          <Plus className="w-4 h-4 mr-2" /> Nueva Evaluación / NOM-035
        </button>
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
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as 'DESEMPENO' | 'NOM035' })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="DESEMPENO">Evaluación de Desempeño</option>
              <option value="NOM035">Cuestionario NOM-035</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Guía / Metodología</label>
            <select
              value={form.nomGuide}
              onChange={(e) => setForm({ ...form, nomGuide: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Guía I (Traumáticos)">NOM-035 Guía I (Acontecimientos Traumáticos)</option>
              <option value="Guía II (Riesgo Psicosocial)">NOM-035 Guía II (Riesgo Psicosocial)</option>
              <option value="Guía III (Entorno Organizacional)">NOM-035 Guía III (Entorno Organizacional)</option>
              <option value="Evaluación 360° / KPIs">Evaluación 360° / KPIs</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Evaluador / Responsable</label>
            <input
              type="text"
              required
              value={form.evaluator}
              onChange={(e) => setForm({ ...form, evaluator: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Periodo</label>
            <input
              type="text"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Calificación / Puntaje (0-100)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.score}
              onChange={(e) => setForm({ ...form, score: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nivel de Riesgo (NOM-035)</label>
            <select
              value={form.riskLevel}
              onChange={(e) => setForm({ ...form, riskLevel: e.target.value as 'Bajo' | 'Medio' | 'Alto' })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Bajo">Bajo / Nulo</option>
              <option value="Medio">Medio</option>
              <option value="Alto">Alto (Requiere atención)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha Compromiso Seguimiento</label>
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Observaciones / Plan de Acción</label>
            <input
              type="text"
              placeholder="Comentarios o plan de acción"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancelar</button>
            <button type="submit" className="btn-primary bg-indigo-600 hover:bg-indigo-700">Guardar Registro</button>
          </div>
        </form>
      )}

      <div className="glass-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="p-4">Colaborador</th>
              <th className="p-4">Tipo / Guía</th>
              <th className="p-4">Periodo</th>
              <th className="p-4">Puntaje</th>
              <th className="p-4">Riesgo</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  No hay evaluaciones ni cuestionarios NOM-035 registrados.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="p-4">
                    <div className="font-medium text-slate-900">{r.employeeName}</div>
                    <div className="text-xs text-slate-400">Eval: {r.evaluator || 'RH'}</div>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                      <ClipboardCheck className="w-3 h-3" /> {r.type === 'NOM035' ? 'NOM-035' : 'Desempeño'}
                    </span>
                    <div className="text-xs text-slate-500 mt-1">{r.nomGuide}</div>
                  </td>
                  <td className="p-4 text-slate-600">{r.period}</td>
                  <td className="p-4 font-mono font-semibold text-slate-800">{r.score}/100</td>
                  <td className="p-4">
                    {r.riskLevel === 'Alto' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                        <ShieldAlert className="w-3 h-3" /> Alto
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> {r.riskLevel}
                      </span>
                    )}
                    {r.followUpDate && <div className="text-[11px] text-slate-400 mt-1">Seg: {r.followUpDate}</div>}
                  </td>
                  <td className="p-4 text-right">
                    <button onClick={() => setRecords(records.filter((x) => x.id !== r.id))} className="text-slate-400 hover:text-rose-600 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
