// Central mock data & LocalStorage state management for ITISA Portal RH

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: 'Activo' | 'Baja' | 'Permiso' | 'Incapacidad';
  curp: string;
  rfc: string;
  nss: string;
  hireDate: string;
  dailySalary: number;
  shift: string;
  workSchedule?: string;
  lunchSchedule?: string;
  emergencyContact: string;
  phone: string;
  bankAccount: string;
  faceDescriptor?: number[]; // Array of 128 floats for Face API
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  checkIn: string;
  lunchOut?: string;
  lunchIn?: string;
  checkOut?: string;
  status: 'A Tiempo' | 'Retardo Leve' | 'Retardo Mayor' | 'Falta' | 'Omisión Salida' | 'Permiso';
  shift: string;
  workHours: number;
  overtimeHours: number;
  notes?: string;
  verifiedByFace?: boolean;
  photoBase64?: string; // Fotografía capturada al momento de checar
  gpsLocation?: { lat: number; lng: number } | null;
}

export interface IncidentRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  type: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  status: 'Aprobado' | 'Pendiente' | 'Rechazado';
  folioIMSS?: string;
  reason: string;
  approver?: string;
  requestedAt: string;
}

export interface OvertimeRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  startTime: string;
  endTime: string;
  totalHours: number;
  type: 'Doble (LFT)' | 'Triple (LFT)';
  motive: string;
  status: 'Pendiente' | 'Autorizado' | 'Rechazado' | 'Pagado en Prenómina';
  authorizedBy?: string;
}

export interface PayrollRow {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  dailySalary: number;
  daysWorked: number;
  absences: number;
  lateMinutes: number;
  doubleOvertimeHours: number;
  doubleOvertimeAmount: number;
  tripleOvertimeHours: number;
  tripleOvertimeAmount: number;
  sundayPremium: number;
  bonuses: number;
  deductions: number;
  grossTotal: number;
  netEstimated: number;
}

export interface CompanyConfig {
  companyName: string;
  rfc: string;
  imssEmployerId: string;
  address: string;
  generalMinWage: number;
  borderMinWage: number;
  umaValue: number;
  vacationPremiumRate: number; // 25%
  minChristmasBonusDays: number; // 15 días
  checkInToleranceMins: number; // 10 mins
  customBenefits: { 
    id: string; 
    name: string; 
    type?: 'Dias' | 'Horas' | 'Monto' | 'Evento';
    amount?: number;
    frequency?: 'Anual' | 'Mensual' | 'Única vez';
    startDate?: string;
    endDate?: string;
  }[];
  shifts: {
    name: string;
    start: string;
    end: string;
    breakMins: number;
    isActive?: boolean;
  }[];
  holidays: {
    date: string;
    description: string;
  }[];
  appsScriptUrl: string;
}

