import React, { useState, useEffect } from 'react';
import { PackageCheck, Plus, CheckCircle2, RotateCcw, Trash2 } from 'lucide-react';
import { getStoredData, saveStoredData, initialEmployees, type Employee } from '../data/mockData';
import { syncSaveAsset, fetchFromAppsScript } from '../services/api';

interface AssetRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  category: 'EPP' | 'Equipo' | 'Uniforme' | 'Herramienta';
  itemName: string;
  quantity: number;
  condition: 'Nuevo' | 'Usado';
  replacementCost: number;
  serialNumber: string;
  assignedDate: string;
  returnedDate?: string;
  status: 'Asignado' | 'Devuelto';
}

export default function Assets() {
  const [employees] = useState<Employee[]>(() => getStoredData('employees', initialEmployees));
  const [records, setRecords] = useState<AssetRecord[]>(() => getStoredData('assets_epp', []));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    category: 'EPP' as AssetRecord['category'],
    itemName: '',
    quantity: 1,
    condition: 'Nuevo' as 'Nuevo' | 'Usado',
    replacementCost: 0,
    serialNumber: '',
    assignedDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    saveStoredData('assets_epp', records);
  }, [records]);

  useEffect(() => {
    fetchFromAppsScript('getAssets').then((rows) => {
      if (!rows || rows.length === 0) return;
      const mapped: AssetRecord[] = rows.map((r: any) => ({
        id: String(r.id || `ACT-${Date.now()}`),
        employeeId: String(r.empleado_id || ''),
        employeeName: String(r.nombre || ''),
        category: (['EPP', 'Equipo', 'Uniforme', 'Herramienta'].includes(r.categoria) ? r.categoria : 'EPP') as AssetRecord['category'],
        itemName: String(r.articulo || ''),
        quantity: Number(r.cantidad) || 1,
        condition: r.condicion === 'Usado' ? 'Usado' : 'Nuevo',
        replacementCost: Number(r.costo) || 0,
        serialNumber: String(r.serie_talla || 'S/N'),
        assignedDate: String(r.fecha_entrega || ''),
        status: r.estado === 'Devuelto' ? 'Devuelto' : 'Asignado',
      }));
      setRecords(mapped);
    });
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((item) => item.id === form.employeeId);
    if (!emp || !form.itemName) return;

    const newRec: AssetRecord = {
      id: `ACT-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      category: form.category,
      itemName: form.itemName,
      quantity: Number(form.quantity) || 1,
      condition: form.condition,
      replacementCost: Number(form.replacementCost) || 0,
      serialNumber: form.serialNumber || 'S/N',
      assignedDate: form.assignedDate,
      status: 'Asignado',
    };
    setRecords([newRec, ...records]);
    syncSaveAsset(newRec).catch(console.error);
    setShowForm(false);
    setForm({ ...form, itemName: '', serialNumber: '', quantity: 1, replacementCost: 0 });
  };

  const toggleStatus = (id: string) => {
    const today = new Date().toISOString().split('T')[0];
    setRecords(
      records.map((r) => {
        if (r.id !== id) return r;
        const updated: AssetRecord = {
          ...r,
          status: r.status === 'Asignado' ? 'Devuelto' : 'Asignado',
          returnedDate: r.status === 'Asignado' ? today : undefined,
        };
        syncSaveAsset(updated).catch(console.error);
        return updated;
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Resguardo de Activos y EPP</h2>
          <p className="text-sm text-slate-500 mt-1">Control de entregas de Equipo de Protección Personal, cómputo y uniformes</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary bg-indigo-600 hover:bg-indigo-700">
          <Plus className="w-4 h-4 mr-2" /> Asignar Activo / EPP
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">Categoría</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as AssetRecord['category'] })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="EPP">EPP (Casco, Botas, Lentes)</option>
              <option value="Equipo">Equipo de Cómputo / Celular</option>
              <option value="Uniforme">Uniforme</option>
              <option value="Herramienta">Herramienta</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Descripción del Artículo</label>
            <input
              required
              type="text"
              placeholder="Ej. Botas dieléctricas #27"
              value={form.itemName}
              onChange={(e) => setForm({ ...form, itemName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Cantidad</label>
            <input
              type="number"
              min={1}
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Condición de Entrega</label>
            <select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value as 'Nuevo' | 'Usado' })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Nuevo">Nuevo</option>
              <option value="Usado">Usado / Reasignado</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Costo de Reposición ($ MXN)</label>
            <input
              type="number"
              min={0}
              value={form.replacementCost}
              onChange={(e) => setForm({ ...form, replacementCost: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Número de Serie / Talla</label>
            <input
              type="text"
              placeholder="Opcional"
              value={form.serialNumber}
              onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha de Entrega</label>
            <input
              type="date"
              required
              value={form.assignedDate}
              onChange={(e) => setForm({ ...form, assignedDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancelar</button>
            <button type="submit" className="btn-primary bg-indigo-600 hover:bg-indigo-700">Guardar Resguardo</button>
          </div>
        </form>
      )}

      <div className="glass-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="p-4">Colaborador</th>
              <th className="p-4">Categoría</th>
              <th className="p-4">Artículo / Cant.</th>
              <th className="p-4">Serie / Costo</th>
              <th className="p-4">Estado</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  No hay activos ni EPP asignados aún.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-medium text-slate-900">{r.employeeName}</td>
                  <td className="p-4 text-slate-600">
                    <div>{r.category}</div>
                    <span className="text-xs text-slate-400">{r.condition || 'Nuevo'}</span>
                  </td>
                  <td className="p-4 text-slate-800">
                    <div className="flex items-center gap-2">
                      <PackageCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                      <span>{r.itemName} (x{r.quantity || 1})</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-slate-500">
                    <div>{r.serialNumber}</div>
                    {r.replacementCost > 0 && <div className="text-slate-400">${r.replacementCost.toLocaleString('es-MX')}</div>}
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      r.status === 'Asignado' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      <CheckCircle2 className="w-3 h-3" /> {r.status}
                    </span>
                    {r.returnedDate && <div className="text-[11px] text-slate-400 mt-1">Dev: {r.returnedDate}</div>}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button onClick={() => toggleStatus(r.id)} className="text-indigo-600 hover:text-indigo-800 p-1" title="Marcar devuelto / asignado">
                      <RotateCcw className="w-4 h-4" />
                    </button>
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
