import { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  MoreVertical, 
  FileText, 
  Loader2, 
  CheckCircle2, 
  X, 
  Building2, 
  DollarSign, 
  Calendar, 
  Phone, 
  Shield, 
  CreditCard,
  UserPlus
} from 'lucide-react';
import { 
  type Employee, 
  initialEmployees, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveEmployee } from '../services/api';
import { FaceEnrollModal } from '../components/FaceEnrollModal';
import { Camera } from 'lucide-react';

export default function Employees() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [employees, setEmployees] = useState<Employee[]>(() => 
    getStoredData('employees', initialEmployees)
  );
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);

  // New employee form
  const [newEmp, setNewEmp] = useState<Partial<Employee>>({
    name: '',
    email: '',
    role: '',
    department: 'Producción',
    status: 'Activo',
    curp: '',
    rfc: '',
    nss: '',
    hireDate: '2026-09-09',
    dailySalary: 500,
    shift: 'Diurno',
    workSchedule: '08:00 - 18:00',
    lunchSchedule: '14:00 - 15:00',
    emergencyContact: '',
    phone: '',
    bankAccount: ''
  });
  const [departments, setDepartments] = useState<any[]>([]);
  const [newEmpFaceDescriptor, setNewEmpFaceDescriptor] = useState<number[] | null>(null);
  const [showInlineEnroll, setShowInlineEnroll] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    fetchEmployees();
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    const url = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!url || url.includes('AQUÍ_VA_TU_URL')) return;
    try {
      const response = await fetch(`${url}?action=getDepartments`, { method: 'GET', redirect: 'follow' });
      const data = await response.json();
      if (Array.isArray(data)) {
        setDepartments(data);
      }
    } catch(err) { console.error('Error fetching depts', err); }
  };

  const fetchEmployees = async () => {
    const url = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!url || url.includes('AQUÍ_VA_TU_URL')) {
      // Use local storage
      const local = getStoredData('employees', initialEmployees);
      setEmployees(local);
      return;
    }

    try {
      setIsSyncing(true);
      const response = await fetch(`${url}?action=getEmployees`, {
        method: 'GET',
        redirect: 'follow'
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        // Map Spanish column names from Google Sheets to the English TypeScript interface
        const mappedData = data.map((item: any) => ({
          ...item,
          hireDate: item.hireDate || item.fecha_ingreso || '',
          dailySalary: Number(item.dailySalary || item.salario_diario || 0),
          shift: item.shift || item.turno || '',
          workSchedule: item.workSchedule || item.horario_laboral || '',
          lunchSchedule: item.lunchSchedule || item.horario_comida || '',
          emergencyContact: item.emergencyContact || item.contacto_emergencia || '',
          phone: item.phone || item.telefono || '',
          bankAccount: item.bankAccount || item.cuenta_bancaria || '',
          faceDescriptor: item.face_descriptor ? JSON.parse(item.face_descriptor) : (item.faceDescriptor || undefined)
        }));
        setEmployees(mappedData);
        saveStoredData('employees', mappedData);
        showToast('Expedientes sincronizados con Google Sheets.');
      }
    } catch (err) {
      console.warn('Google Sheets no disponible, cargando datos locales.', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmp.name || !newEmp.role) return;

    const id = `EMP-${1000 + employees.length + 1}`;
    const created: Employee = {
      id,
      name: newEmp.name,
      email: newEmp.email || `${newEmp.name.toLowerCase().replace(/\s+/g, '.')}@itisa.com.mx`,
      role: newEmp.role,
      department: newEmp.department || 'Producción',
      status: (newEmp.status as any) || 'Activo',
      curp: newEmp.curp || 'N/A',
      rfc: newEmp.rfc || 'N/A',
      nss: newEmp.nss || 'N/A',
      hireDate: newEmp.hireDate || '2026-09-09',
      dailySalary: Number(newEmp.dailySalary) || 450,
      shift: newEmp.shift || 'Diurno',
      workSchedule: newEmp.workSchedule || '08:00 - 18:00',
      lunchSchedule: newEmp.lunchSchedule || '14:00 - 15:00',
      emergencyContact: newEmp.emergencyContact || 'Pendiente',
      phone: newEmp.phone || 'Pendiente',
      bankAccount: newEmp.bankAccount || 'Pendiente',
      faceDescriptor: newEmpFaceDescriptor || undefined
    };

    const updated = [created, ...employees];
    setEmployees(updated);
    saveStoredData('employees', updated);
    setIsCreateModalOpen(false);
    setShowInlineEnroll(false);
    setNewEmpFaceDescriptor(null);
    setNewEmp({
      name: '',
      email: '',
      role: '',
      department: 'Producción',
      status: 'Activo',
      curp: '',
      rfc: '',
      nss: '',
      hireDate: '2026-09-09',
      dailySalary: 500,
      shift: 'Matutino (07:00 - 15:00)',
      emergencyContact: '',
      phone: '',
      bankAccount: ''
    });
    showToast(`Guardando ${created.name} en Google Sheets...`);
    syncSaveEmployee(created).then((res) => {
      if (res.ok) {
        showToast(`Empleado ${created.name} guardado en Google Sheets con éxito.`);
      } else {
        showToast(`Guardado en local. (Sheets: ${res.error || 'pendiente sincronización'})`);
      }
    });
  };

  const handleEnrollFace = (descriptor: number[]) => {
    if (!selectedEmployee) return;
    
    // Update local state
    const updatedEmployee = { ...selectedEmployee, faceDescriptor: descriptor };
    setSelectedEmployee(updatedEmployee);
    
    // Update list
    const updatedEmployees = employees.map(emp => 
      emp.id === updatedEmployee.id ? updatedEmployee : emp
    );
    setEmployees(updatedEmployees);
    saveStoredData('employees', updatedEmployees);
    
    showToast(`Rostro de ${updatedEmployee.name} registrado en sistema biométrico.`);
    
    // Sync to Sheets
    syncSaveEmployee(updatedEmployee).then(res => {
      if (res.ok) showToast('Datos biométricos respaldados en la nube.');
    });
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const searchString = `${e.name} ${e.id} ${e.department} ${e.role}`.toLowerCase();
      const matchSearch = searchString.includes(searchTerm.toLowerCase());
      const matchDept = selectedDept === 'Todos' || e.department === selectedDept;
      const matchStatus = selectedStatus === 'Todos' || e.status === selectedStatus;
      return matchSearch && matchDept && matchStatus;
    });
  }, [employees, searchTerm, selectedDept, selectedStatus]);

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
          <h2 className="text-2xl font-bold text-slate-800">Expedientes Digitales de Personal</h2>
          <p className="text-sm text-slate-500 mt-1">Gestión integral de plantilla, contratos y documentación laboral.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Prealta Empleado
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por nombre, ID, puesto o depto..." 
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Todos">Todos los Departamentos</option>
              <option value="Producción">Producción</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Calidad">Calidad</option>
              <option value="Recursos Humanos">Recursos Humanos</option>
              <option value="Logística">Logística</option>
              <option value="Finanzas">Finanzas</option>
              <option value="Seguridad Industrial">Seguridad Industrial</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Todos">Todos los Estatus</option>
              <option value="Activo">Activos</option>
              <option value="Permiso">En Permiso</option>
              <option value="Incapacidad">En Incapacidad</option>
              <option value="Baja">Baja</option>
            </select>

            <button 
              onClick={fetchEmployees}
              className="text-xs text-primary hover:underline px-2 py-1 flex items-center gap-1 font-medium"
            >
              {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              {isSyncing ? 'Sincronizando...' : 'Actualizar'}
            </button>
          </div>
        </div>
      </div>

      {/* Employees Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto min-h-[300px] relative">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200/80">
                <th className="px-6 py-4 font-semibold">Colaborador</th>
                <th className="px-6 py-4 font-semibold">ID</th>
                <th className="px-6 py-4 font-semibold">Puesto</th>
                <th className="px-6 py-4 font-semibold">Departamento</th>
                <th className="px-6 py-4 font-semibold">Turno</th>
                <th className="px-6 py-4 font-semibold">Estatus</th>
                <th className="px-6 py-4 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <p className="text-base font-medium">No se encontraron colaboradores registrados.</p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                          {emp.name ? emp.name.substring(0, 2).toUpperCase() : 'NA'}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 text-sm">{emp.name}</div>
                          <div className="text-xs text-slate-400">{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600 font-mono">{emp.id}</td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-700">{emp.role}</td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                        {emp.department}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                      {emp.shift ? emp.shift.split(' ')[0] : 'Matutino'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                        emp.status?.toLowerCase() === 'activo' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : emp.status?.toLowerCase() === 'permiso'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : emp.status?.toLowerCase() === 'incapacidad'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          emp.status?.toLowerCase() === 'activo' 
                            ? 'bg-emerald-500' 
                            : emp.status?.toLowerCase() === 'permiso' 
                            ? 'bg-amber-500' 
                            : emp.status?.toLowerCase() === 'incapacidad'
                            ? 'bg-purple-500'
                            : 'bg-slate-400'
                        }`}></span>
                        {emp.status || 'Activo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => setSelectedEmployee(emp)}
                          className="px-2.5 py-1.5 text-xs rounded-lg text-primary hover:bg-primary/10 transition-colors font-medium flex items-center gap-1.5"
                          title="Ver Expediente Digital"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Expediente</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Expediente Digital Completo */}
      {selectedEmployee && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-base">
                  {selectedEmployee.name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">{selectedEmployee.name}</h3>
                  <p className="text-xs text-slate-500 font-mono">{selectedEmployee.id} • {selectedEmployee.role}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedEmployee(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 bg-indigo-50/50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-indigo-700">
                <Camera className="w-4 h-4" />
                <span className="text-sm font-medium">Control Biométrico (FaceID)</span>
              </div>
              {selectedEmployee.faceDescriptor ? (
                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Enrolado
                </span>
              ) : (
                <button 
                  onClick={() => setIsEnrollModalOpen(true)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                >
                  <Camera className="w-3.5 h-3.5" /> Enrolar Rostro
                </button>
              )}
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-sm">
              {/* Informacion Laboral */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-primary" />
                  Información Laboral
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block">Departamento</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.department}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Puesto</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.role}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estatus Laboral</span>
                    <span className="font-semibold text-emerald-700">{selectedEmployee.status}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Fecha de Ingreso</span>
                    <span className="font-semibold text-slate-800 font-mono">{selectedEmployee.hireDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Turno Asignado</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.shift}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Horario Laboral</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.workSchedule || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Hora de Comida</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.lunchSchedule || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Salario Diario Base</span>
                    <span className="font-bold text-slate-900 font-mono">${selectedEmployee.dailySalary?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </div>

              {/* Datos Fiscales y Seguridad Social */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-primary" />
                  Identificación Oficial y Seguridad Social (IMSS)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs font-mono">
                  <div>
                    <span className="text-slate-400 font-sans block">CURP</span>
                    <span className="font-bold text-slate-800">{selectedEmployee.curp || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-sans block">RFC</span>
                    <span className="font-bold text-slate-800">{selectedEmployee.rfc || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-sans block">NSS (IMSS)</span>
                    <span className="font-bold text-slate-800">{selectedEmployee.nss || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Contacto y Cuentas */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-primary" />
                  Dispersión Bancaria y Contacto
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block">Cuenta Bancaria para Nómina</span>
                    <span className="font-mono font-semibold text-slate-800">{selectedEmployee.bankAccount || 'Pendiente'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Teléfono Móvil</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.phone || 'Pendiente'}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block">Contacto de Emergencia</span>
                    <span className="font-semibold text-slate-800">{selectedEmployee.emergencyContact || 'Pendiente'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50/50">
              <button 
                type="button" 
                onClick={() => setSelectedEmployee(null)}
                className="btn-primary"
              >
                Cerrar Expediente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Prealta Empleado */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-primary" />
                Prealta de Nuevo Colaborador
              </h3>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Nombre Completo del Trabajador
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="Ej. Juan Pérez Morales"
                    value={newEmp.name}
                    onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Puesto
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="Ej. Operador de Grúa"
                    value={newEmp.role}
                    onChange={(e) => setNewEmp({ ...newEmp, role: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Departamento
                  </label>
                  <select 
                    value={newEmp.department}
                    onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  >
                    {departments.length > 0 ? (
                      departments.map(d => (
                        <option key={d.id || d.nombre_departamento} value={d.nombre_departamento}>
                          {d.nombre_departamento}
                        </option>
                      ))
                    ) : (
                      <option value="Producción">Producción (Default)</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Salario Diario Base ($ MXN)
                  </label>
                  <input 
                    type="number"
                    step="10"
                    value={newEmp.dailySalary}
                    onChange={(e) => setNewEmp({ ...newEmp, dailySalary: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Fecha de Ingreso
                  </label>
                  <input 
                    type="date"
                    value={newEmp.hireDate}
                    onChange={(e) => setNewEmp({ ...newEmp, hireDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    NSS (IMSS)
                  </label>
                  <input 
                    type="text"
                    placeholder="11 dígitos"
                    value={newEmp.nss}
                    onChange={(e) => setNewEmp({ ...newEmp, nss: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    CURP
                  </label>
                  <input 
                    type="text"
                    placeholder="18 caracteres"
                    value={newEmp.curp}
                    onChange={(e) => setNewEmp({ ...newEmp, curp: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    RFC
                  </label>
                  <input 
                    type="text"
                    placeholder="13 caracteres"
                    value={newEmp.rfc}
                    onChange={(e) => setNewEmp({ ...newEmp, rfc: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Turno Asignado
                  </label>
                  <select 
                    value={newEmp.shift}
                    onChange={(e) => setNewEmp({ ...newEmp, shift: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  >
                    <option value="Diurno">Diurno</option>
                    <option value="Nocturno">Nocturno</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Horario de Trabajo
                  </label>
                  <input 
                    type="text"
                    placeholder="Ej. 08:00 - 18:00"
                    value={newEmp.workSchedule}
                    onChange={(e) => setNewEmp({ ...newEmp, workSchedule: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Hora de Comida
                  </label>
                  <input 
                    type="text"
                    placeholder="Ej. 14:00 - 15:00"
                    value={newEmp.lunchSchedule}
                    onChange={(e) => setNewEmp({ ...newEmp, lunchSchedule: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Teléfono Móvil
                  </label>
                  <input 
                    type="text"
                    placeholder="Ej. 55 1234 5678"
                    value={newEmp.phone}
                    onChange={(e) => setNewEmp({ ...newEmp, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Contacto de Emergencia
                  </label>
                  <input 
                    type="text"
                    placeholder="Nombre y Teléfono (Ej. María López - 55 0000 0000)"
                    value={newEmp.emergencyContact}
                    onChange={(e) => setNewEmp({ ...newEmp, emergencyContact: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Cuenta Bancaria para Nómina
                  </label>
                  <input 
                    type="text"
                    placeholder="CLABE y Banco (Ej. 012180004567891234 BBVA)"
                    value={newEmp.bankAccount}
                    onChange={(e) => setNewEmp({ ...newEmp, bankAccount: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* --- Registro Biométrico (FaceID) dentro del formulario --- */}
              <div className="sm:col-span-2 border-t border-dashed border-slate-200 pt-4">
                <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-indigo-500" />
                  Foto Biométrica (FaceID) <span className="text-slate-400 font-normal normal-case">&mdash; Opcional, pero recomendado</span>
                </label>

                {newEmpFaceDescriptor ? (
                  <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-emerald-800">Rostro capturado correctamente</p>
                      <p className="text-xs text-emerald-600">El empleado podrá usar el reloj checador de inmediato.</p>
                    </div>
                    <button type="button" onClick={() => setNewEmpFaceDescriptor(null)} className="text-xs text-emerald-700 underline">
                      Repetir
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowInlineEnroll(true)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 border-2 border-dashed border-indigo-300 text-indigo-600 rounded-xl hover:bg-indigo-50 transition-colors text-sm font-medium"
                  >
                    <Camera className="w-4 h-4" />
                    Capturar Rostro con Cámara
                  </button>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="btn-outline"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn-primary"
                >
                  Registrar Prealta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedEmployee && (
        <FaceEnrollModal
          isOpen={isEnrollModalOpen}
          onClose={() => setIsEnrollModalOpen(false)}
          employeeName={selectedEmployee.name}
          onEnroll={handleEnrollFace}
        />
      )}

      {/* FaceEnrollModal para el formulario de nuevo empleado */}
      <FaceEnrollModal
        isOpen={showInlineEnroll}
        onClose={() => setShowInlineEnroll(false)}
        employeeName={newEmp.name || 'Nuevo Empleado'}
        onEnroll={(descriptor) => {
          setNewEmpFaceDescriptor(descriptor);
          setShowInlineEnroll(false);
        }}
      />
    </div>
  );
}