// Initial default employees
export const initialEmployees: Employee[] = [
  {
    id: 'EMP-1001',
    name: 'Carlos Mendoza Ruiz',
    email: 'carlos.mendoza@itisa.com.mx',
    role: 'Supervisor de Planta',
    department: 'Producción',
    status: 'Activo',
    curp: 'MERC850412HDFNRR09',
    rfc: 'MERC8504129K1',
    nss: '12856478912',
    hireDate: '2021-03-15',
    dailySalary: 620.00,
    shift: 'Matutino (07:00 - 15:00)',
    emergencyContact: 'Patricia Ruiz (Esposa) - 55 4321 9876',
    phone: '55 1234 5678',
    bankAccount: '012180004567891234 (BBVA)'
  },
  {
    id: 'EMP-1002',
    name: 'María Elena Torres Cruz',
    email: 'maria.torres@itisa.com.mx',
    role: 'Especialista en Nómina',
    department: 'Recursos Humanos',
    status: 'Activo',
    curp: 'TOCM900918MDFRR05',
    rfc: 'TOCM9009187H3',
    nss: '34907182910',
    hireDate: '2022-06-01',
    dailySalary: 550.00,
    shift: 'Mixto (08:30 - 17:30)',
    emergencyContact: 'Fernando Torres (Padre) - 55 9876 5432',
    phone: '55 9876 1234',
    bankAccount: '002180009876543210 (Banamex)'
  },
  {
    id: 'EMP-1003',
    name: 'Jorge Luis Morales Soto',
    email: 'jorge.morales@itisa.com.mx',
    role: 'Técnico de Mantenimiento',
    department: 'Mantenimiento',
    status: 'Activo',
    curp: 'MOSJ881122HDFLR02',
    rfc: 'MOSJ8811225L9',
    nss: '56884321901',
    hireDate: '2023-01-10',
    dailySalary: 480.00,
    shift: 'Matutino (07:00 - 15:00)',
    emergencyContact: 'Sandra Morales (Hermana) - 55 3344 5566',
    phone: '55 5566 7788',
    bankAccount: '014180001234567890 (Santander)'
  },
  {
    id: 'EMP-1004',
    name: 'Diana Laura Ramos Vargas',
    email: 'diana.ramos@itisa.com.mx',
    role: 'Inspectora de Calidad',
    department: 'Calidad',
    status: 'Activo',
    curp: 'RAVD950228MDFNR07',
    rfc: 'RAVD9502284T2',
    nss: '78951234567',
    hireDate: '2023-08-15',
    dailySalary: 450.00,
    shift: 'Vespertino (15:00 - 23:00)',
    emergencyContact: 'Raúl Ramos (Padre) - 55 7788 9900',
    phone: '55 8899 0011',
    bankAccount: '072180007890123456 (Banorte)'
  },
  {
    id: 'EMP-1005',
    name: 'Roberto Gómez Estrada',
    email: 'roberto.gomez@itisa.com.mx',
    role: 'Operador de Maquinaria Pesada',
    department: 'Producción',
    status: 'Incapacidad',
    curp: 'GOER820714HDFRRS01',
    rfc: 'GOER8207143A8',
    nss: '12829012345',
    hireDate: '2019-11-04',
    dailySalary: 520.00,
    shift: 'Matutino (07:00 - 15:00)',
    emergencyContact: 'Carmen Soto (Esposa) - 55 6677 8899',
    phone: '55 4433 2211',
    bankAccount: '021180003456789012 (HSBC)'
  },
  {
    id: 'EMP-1006',
    name: 'Ana Sofía Castillo Vega',
    email: 'sofia.castillo@itisa.com.mx',
    role: 'Analista de Seguridad e Higiene',
    department: 'Seguridad Industrial',
    status: 'Activo',
    curp: 'CAVA940503MDFRS08',
    rfc: 'CAVA9405036B4',
    nss: '67948901234',
    hireDate: '2022-09-01',
    dailySalary: 580.00,
    shift: 'Mixto (08:30 - 17:30)',
    emergencyContact: 'Rosa Vega (Madre) - 55 1122 3344',
    phone: '55 2233 4455',
    bankAccount: '012180005678901234 (BBVA)'
  },
  {
    id: 'EMP-1007',
    name: 'Alejandro Navarrete Pinto',
    email: 'alejandro.navarrete@itisa.com.mx',
    role: 'Jefe de Almacén',
    department: 'Logística',
    status: 'Activo',
    curp: 'NAPA870319HDFRV04',
    rfc: 'NAPA8703198M2',
    nss: '89872345678',
    hireDate: '2020-05-18',
    dailySalary: 650.00,
    shift: 'Matutino (07:00 - 15:00)',
    emergencyContact: 'Maricela Navarrete (Hermana) - 55 7766 5544',
    phone: '55 6655 4433',
    bankAccount: '002180003456789123 (Banamex)'
  },
  {
    id: 'EMP-1008',
    name: 'Valeria Solís Luna',
    email: 'valeria.solis@itisa.com.mx',
    role: 'Contadora de Costos',
    department: 'Finanzas',
    status: 'Permiso',
    curp: 'SOLV921010MDFLL03',
    rfc: 'SOLV9210101C5',
    nss: '45920123456',
    hireDate: '2021-08-01',
    dailySalary: 680.00,
    shift: 'Mixto (08:30 - 17:30)',
    emergencyContact: 'Gabriel Solís (Esposo) - 55 9988 7766',
    phone: '55 8877 6655',
    bankAccount: '072180001234567891 (Banorte)'
  }
];

