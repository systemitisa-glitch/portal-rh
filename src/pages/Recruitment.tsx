import React, { useState, useEffect } from 'react';
import { UserPlus, Plus, Briefcase, Phone, Mail, Calendar, UserCheck, Trash2 } from 'lucide-react';
import { getStoredData, saveStoredData, initialEmployees, type Employee } from '../data/mockData';
import { syncSaveCandidate, syncSaveEmployee, fetchFromAppsScript } from '../services/api';

type Stage = 'Postulado' | 'Entrevista' | 'Prueba Técnica' | 'Oferta' | 'Contratado' | 'Descartado';

interface CandidateRecord {
  id: string;
  vacancy: string;
  department: string;
  candidateName: string;
  phone: string;
  email: string;
  expectedSalary: number;
  stage: Stage;
  interviewDate: string;
  notes: string;
  appliedDate: string;
  convertedEmployeeId?: string;
}

const STAGES: Stage[] = ['Postulado', 'Entrevista', 'Prueba Técnica', 'Oferta', 'Contratado', 'Descartado'];

const STAGE_STYLES: Record<Stage, string> = {
  Postulado: 'bg-slate-100 text-slate-700',
  Entrevista: 'bg-sky-50 text-sky-700',
  'Prueba Técnica': 'bg-indigo-50 text-indigo-700',
  Oferta: 'bg-amber-50 text-amber-700',
  Contratado: 'bg-emerald-50 text-emerald-700',
  Descartado: 'bg-rose-50 text-rose-700',
};

