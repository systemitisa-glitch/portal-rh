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
  UserPlus,
  Badge,
  FileCheck,
  Download
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  type Employee, 
  type AttendanceRecord,
  initialEmployees, 
  getStoredData, 
  saveStoredData 
} from '../data/mockData';
import { syncSaveEmployee } from '../services/api';
import FaceEnrollment from '../components/FaceEnrollment';

export default function Employees() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [employees, setEmployees] = useState<Employee[]>(() => 
    getStoredData('employees', initialEmployees)
  );
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => getStoredData('attendance', []));
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isGeneratingAccess, setIsGeneratingAccess] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New hook to refresh time every minute so "Falta" can trigger live
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Modals state
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'info' | 'docs' | 'gafete' | 'biometria'>('info');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);

  // New employee form
  const [newEmp, setNewEmp] = useState<Partial<Employee> & { postalCode?: string; contractType?: string; shiftType?: string }>({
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
    bankAccount: '',
    postalCode: '',
    contractType: 'Indeterminado',
    shiftType: 'Diurna'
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
          expediente_docs: item.expediente_docs ? (typeof item.expediente_docs === 'string' ? JSON.parse(item.expediente_docs) : item.expediente_docs) : {},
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

  const handleEnrollFace = (descriptor: number[] | null) => {
    if (!selectedEmployee) return;
    
    // Update local state
    const updatedEmployee = { ...selectedEmployee, faceDescriptor: descriptor || undefined };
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


      {/* Employees Card Grid */}
      {filteredEmployees.length === 0 ? (
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
            <UserPlus className="w-7 h-7 text-slate-300" />
          </div>
          <p className="text-base font-semibold text-slate-500">No se encontraron colaboradores.</p>
          <p className="text-xs text-slate-400 mt-1">Intenta cambiar los filtros o da de alta un nuevo empleado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredEmployees.map((emp) => {
            const initials = emp.name ? emp.name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase() : 'NA';
            // Calculate dynamic "Falta Hoy"
            const todayStr = currentTime.toISOString().split('T')[0];
            const hasCheckedIn = attendance.some(a => a.employeeId === emp.id && a.date === todayStr);
            let isFaltaHoy = false;
            
            if (!hasCheckedIn && emp.status === 'Activo') {
              const shiftMatch = emp.shift?.match(/\((\d{2}:\d{2})/);
              const shiftStart = shiftMatch ? shiftMatch[1] : '07:00';
              const [sh, sm] = shiftStart.split(':').map(Number);
              const currentMins = currentTime.getHours() * 60 + currentTime.getMinutes();
              const shiftMins = sh * 60 + sm;
              if (currentMins - shiftMins > 30) {
                isFaltaHoy = true;
              }
            }

            const isActivo = emp.status?.toLowerCase() === 'activo' && !isFaltaHoy;
            const isPermiso = emp.status?.toLowerCase() === 'permiso';
            const isIncapacidad = emp.status?.toLowerCase() === 'incapacidad';
            
            let statusColor = 'bg-slate-50 text-slate-600 border-slate-200';
            let dotColor = 'bg-slate-400';
            let displayStatus: string = emp.status || 'Activo';

            if (isFaltaHoy) {
              statusColor = 'bg-red-50 text-red-700 border-red-200';
              dotColor = 'bg-red-500';
              displayStatus = 'Falta Hoy';
            } else if (isActivo) {
              statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              dotColor = 'bg-emerald-500';
            } else if (isPermiso) {
              statusColor = 'bg-amber-50 text-amber-700 border-amber-200';
              dotColor = 'bg-amber-500';
            } else if (isIncapacidad) {
              statusColor = 'bg-purple-50 text-purple-700 border-purple-200';
              dotColor = 'bg-purple-500';
            }

            // Pick avatar color based on department
            const avatarColors: Record<string, string> = {
              'Sistemas': 'bg-indigo-500', 'Producción': 'bg-blue-500', 'Administración': 'bg-violet-500',
              'Ventas': 'bg-emerald-500', 'RH': 'bg-rose-500', 'Finanzas': 'bg-amber-500',
            };
            const avatarBg = avatarColors[emp.department || ''] || 'bg-primary';

            return (
              <div key={emp.id}
                onClick={() => {
                  setSelectedEmployee(emp);
                  setActiveModalTab('info');
                }}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-indigo-200 cursor-pointer transition-all duration-200 overflow-hidden flex flex-col group">
                {/* Card top accent */}
                <div className={`h-1 w-full ${avatarBg} group-hover:h-1.5 transition-all`} />

                <div className="p-3.5 flex flex-col flex-1 gap-3">
                  {/* Avatar + Name */}
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-lg ${avatarBg} flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm`}>
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 text-sm leading-tight truncate group-hover:text-indigo-700 transition-colors">{emp.name}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{emp.role || '—'}</p>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-1 flex-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Departamento</span>
                      <span className="font-semibold text-slate-700">{emp.department || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Turno</span>
                      <span className="font-mono text-slate-600">{emp.shift ? emp.shift.split(' ')[0] : 'Diurno'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">ID</span>
                      <span className="font-mono font-bold text-slate-600">{emp.id}</span>
                    </div>
                  </div>

                  {/* Footer: Status only */}
                  <div className="pt-2 border-t border-slate-100 flex items-center">
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${statusColor}`}>
                      <span className={`w-1 h-1 rounded-full ${dotColor}`} />
                      {displayStatus}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}


      {selectedEmployee && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedEmployee(null); }}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col md:flex-row max-h-[90vh]">
            <button onClick={() => setSelectedEmployee(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors z-10 bg-white/50 backdrop-blur-sm md:bg-transparent">
              <X className="w-6 h-6" />
            </button>
            {(() => {
              const avatarColors: Record<string, string> = {
                'Sistemas': 'bg-indigo-500', 'Producción': 'bg-blue-500', 'Administración': 'bg-violet-500',
                'Ventas': 'bg-emerald-500', 'RH': 'bg-rose-500', 'Finanzas': 'bg-amber-500',
              };
              const bg = avatarColors[selectedEmployee.department || ''] || 'bg-indigo-500';
              const initials2 = selectedEmployee.name?.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase() || '??';
              const isActivo2 = selectedEmployee.status?.toLowerCase() === 'activo';
              return (
                <>
                  {/* Left Column - Identity */}
                  <div className={`${bg} md:w-1/3 p-6 flex flex-col items-center justify-center text-center relative shrink-0`}>
                    <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-4xl font-black shadow-lg mb-4 mt-4">
                      {initials2}
                    </div>
                    <h3 className="text-xl font-black text-white leading-tight mb-1">{selectedEmployee.name}</h3>
                    <p className="text-white/80 font-medium text-sm mb-3">{selectedEmployee.role}</p>
                    
                    <div className="flex flex-col gap-2 mb-6">
                      <span className={`inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        isActivo2 ? 'bg-white/20 text-white' : 'bg-white/20 text-white'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isActivo2 ? 'bg-emerald-300' : 'bg-amber-300'}`} />
                        {selectedEmployee.status || 'Activo'}
                      </span>
                      <span className="text-white/70 text-xs font-mono tracking-wider">{selectedEmployee.id}</span>
                    </div>

                    <div className="w-full flex flex-col gap-2 flex-1 mt-2">
                      <button onClick={() => setActiveModalTab('info')} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors text-sm ${activeModalTab === 'info' ? 'bg-white text-indigo-600 shadow-md' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
                        <FileText className="w-4 h-4" /> Información General
                      </button>
                      <button onClick={() => setActiveModalTab('docs')} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors text-sm ${activeModalTab === 'docs' ? 'bg-white text-indigo-600 shadow-md' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
                        <FileCheck className="w-4 h-4" /> Expediente Digital
                      </button>
                      <button onClick={() => setActiveModalTab('gafete')} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors text-sm ${activeModalTab === 'gafete' ? 'bg-white text-indigo-600 shadow-md' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
                        <Badge className="w-4 h-4" /> Gafete Oficial
                      </button>
                      <button onClick={() => setActiveModalTab('biometria')} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors text-sm ${activeModalTab === 'biometria' ? 'bg-white text-indigo-600 shadow-md' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
                        <Shield className="w-4 h-4" /> Biometría y FaceID
                      </button>
                    </div>

                    <div className="w-full space-y-3 mt-4 pt-4 border-t border-white/20">
                      <button
                        disabled={isGeneratingAccess}
                        onClick={async () => {
                          setIsGeneratingAccess(true);
                          const tempPass = `itisa${Math.floor(1000 + Math.random() * 9000)}`;
                          const url = import.meta.env.VITE_APPS_SCRIPT_URL;
                          if (!url) { showToast('Error: URL no configurada'); setIsGeneratingAccess(false); return; }
                          try {
                            const res = await fetch(`${url}?action=createUser`, {
                              method: 'POST', redirect: 'follow',
                              body: JSON.stringify({ action: 'createUser', user: {
                                empleado_id: selectedEmployee.id, nombre: selectedEmployee.name,
                                email: selectedEmployee.email, password_temp: tempPass, activo: true, creado_por: 'RH Admin'
                              }})
                            });
                            const data = await res.json();
                            if (data.ok) {
                              alert(`🔑 Acceso creado\n\nID: ${selectedEmployee.id}\nContraseña: ${tempPass}\n\n⚠️ Anótala, no se mostrará de nuevo.`);
                              showToast(`Acceso creado para ${selectedEmployee.name}`);
                            } else { showToast('Error: ' + (data.error || 'Sin respuesta')); }
                          } catch { showToast('Error de conexión'); }
                          finally { setIsGeneratingAccess(false); }
                        }}
                        className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-3 rounded-xl transition-colors disabled:opacity-50 shadow-lg"
                      >
                        {isGeneratingAccess ? <Loader2 className="w-5 h-5 animate-spin" /> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>}
                        {isGeneratingAccess ? 'Generando...' : 'Crear Acceso Web'}
                      </button>
                    </div>
                  </div>

                  {/* Right Column - Data */}
                  <div className="md:w-2/3 flex flex-col p-8 overflow-y-auto bg-slate-50">
                    
                    {activeModalTab === 'info' && (
                      <div className="animate-in fade-in duration-200">
                        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">
                          Información General
                        </h4>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                          {[
                            { label: 'Departamento', value: selectedEmployee.department },
                            { label: 'Fecha de Ingreso', value: selectedEmployee.hireDate, mono: true },
                            { label: 'Turno', value: selectedEmployee.shift || 'Diurno' },
                            { label: 'Horario', value: selectedEmployee.workSchedule || '08:00–18:00', mono: true },
                            { label: 'Teléfono', value: selectedEmployee.phone || '—' },
                            { label: 'Contacto Emergencia', value: selectedEmployee.emergencyContact || '—' },
                            { label: 'NSS', value: selectedEmployee.nss || '—', mono: true },
                            { label: 'CURP', value: selectedEmployee.curp || '—', mono: true },
                            { label: 'RFC', value: selectedEmployee.rfc || '—', mono: true },
                            { label: 'Salario Diario', value: selectedEmployee.dailySalary ? `$${Number(selectedEmployee.dailySalary).toFixed(2)}` : '—', mono: true },
                          ].map(field => (
                            <div key={field.label} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                              <p className="text-[11px] text-slate-400 mb-1.5 uppercase tracking-wider font-semibold">{field.label}</p>
                              <p className={`font-bold text-slate-800 text-sm ${field.mono ? 'font-mono tracking-tight' : ''}`}>{field.value}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeModalTab === 'docs' && (
                      <div className="animate-in fade-in duration-200">
                        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-200 pb-2">
                          <FileCheck className="w-4 h-4" /> Expediente Digital
                        </h4>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            'Identificación Oficial (INE)', 'Comprobante de Domicilio', 'Acta de Nacimiento', 
                            'Constancia de Situación Fiscal (RFC)', 'Número de Seguridad Social (NSS)', 
                            'CURP (Formato Reciente)', 'Comprobante de Estudios', 'Cartas de Recomendación (2)', 
                            'Aviso de Retención Infonavit'
                          ].map(doc => {
                            const docs = (selectedEmployee as any).expediente_docs || {};
                            const val = docs[doc];
                            const ok = val === true || typeof val === 'string';
                            return (
                              <div key={doc} className="flex justify-between items-center text-[13px] p-3.5 rounded-xl border border-slate-200 bg-white shadow-sm hover:border-indigo-300 transition-colors">
                                <span className="font-medium text-slate-700 truncate mr-3">{doc}</span>
                                {ok ? (
                                  typeof val === 'string' ? (
                                    <a href={val} target="_blank" rel="noreferrer" className="text-indigo-600 font-bold hover:underline shrink-0 bg-indigo-50 px-2 py-1 rounded-md text-xs">Ver</a>
                                  ) : (
                                    <span className="text-emerald-600 font-bold shrink-0 bg-emerald-50 px-2 py-1 rounded-md text-xs">Listo</span>
                                  )
                                ) : (
                                  <span className="text-slate-400 shrink-0 bg-slate-100 px-2 py-1 rounded-md text-xs">Falta</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {activeModalTab === 'gafete' && (
                      <div className="animate-in fade-in duration-200">
                        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-200 pb-2">
                          <Badge className="w-4 h-4" /> Gafete Oficial
                        </h4>
                        
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center gap-6">
                          <div className="text-center w-full">
                            <p className="font-bold text-slate-800 text-base">Credencial de Empleado (ITISA)</p>
                            <p className="text-sm text-slate-500 mt-1">Vista previa del gafete. Útil para grabar en LightBurn.</p>
                          </div>
                          
                          {/* Contenedor del SVG */}
                          <div id="gafete-svg-container" className="bg-white shadow-md border border-slate-200 rounded-lg overflow-hidden flex justify-center items-center p-2">
                            <svg xmlns="http://www.w3.org/2000/svg" width="340" height="215" viewBox="0 0 340 215">
                              {/* Fondo blanco y borde exterior grueso */}
                              <rect x="0" y="0" width="340" height="215" fill="white" stroke="black" strokeWidth="5" rx="8" />
                              
                              {/* Barra superior */}
                              <path d="M 0 8 Q 0 0 8 0 L 332 0 Q 340 0 340 8 L 340 45 L 0 45 Z" fill="#f8fafc" stroke="black" strokeWidth="1" />
                              <line x1="0" y1="45" x2="340" y2="45" stroke="black" strokeWidth="4"/>
                              
                              {/* Logo ITISA Oficial Vectorizado para LightBurn */}
                              <g transform="translate(15, 8)">
                                {/* Círculo Rojo Superior */}
                                <path d="M 0.14 12 A 14 14 0 0 1 27.86 12 Z" fill="#E3000F" />
                                {/* Círculo Azul Inferior */}
                                <path d="M 0.14 16 A 14 14 0 0 0 27.86 16 Z" fill="#001B54" />
                                {/* Texto ITISA */}
                                <text x="35" y="24" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="24" letterSpacing="4" fill="black">ITISA</text>
                              </g>

                              {/* Título derecho */}
                              <text x="325" y="27" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="9" letterSpacing="1" fill="black" textAnchor="end">CREDENCIAL OFICIAL</text>
                              
                              {/* Línea divisoria vertical para el QR */}
                              <line x1="220" y1="45" x2="220" y2="215" stroke="black" strokeWidth="3"/>
                              
                              {/* ZONA IZQUIERDA: DATOS EMPLEADO */}
                              <g transform="translate(15, 75)">
                                {/* Nombre (Autodivisión de líneas) */}
                                {(() => {
                                  const words = (selectedEmployee.name || '').split(' ');
                                  let line1 = '', line2 = '';
                                  if (words.length <= 2) {
                                    line1 = words.join(' ');
                                  } else if (words.length === 3) {
                                    line1 = words.slice(0, 2).join(' ');
                                    line2 = words[2];
                                  } else {
                                    line1 = words.slice(0, 2).join(' ');
                                    line2 = words.slice(2, 4).join(' ');
                                  }
                                  return (
                                    <>
                                      <text x="0" y="0" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="black" style={{textTransform: "uppercase"}}>{line1}</text>
                                      {line2 && <text x="0" y="20" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="black" style={{textTransform: "uppercase"}}>{line2}</text>}
                                    </>
                                  );
                                })()}
                                
                                {/* Puesto */}
                                <text x="0" y="55" fontFamily="Arial, sans-serif" fontWeight="600" fontSize="13" fill="black">{selectedEmployee.role}</text>
                                
                                {/* Departamento */}
                                <rect x="0" y="72" width="100" height="22" fill="none" stroke="black" strokeWidth="2" rx="4"/>
                                <text x="50" y="87" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11" fill="black" textAnchor="middle">{selectedEmployee.department}</text>
                                
                                {/* ID */}
                                <text x="0" y="120" fontFamily="monospace" fontWeight="900" fontSize="16" fill="black">ID: {selectedEmployee.id}</text>
                              </g>
                              
                              {/* ZONA DERECHA: QR */}
                              <g transform="translate(225, 60)">
                                <g transform="translate(5, 5)">
                                  <QRCodeSVG value={selectedEmployee.id} size={95} level="H" includeMargin={false} />
                                </g>
                              </g>
                            </svg>
                          </div>

                          <div className="flex gap-4 w-full">
                            <button 
                              onClick={() => {
                                const svgElement = document.getElementById('gafete-svg-container')?.querySelector('svg');
                                if (!svgElement) return;
                                
                                const svgString = svgElement.outerHTML;
                                const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `gafete_${selectedEmployee.id}.svg`;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                URL.revokeObjectURL(url);
                                showToast('SVG exportado para LightBurn');
                              }}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-sm transition-colors shadow-sm"
                            >
                              <Download className="w-5 h-5" /> Exportar SVG (LightBurn)
                            </button>
                            
                            <button 
                              onClick={() => {
                                const svgContent = document.getElementById('gafete-svg-container')?.innerHTML;
                                if (!svgContent) return;
                                const win = window.open('', '_blank');
                                win?.document.write(`
                                  <html>
                                    <head>
                                      <title>Gafete - ${selectedEmployee.name}</title>
                                      <style>
                                        body { display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #fff; }
                                        @media print { @page { margin: 0; } }
                                      </style>
                                    </head>
                                    <body>
                                      ${svgContent}
                                      <script>setTimeout(() => window.print(), 500);</script>
                                    </body>
                                  </html>
                                `);
                              }}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors shadow-sm"
                            >
                              <Badge className="w-5 h-5" /> Imprimir / PDF
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeModalTab === 'biometria' && (
                      <div className="animate-in fade-in duration-200">
                        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-200 pb-2">
                          <Shield className="w-4 h-4" /> Registro Biométrico (FaceID)
                        </h4>
                        
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center gap-6">
                          <div className="text-center w-full">
                            <p className="font-bold text-slate-800 text-base">Autenticación Facial (Anti-Fraude)</p>
                            <p className="text-sm text-slate-500 mt-1">Registra el rostro del colaborador para evitar que otra persona cheque por él en el Kiosco.</p>
                          </div>

                          {selectedEmployee.faceDescriptor && selectedEmployee.faceDescriptor.length > 0 ? (
                            <div className="flex flex-col items-center gap-3 w-full">
                              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
                                <CheckCircle2 className="w-8 h-8" />
                              </div>
                              <p className="font-bold text-emerald-700">Rostro registrado correctamente</p>
                              <p className="text-xs text-emerald-600 text-center max-w-sm">La huella matemática del rostro está respaldada en la base de datos y lista para usarse en el kiosco.</p>
                              <button 
                                onClick={() => handleEnrollFace(null)}
                                className="text-sm text-slate-500 underline hover:text-slate-700 mt-4 font-medium transition-colors"
                              >
                                Volver a escanear rostro
                              </button>
                            </div>
                          ) : (
                            <FaceEnrollment 
                              employeeName={selectedEmployee.name}
                              onEnrollmentSuccess={handleEnrollFace} 
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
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

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    C.P. Fiscal (CFDI 4.0)
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="Ej. 06000"
                    value={newEmp.postalCode || ''}
                    onChange={(e) => setNewEmp({ ...newEmp, postalCode: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Tipo de Contrato LFT
                  </label>
                  <select
                    value={newEmp.contractType || 'Indeterminado'}
                    onChange={(e) => setNewEmp({ ...newEmp, contractType: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  >
                    <option value="Indeterminado">Tiempo Indeterminado</option>
                    <option value="Determinado">Tiempo Determinado</option>
                    <option value="Prueba">Periodo de Prueba / Capacitación</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
                    Tipo de Jornada LFT
                  </label>
                  <select
                    value={newEmp.shiftType || 'Diurna'}
                    onChange={(e) => setNewEmp({ ...newEmp, shiftType: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/40 focus:bg-white"
                  >
                    <option value="Diurna">Diurna (06:00 - 20:00)</option>
                    <option value="Nocturna">Nocturna (20:00 - 06:00)</option>
                    <option value="Mixta">Mixta</option>
                  </select>
                </div>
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

    </div>
  );
}