export const initialAttendance: AttendanceRecord[] = [
  {
    id: 'ATT-2026-001',
    employeeId: 'EMP-1001',
    employeeName: 'Carlos Mendoza Ruiz',
    department: 'Producción',
    date: '2026-09-09',
    checkIn: '06:55',
    lunchOut: '12:00',
    lunchIn: '12:30',
    checkOut: '15:05',
    status: 'A Tiempo',
    shift: 'Matutino',
    workHours: 8.0,
    overtimeHours: 0
  },
  {
    id: 'ATT-2026-002',
    employeeId: 'EMP-1002',
    employeeName: 'María Elena Torres Cruz',
    department: 'Recursos Humanos',
    date: '2026-09-09',
    checkIn: '08:42',
    lunchOut: '14:00',
    lunchIn: '15:00',
    checkOut: '17:35',
    status: 'Retardo Leve',
    shift: 'Mixto',
    workHours: 7.8,
    overtimeHours: 0,
    notes: 'Retardo de 12 minutos por tráfico en periferia'
  },
  {
    id: 'ATT-2026-003',
    employeeId: 'EMP-1003',
    employeeName: 'Jorge Luis Morales Soto',
    department: 'Mantenimiento',
    date: '2026-09-09',
    checkIn: '06:50',
    lunchOut: '12:00',
    lunchIn: '12:30',
    checkOut: '18:30',
    status: 'A Tiempo',
    shift: 'Matutino',
    workHours: 11.0,
    overtimeHours: 3.0,
    notes: 'Tiempo extra autorizado para cambio de rodamientos Prensa 4'
  },
  {
    id: 'ATT-2026-004',
    employeeId: 'EMP-1004',
    employeeName: 'Diana Laura Ramos Vargas',
    department: 'Calidad',
    date: '2026-09-09',
    checkIn: '14:58',
    lunchOut: '18:00',
    lunchIn: '18:30',
    checkOut: '23:02',
    status: 'A Tiempo',
    shift: 'Vespertino',
    workHours: 8.0,
    overtimeHours: 0
  },
  {
    id: 'ATT-2026-005',
    employeeId: 'EMP-1005',
    employeeName: 'Roberto Gómez Estrada',
    department: 'Producción',
    date: '2026-09-09',
    checkIn: '--:--',
    checkOut: '--:--',
    status: 'Permiso',
    shift: 'Matutino',
    workHours: 0,
    overtimeHours: 0,
    notes: 'Incapacidad médica IMSS en curso'
  },
  {
    id: 'ATT-2026-006',
    employeeId: 'EMP-1006',
    employeeName: 'Ana Sofía Castillo Vega',
    department: 'Seguridad Industrial',
    date: '2026-09-09',
    checkIn: '08:25',
    lunchOut: '13:30',
    lunchIn: '14:30',
    checkOut: '17:30',
    status: 'A Tiempo',
    shift: 'Mixto',
    workHours: 8.0,
    overtimeHours: 0
  },
  {
    id: 'ATT-2026-007',
    employeeId: 'EMP-1007',
    employeeName: 'Alejandro Navarrete Pinto',
    department: 'Logística',
    date: '2026-09-09',
    checkIn: '07:15',
    lunchOut: '12:00',
    lunchIn: '12:30',
    checkOut: '17:00',
    status: 'Retardo Leve',
    shift: 'Matutino',
    workHours: 9.2,
    overtimeHours: 2.0,
    notes: 'Recepción extemporánea de embarque de acero'
  },
  {
    id: 'ATT-2026-008',
    employeeId: 'EMP-1008',
    employeeName: 'Valeria Solís Luna',
    department: 'Finanzas',
    date: '2026-09-09',
    checkIn: '--:--',
    checkOut: '--:--',
    status: 'Permiso',
    shift: 'Mixto',
    workHours: 0,
    overtimeHours: 0,
    notes: 'Permiso con goce por trámite bancario'
  }
];