export default function Recruitment() {
  const [records, setRecords] = useState<CandidateRecord[]>(() => getStoredData('recruitment_ats', []));
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    vacancy: '',
    department: 'Producción',
    candidateName: '',
    phone: '',
    email: '',
    expectedSalary: 350,
    stage: 'Postulado' as Stage,
    interviewDate: '',
    notes: '',
  });

  useEffect(() => {
    saveStoredData('recruitment_ats', records);
  }, [records]);

  useEffect(() => {
    fetchFromAppsScript('getCandidates').then((rows) => {
      if (!rows || rows.length === 0) return;
      const mapped: CandidateRecord[] = rows.map((r: any) => ({
        id: String(r.id || `REC-${Date.now()}`),
        vacancy: String(r.vacante || ''),
        department: String(r.departamento || 'Producción'),
        candidateName: String(r.candidato || ''),
        phone: String(r.telefono || ''),
        email: String(r.correo || ''),
        expectedSalary: Number(r.pretension_salarial) || 0,
        stage: (STAGES.includes(r.etapa) ? r.etapa : 'Postulado') as Stage,
        interviewDate: String(r.entrevista_fecha || ''),
        notes: String(r.notas || ''),
        appliedDate: String(r.fecha_postulacion || ''),
      }));
      setRecords(mapped);
    });
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.vacancy || !form.candidateName) return;

    const newRec: CandidateRecord = {
      id: `REC-${Date.now()}`,
      vacancy: form.vacancy,
      department: form.department,
      candidateName: form.candidateName,
      phone: form.phone,
      email: form.email,
      expectedSalary: Number(form.expectedSalary) || 0,
      stage: form.stage,
      interviewDate: form.interviewDate,
      notes: form.notes,
      appliedDate: new Date().toISOString().split('T')[0],
    };

    setRecords([newRec, ...records]);
    syncSaveCandidate(newRec).catch(console.error);
    setShowForm(false);
    setForm({ ...form, vacancy: '', candidateName: '', phone: '', email: '', interviewDate: '', notes: '' });
    showNotice('Candidato registrado y sincronizado con Sheets.');
  };

  const handleStageChange = (id: string, newStage: Stage) => {
    setRecords(
      records.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, stage: newStage };
        syncSaveCandidate(updated).catch(console.error);
        return updated;
      })
    );
  };

  const handleConvertToEmployee = (c: CandidateRecord) => {
    if (c.convertedEmployeeId) return;
    const employees = getStoredData<Employee[]>('employees', initialEmployees);
    const nextNum = 1001 + employees.length;
    const newId = `EMP-${nextNum}`;

    const newEmployee: Employee = {
      id: newId,
      name: c.candidateName,
      email: c.email || `${c.candidateName.toLowerCase().replace(/\s+/g, '.')}@empresa.com`,
      role: c.vacancy,
      department: c.department,
      status: 'Activo',
      hireDate: new Date().toISOString().split('T')[0],
      dailySalary: c.expectedSalary || 350,
      shift: 'Diurno',
      workSchedule: '08:00 - 18:00',
      lunchSchedule: '14:00 - 15:00',
      phone: c.phone,
      curp: '',
      rfc: '',
      nss: '',
      emergencyContact: '',
      bankAccount: '',
    };

    saveStoredData('employees', [newEmployee, ...employees]);
    syncSaveEmployee(newEmployee).catch(console.error);

    setRecords(
      records.map((r) => {
        if (r.id !== c.id) return r;
        const updated = { ...r, stage: 'Contratado' as Stage, convertedEmployeeId: newId };
        syncSaveCandidate(updated).catch(console.error);
        return updated;
      })
    );
    showNotice(`${c.candidateName} dado de alta en Expedientes como ${newId}.`);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Reclutamiento y Selección (ATS)</h2>
          <p className="text-sm text-slate-500 mt-1">Control de vacantes, candidatos, entrevistas y pase directo a Prealta</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary bg-indigo-600 hover:bg-indigo-700">
          <Plus className="w-4 h-4 mr-2" /> Nuevo Candidato / Vacante
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">Total Candidatos</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{records.length}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-semibold text-sky-600 uppercase">En Entrevista / Prueba</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {records.filter((r) => r.stage === 'Entrevista' || r.stage === 'Prueba Técnica').length}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-semibold text-amber-600 uppercase">En Oferta</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {records.filter((r) => r.stage === 'Oferta').length}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-semibold text-emerald-600 uppercase">Contratados</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {records.filter((r) => r.stage === 'Contratado').length}
          </p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="glass-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Vacante / Puesto</label>
            <input
              required
              type="text"
              placeholder="Ej. Operador de Montacargas"
              value={form.vacancy}
              onChange={(e) => setForm({ ...form, vacancy: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Departamento</label>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Producción">Producción</option>
              <option value="Almacén">Almacén</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Calidad">Calidad</option>
              <option value="Administración">Administración</option>
              <option value="Recursos Humanos">Recursos Humanos</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre del Candidato</label>
            <input
              required
              type="text"
              placeholder="Nombre completo"
              value={form.candidateName}
              onChange={(e) => setForm({ ...form, candidateName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono</label>
            <input
              type="text"
              placeholder="Ej. 55 1234 5678"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Correo Electrónico</label>
            <input
              type="email"
              placeholder="candidato@correo.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Salario Diario Propuesto ($ MXN)</label>
            <input
              type="number"
              min={0}
              value={form.expectedSalary}
              onChange={(e) => setForm({ ...form, expectedSalary: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Etapa Inicial</label>
            <select
              value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha de Entrevista</label>
            <input
              type="date"
              value={form.interviewDate}
              onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notas / Evaluación</label>
            <input
              type="text"
              placeholder="Experiencia, disponibilidad, etc."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancelar</button>
            <button type="submit" className="btn-primary bg-indigo-600 hover:bg-indigo-700">Guardar Candidato</button>
          </div>
        </form>
      )}

      <div className="glass-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="p-4">Candidato / Contacto</th>
              <th className="p-4">Vacante / Depto</th>
              <th className="p-4">Salario / Entrevista</th>
              <th className="p-4">Etapa</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">
                  No hay candidatos registrados en el proceso de selección.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="p-4">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-indigo-500 shrink-0" />
                      {r.candidateName}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap gap-3 mt-1">
                      {r.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {r.phone}</span>}
                      {r.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {r.email}</span>}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-slate-800 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" /> {r.vacancy}
                    </div>
                    <span className="text-xs text-slate-400">{r.department}</span>
                  </td>
                  <td className="p-4 text-xs text-slate-600">
                    <div className="font-mono font-semibold text-slate-800">${r.expectedSalary.toLocaleString('es-MX')}/día</div>
                    {r.interviewDate && (
                      <div className="flex items-center gap-1 text-slate-400 mt-1">
                        <Calendar className="w-3 h-3" /> Ent: {r.interviewDate}
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <select
                      value={r.stage}
                      onChange={(e) => handleStageChange(r.id, e.target.value as Stage)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border-0 cursor-pointer ${STAGE_STYLES[r.stage]}`}
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {!r.convertedEmployeeId ? (
                      <button
                        type="button"
                        onClick={() => handleConvertToEmployee(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                        title="Dar de alta automáticamente en Expedientes"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Contratar
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-slate-100 text-slate-600">
                        {r.convertedEmployeeId}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setRecords(records.filter((x) => x.id !== r.id))}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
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