export const initialIncidents: IncidentRecord[] = [
  {
    id: 'INC-2026-101',
    employeeId: 'EMP-1005',
    employeeName: 'Roberto Gómez Estrada',
    department: 'Producción',
    type: 'Incapacidad IMSS',
    startDate: '2026-09-05',
    endDate: '2026-09-12',
    daysCount: 7,
    status: 'Aprobado',
    folioIMSS: 'IMSS-HGZ24-99881',
    reason: 'Riesgo de trabajo (Esguince de tobillo grado 1 en maniobra de carga)',
    approver: 'Dra. Méndez / RH ITISA',
    requestedAt: '2026-09-05 10:15'
  },
  {
    id: 'INC-2026-102',
    employeeId: 'EMP-1001',
    employeeName: 'Carlos Mendoza Ruiz',
    department: 'Producción',
    type: 'Vacaciones LFT',
    startDate: '2026-09-18',
    endDate: '2026-09-23',
    daysCount: 5,
    status: 'Aprobado',
    reason: 'Período vacacional anual correspondiente al 3er año laboral (Reforma Vacaciones Dignas)',
    approver: 'Ing. Fernando Varela (Gerente Planta)',
    requestedAt: '2026-09-02 14:20'
  },
  {
    id: 'INC-2026-103',
    employeeId: 'EMP-1008',
    employeeName: 'Valeria Solís Luna',
    department: 'Finanzas',
    type: 'Permiso con Goce',
    startDate: '2026-09-09',
    endDate: '2026-09-09',
    daysCount: 1,
    status: 'Aprobado',
    reason: 'Asistencia presencial a trámite notarial de la empresa en SAT',
    approver: 'Lic. Mariana Garza (Directora Finanzas)',
    requestedAt: '2026-09-08 09:30'
  },
  {
    id: 'INC-2026-104',
    employeeId: 'EMP-1003',
    employeeName: 'Jorge Luis Morales Soto',
    department: 'Mantenimiento',
    type: 'Falta Justificada',
    startDate: '2026-09-01',
    endDate: '2026-09-01',
    daysCount: 1,
    status: 'Aprobado',
    reason: 'Emergencia médica familiar comprobada con receta del IMSS',
    approver: 'María Elena Torres (RH)',
    requestedAt: '2026-09-02 08:00'
  },
  {
    id: 'INC-2026-105',
    employeeId: 'EMP-1004',
    employeeName: 'Diana Laura Ramos Vargas',
    department: 'Calidad',
    type: 'Vacaciones LFT',
    startDate: '2026-09-28',
    endDate: '2026-10-02',
    daysCount: 5,
    status: 'Pendiente',
    reason: 'Disfrute de 5 días de vacaciones por antigüedad',
    requestedAt: '2026-09-09 11:45'
  }
];

export const initialOvertime: OvertimeRecord[] = [
  {
    id: 'HEX-2026-01',
    employeeId: 'EMP-1003',
    employeeName: 'Jorge Luis Morales Soto',
    department: 'Mantenimiento',
    date: '2026-09-09',
    startTime: '15:30',
    endTime: '18:30',
    totalHours: 3.0,
    type: 'Doble (LFT)',
    motive: 'Mantenimiento correctivo urgente a grúa viajera nave central',
    status: 'Autorizado',
    authorizedBy: 'Ing. Fernando Varela'
  },
  {
    id: 'HEX-2026-02',
    employeeId: 'EMP-1007',
    employeeName: 'Alejandro Navarrete Pinto',
    department: 'Logística',
    date: '2026-09-09',
    startTime: '15:00',
    endTime: '17:00',
    totalHours: 2.0,
    type: 'Doble (LFT)',
    motive: 'Descarga y estibado de 3 plataformas de durmientes de concreto',
    status: 'Autorizado',
    authorizedBy: 'Ing. Fernando Varela'
  },
  {
    id: 'HEX-2026-03',
    employeeId: 'EMP-1001',
    employeeName: 'Carlos Mendoza Ruiz',
    department: 'Producción',
    date: '2026-09-07',
    startTime: '15:00',
    endTime: '19:00',
    totalHours: 4.0,
    type: 'Doble (LFT)',
    motive: 'Supervisión de fraguado especial turno nocturno',
    status: 'Autorizado',
    authorizedBy: 'Ing. Fernando Varela'
  },
  {
    id: 'HEX-2026-04',
    employeeId: 'EMP-1004',
    employeeName: 'Diana Laura Ramos Vargas',
    department: 'Calidad',
    date: '2026-09-11',
    startTime: '23:00',
    endTime: '02:00',
    totalHours: 3.0,
    type: 'Triple (LFT)',
    motive: 'Inspección de resistencia a compresión por lote crítico de exportación',
    status: 'Pendiente'
  }
];

export const initialCompanyConfig: CompanyConfig = {
  companyName: 'ITISA - Impulsora Tlaxcalteca de Industrias S.A. de C.V.',
  rfc: 'ITI850101AB2',
  imssEmployerId: 'Y6512345108',
  address: 'Carretera Federal México - Veracruz Km 125, Tlaxcala / CDMX',
  generalMinWage: 248.93,
  borderMinWage: 374.89,
  umaValue: 108.57,
  vacationPremiumRate: 0.25,
  minChristmasBonusDays: 15,
  checkInToleranceMins: 10,
  customBenefits: [],
  shifts: [
    { name: 'Diurno (07:00 a 17:00)', start: '07:00', end: '17:00', breakMins: 60, isActive: true },
    { name: 'Diurno (08:00 a 18:00)', start: '08:00', end: '18:00', breakMins: 60, isActive: true },
    { name: 'Nocturno', start: '23:00', end: '07:00', breakMins: 30, isActive: false }
  ],
  holidays: [
    { date: '2026-01-01', description: 'Año Nuevo' },
    { date: '2026-02-02', description: 'Día de la Constitución (Primer lunes)' },
    { date: '2026-03-16', description: 'Natalicio de Benito Juárez (Tercer lunes)' },
    { date: '2026-05-01', description: 'Día del Trabajo' },
    { date: '2026-09-16', description: 'Día de la Independencia de México' },
    { date: '2026-10-01', description: 'Transmisión del Poder Ejecutivo Federal' },
    { date: '2026-11-16', description: 'Revolución Mexicana (Tercer lunes)' },
    { date: '2026-12-25', description: 'Navidad' }
  ],
  appsScriptUrl: import.meta.env.VITE_APPS_SCRIPT_URL || 'https://script.google.com/macros/s/AKfycbxXEsnjqHOZ3k7UBjZ5fVR4IaeZBrFsraLIQXQ2Tfl55PvIKCy9jyLMiO97_OVcW6erTA/exec'
};

// Helper storage functions
export function getStoredData<T>(key: string, defaultValue: T): T {
  try {
    const saved = localStorage.getItem(`itisa_portal_${key}`);
    if (!saved) return defaultValue;
    return JSON.parse(saved);
  } catch {
    return defaultValue;
  }
}

export function saveStoredData<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`itisa_portal_${key}`, JSON.stringify(value));
  } catch (err) {
    console.error('Error saving to localStorage:', err);
  }
}
