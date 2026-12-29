// ============================================================================
// PORTAL RH ITISA - BACKEND GOOGLE APPS SCRIPT
// Conector Completo a Google Sheets & Google Drive
// Versión: 3.0 (Lectura y Escritura en Tiempo Real de Todo el Portal RH)
// ============================================================================

const SHEET_ID = '1O_E1w41qFz3aNKtbfVl2fZh7068yPcmKiIS7GMn16Eg';
const FOLDER_ID = '1WUzu-YaPOcSqImmL-RkQbHx8aGWb8nR8';

// ============================================================================
// FUNCIÓN DE CONFIGURACIÓN INICIAL (Ejecutar una vez para crear las 8 hojas)
// ============================================================================
function setupDatabase() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  
  // 1. Empleados y Expedientes
  createSheetWithHeaders(ss, 'Empleados', [
    'id', 'name', 'email', 'role', 'department', 'status', 
    'curp', 'rfc', 'nss', 'fecha_ingreso', 'salario_diario', 
    'turno', 'horario_laboral', 'horario_comida', 'contacto_emergencia', 'telefono', 'cuenta_bancaria',
    'face_descriptor'
  ], '#1e40af');

  // 1b. Usuarios y Credenciales
  createSheetWithHeaders(ss, 'Usuarios', [
    'empleado_id', 'usuario', 'password_hash', 'password_salt',
    'rol', 'estado', 'ultimo_acceso', 'debe_cambiar_password'
  ], '#334155');

  // 2. Control de Asistencia y Checador
  createSheetWithHeaders(ss, 'Asistencia', [
    'id', 'empleado_id', 'nombre', 'departamento', 'fecha', 
    'hora_entrada', 'salida_comida', 'entrada_comida', 'hora_salida', 
    'estatus', 'turno', 'horas_laboradas', 'horas_extras', 'notas',
    'verificado_face', 'gps_lat', 'gps_lng'
  ], '#047857');

  // 3. Incidencias y Permisos
  createSheetWithHeaders(ss, 'Incidencias', [
    'id', 'empleado_id', 'nombre', 'departamento', 'tipo', 
    'fecha_inicio', 'fecha_fin', 'dias', 'estatus', 
    'folio_imss', 'motivo', 'autorizado_por', 'fecha_solicitud'
  ], '#7c3aed');

  // 4. Horas Extras LFT
  createSheetWithHeaders(ss, 'Tiempo_Extra', [
    'id', 'empleado_id', 'nombre', 'departamento', 'fecha', 
    'hora_inicio', 'hora_fin', 'total_horas', 'tipo_lft', 
    'motivo_operativo', 'estatus', 'autorizado_por'
  ], '#d97706');

  // 5. Prenómina Quincenal
  createSheetWithHeaders(ss, 'Prenomina', [
    'id', 'periodo', 'empleado_id', 'nombre', 'departamento', 
    'salario_diario', 'dias_trabajados', 'ausencias', 
    'horas_dobles', 'monto_dobles', 'horas_triples', 'monto_triples', 
    'prima_dominical', 'bonos', 'deducciones', 'total_bruto', 'neto_estimado'
  ], '#0284c7');

  // 6. Vacaciones Dignas
  createSheetWithHeaders(ss, 'Vacaciones', [
    'empleado_id', 'nombre', 'departamento', 'fecha_ingreso', 
    'antiguedad_anios', 'dias_derecho_lft', 'dias_gozados', 
    'dias_disponibles', 'prima_vacacional'
  ], '#059669');

  // 7. Finiquitos y Bajas
  createSheetWithHeaders(ss, 'Bajas_Finiquitos', [
    'id', 'empleado_id', 'nombre', 'departamento', 'fecha_ingreso', 
    'fecha_baja', 'tipo_separacion', 'motivo', 'salario_diario', 
    'subtotal_finiquito', 'subtotal_indemnizaciones', 'total_liquidar', 
    'checklist_activos', 'estatus_idse_imss'
  ], '#dc2626');

  // 8. Configuraciones
  createSheetWithHeaders(ss, 'Configuraciones', [
    'parametro', 'valor', 'categoria', 'descripcion', 'ultima_actualizacion'
  ], '#475569');

  // 10. Capacitación DC-3
  createSheetWithHeaders(ss, 'Capacitacion_DC3', [
    'id', 'empleado_id', 'nombre', 'curso', 'folio_dc3', 'horas', 'fecha_termino', 'vigencia', 'instructor'
  ], '#0f766e');

  // 11. Evaluaciones y NOM-035
  createSheetWithHeaders(ss, 'Evaluaciones_NOM035', [
    'id', 'empleado_id', 'nombre', 'tipo', 'periodo', 'puntaje', 'nivel_riesgo', 'observaciones', 'fecha'
  ], '#6d28d9');

  // 12. Activos y EPP
  createSheetWithHeaders(ss, 'Activos_EPP', [
    'id', 'empleado_id', 'nombre', 'categoria', 'articulo', 'serie_talla', 'fecha_entrega', 'estado'
  ], '#b45309');

  // 13. Bitácora de Auditoría
  createSheetWithHeaders(ss, 'Auditoria_Asistencia', [
    'id', 'timestamp', 'empleado_id', 'nombre', 'accion', 'campo', 'valor_anterior', 'valor_nuevo', 'motivo', 'actor'
  ], '#334155');

  // 14. Reclutamiento y Selección (ATS)
  createSheetWithHeaders(ss, 'Reclutamiento', [
    'id', 'vacante', 'departamento', 'candidato', 'telefono', 'correo', 'pretension_salarial', 'etapa', 'entrevista_fecha', 'notas', 'fecha_postulacion'
  ], '#0369a1');

  // 9. Departamentos
  createSheetWithHeaders(ss, 'Departamentos', [
    'id', 'nombre_departamento', 'jefe_departamento'
  ], '#a21caf');

  // Eliminar Hoja 1 vacía si existe
  const defaultSheet = ss.getSheetByName('Hoja 1');
  if (defaultSheet && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet); } catch(e) {}
  }

  // Poblar datos demo si está vacío
  seedInitialData(ss);
  Logger.log('Base de datos inicializada correctamente');
}

function createSheetWithHeaders(ss, sheetName, headers, headerColor) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setFontColor('#ffffff')
      .setBackground(headerColor || '#3b82f6')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }
}

function seedInitialData(ss) {
  const sheetEmp = ss.getSheetByName('Empleados');
  if (sheetEmp && sheetEmp.getLastRow() <= 1) {
    sheetEmp.getRange(2, 1, 8, 15).setValues([
      ['EMP-1001', 'Carlos Mendoza Ruiz', 'carlos.mendoza@itisa.com.mx', 'Supervisor de Planta', 'Producción', 'Activo', 'MERC850412HDFNRR09', 'MERC8504129K1', '12856478912', '2021-03-15', 620, 'Matutino (07:00 - 15:00)', 'Patricia Ruiz - 55 4321 9876', '55 1234 5678', '012180004567891234 (BBVA)'],
      ['EMP-1002', 'María Elena Torres Cruz', 'maria.torres@itisa.com.mx', 'Especialista en Nómina', 'Recursos Humanos', 'Activo', 'TOCM900918MDFRR05', 'TOCM9009187H3', '34907182910', '2022-06-01', 550, 'Mixto (08:30 - 17:30)', 'Fernando Torres - 55 9876 5432', '55 9876 1234', '002180009876543210 (Banamex)'],
      ['EMP-1003', 'Jorge Luis Morales Soto', 'jorge.morales@itisa.com.mx', 'Técnico de Mantenimiento', 'Mantenimiento', 'Activo', 'MOSJ881122HDFLR02', 'MOSJ8811225L9', '56884321901', '2023-01-10', 480, 'Matutino (07:00 - 15:00)', 'Sandra Morales - 55 3344 5566', '55 5566 7788', '014180001234567890 (Santander)'],
      ['EMP-1004', 'Diana Laura Ramos Vargas', 'diana.ramos@itisa.com.mx', 'Inspectora de Calidad', 'Calidad', 'Activo', 'RAVD950228MDFNR07', 'RAVD9502284T2', '78951234567', '2023-08-15', 450, 'Vespertino (15:00 - 23:00)', 'Raúl Ramos - 55 7788 9900', '55 8899 0011', '072180007890123456 (Banorte)'],
      ['EMP-1005', 'Roberto Gómez Estrada', 'roberto.gomez@itisa.com.mx', 'Operador de Maquinaria Pesada', 'Producción', 'Incapacidad', 'GOER820714HDFRRS01', 'GOER8207143A8', '12829012345', '2019-11-04', 520, 'Matutino (07:00 - 15:00)', 'Carmen Soto - 55 6677 8899', '55 4433 2211', '021180003456789012 (HSBC)'],
      ['EMP-1006', 'Ana Sofía Castillo Vega', 'sofia.castillo@itisa.com.mx', 'Analista de Seguridad e Higiene', 'Seguridad Industrial', 'Activo', 'CAVA940503MDFRS08', 'CAVA9405036B4', '67948901234', '2022-09-01', 580, 'Mixto (08:30 - 17:30)', 'Rosa Vega - 55 1122 3344', '55 2233 4455', '012180005678901234 (BBVA)'],
      ['EMP-1007', 'Alejandro Navarrete Pinto', 'alejandro.navarrete@itisa.com.mx', 'Jefe de Almacén', 'Logística', 'Activo', 'NAPA870319HDFRV04', 'NAPA8703198M2', '89872345678', '2020-05-18', 650, 'Matutino (07:00 - 15:00)', 'Maricela Navarrete - 55 7766 5544', '55 6655 4433', '002180003456789123 (Banamex)'],
      ['EMP-1008', 'Valeria Solís Luna', 'valeria.solis@itisa.com.mx', 'Contadora de Costos', 'Finanzas', 'Permiso', 'SOLV921010MDFLL03', 'SOLV9210101C5', '45920123456', '2021-08-01', 680, 'Mixto (08:30 - 17:30)', 'Gabriel Solís - 55 9988 7766', '55 8877 6655', '072180001234567891 (Banorte)']
    ]);
  }

  const sheetDept = ss.getSheetByName('Departamentos');
  if (sheetDept && sheetDept.getLastRow() <= 1) {
    sheetDept.getRange(2, 1, 7, 3).setValues([
      ['DEP-001', 'Producción', 'Carlos Mendoza Ruiz'],
      ['DEP-002', 'Mantenimiento', 'Jorge Luis Morales Soto'],
      ['DEP-003', 'Calidad', 'Diana Laura Ramos Vargas'],
      ['DEP-004', 'Recursos Humanos', 'María Elena Torres Cruz'],
      ['DEP-005', 'Logística', 'Alejandro Navarrete Pinto'],
      ['DEP-006', 'Finanzas', 'Valeria Solís Luna'],
      ['DEP-007', 'Seguridad Industrial', 'Ana Sofía Castillo Vega']
    ]);
  }
}

// ============================================================================
// API REST - GET (Consultas de datos)
// ============================================================================
function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : 'ping';
  
  try {
    switch(action) {
      case 'getEmployees': return getSheetDataAsJson('Empleados');
      case 'getDepartments': return getSheetDataAsJson('Departamentos');
      case 'getAttendance': return getSheetDataAsJson('Asistencia');
      case 'getIncidents': return getSheetDataAsJson('Incidencias');
      case 'getOvertime': return getSheetDataAsJson('Tiempo_Extra');
      case 'getPayroll': return getSheetDataAsJson('Prenomina');
      case 'getVacations': return getSheetDataAsJson('Vacaciones');
      case 'getSettlements': return getSheetDataAsJson('Bajas_Finiquitos');
      case 'getConfig': return getSheetDataAsJson('Configuraciones');
      case 'getTrainings': return getSheetDataAsJson('Capacitacion_DC3');
      case 'getEvaluations': return getSheetDataAsJson('Evaluaciones_NOM035');
      case 'getAssets': return getSheetDataAsJson('Activos_EPP');
      case 'getAudits': return getSheetDataAsJson('Auditoria_Asistencia');
      case 'getCandidates': return getSheetDataAsJson('Reclutamiento');
      case 'setup':
        setupDatabase();
        return createJsonResponse({ ok: true, message: 'Base de datos creada exitosamente' });
      case 'ping':
      default:
        return createJsonResponse({ 
          status: 'ok', 
          message: 'API Portal RH ITISA activa',
          timestamp: new Date().toISOString()
        });
    }
  } catch (err) {
    return createJsonResponse({ error: err.toString() });
  }
}

// ============================================================================
// API REST - POST (Guardar y Actualizar Registros de Todo el Portal)
// ============================================================================
function doPost(e) {
  try {
    let payload = {};
    if (e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (ex) {
        payload = e.parameter || {};
      }
    } else {
      payload = e.parameter || {};
    }

    const action = e.parameter?.action || payload.action;
    const ss = SpreadsheetApp.openById(SHEET_ID);

        // 1a. LOGIN DE USUARIO
    if (action === 'login') {
      const empId = payload.empId || e.parameter.empId;
      const password = payload.password || e.parameter.password;
      if (!empId || !password) return createJsonResponse({ error: 'Credenciales incompletas' });
      
      const sheet = ss.getSheetByName('Usuarios');
      if (!sheet) return createJsonResponse({ error: 'Hoja Usuarios no encontrada' });
      
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const rowId = String(data[i][0]).trim().toLowerCase();
        const rowUsuario = String(data[i][1]).trim().toLowerCase();
        const inputId = String(empId).trim().toLowerCase();
        
        if (rowId !== inputId && rowUsuario !== inputId) continue;
        
        const estatus = String(data[i][6]).toLowerCase();
        if (estatus !== 'activo' && estatus !== 'true') {
          return createJsonResponse({ error: 'Usuario desactivado.' });
        }
        
        const storedHash = String(data[i][2] || '');
        let inputHash = '';
        try { inputHash = Utilities.base64Encode(String(password), Utilities.Charset.UTF_8); } catch(e) {}
        
        const match = (storedHash === password) || (storedHash === inputHash) || (storedHash === Utilities.base64Encode(String(password)));
        if (!match) return createJsonResponse({ error: 'Contraseña incorrecta. (Debug: expected ' + storedHash + ' got ' + inputHash + ')' });
        
        sheet.getRange(i + 1, 9).setValue(new Date()); // ultimo_acceso
        
        const sheetEmp = ss.getSheetByName('Empleados');
        let empData = {};
        if (sheetEmp && String(data[i][4]).toLowerCase() !== 'admin') {
          const empRows = sheetEmp.getDataRange().getValues();
          const empHeaders = empRows[0];
          for (let j = 1; j < empRows.length; j++) {
            if (String(empRows[j][0]).trim().toLowerCase() === rowId) {
              empHeaders.forEach((h, idx) => { empData[h] = empRows[j][idx]; });
              break;
            }
          }
        }
        
        return createJsonResponse({
          ok: true,
          empleado_id: data[i][0],
          usuario: data[i][1],
          nombre: data[i][5],
          rol: data[i][4],
          es_temporal: String(data[i][3]) === 'temp',
          empleado: empData
        });
      }
      return createJsonResponse({ error: 'Usuario no encontrado.' });
    }

    // 1b. CREAR USUARIO DE COLABORADOR
    if (action === 'createUser') {
      const u = payload.user || payload;
      const sheet = ss.getSheetByName('Usuarios');
      if (!sheet) return createJsonResponse({ error: 'Hoja Usuarios no encontrada' });

      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] == u.empleado_id) {
          sheet.getRange(i + 1, 3).setValue(Utilities.base64Encode(String(u.password_temp || 'itisa123'), Utilities.Charset.UTF_8));
          sheet.getRange(i + 1, 4).setValue('temp');
          sheet.getRange(i + 1, 7).setValue(u.activo !== false ? 'Activo' : 'Inactivo');
          return createJsonResponse({ ok: true, message: 'Contrasena temporal actualizada', id: u.empleado_id });
        }
      }

      sheet.appendRow([
        u.empleado_id, // id
        u.empleado_id, // usuario
        Utilities.base64Encode(String(u.password_temp || 'itisa123'), Utilities.Charset.UTF_8), // password_hash
        'temp',  // password_salt
        'colaborador', // rol
        u.nombre || '', // nombre
        'Activo', // estatus
        new Date(), // fecha_creacion
        '', // ultimo_acceso
        u.creado_por || 'RH Admin' // creado_por
      ]);
      return createJsonResponse({ ok: true, message: 'Usuario creado', id: u.empleado_id });
    }

    // 1c. CAMBIAR CONTRASENA
    if (action === 'changePassword') {
      const empId = payload.empleado_id;
      const newPass = payload.nueva_password;
      if (!empId || !newPass) return createJsonResponse({ error: 'Datos incompletos' });

      const sheet = ss.getSheetByName('Usuarios');
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] == empId) {
          sheet.getRange(i + 1, 3).setValue(Utilities.base64Encode(String(newPass), Utilities.Charset.UTF_8));
          sheet.getRange(i + 1, 4).setValue('');
          sheet.getRange(i + 1, 9).setValue(new Date());
          return createJsonResponse({ ok: true, message: 'Contrasena actualizada' });
        }
      }
      return createJsonResponse({ error: 'Usuario no encontrado' });
    }

    // 1d. SOLICITAR RESET DE CONTRASENA
    if (action === 'requestPasswordReset') {
      const empId = payload.empId;
      if (!empId) return createJsonResponse({ error: 'ID de Empleado requerido' });

      const sheet = ss.getSheetByName('Usuarios');
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const rowId = String(data[i][0]).trim().toLowerCase();
        if (rowId === String(empId).trim().toLowerCase()) {
          const ticket = 'TCK-' + Math.floor(1000 + Math.random() * 9000);
          sheet.getRange(i + 1, 4).setValue(ticket);
          return createJsonResponse({ ok: true, ticket: ticket });
        }
      }
      return createJsonResponse({ error: 'Usuario no encontrado' });
    }

    // 1e. COMPLETAR RESET DE CONTRASENA
    if (action === 'completePasswordReset') {
      const { ticket, curp, newPassword } = payload;
      if (!ticket || !curp || !newPassword) return createJsonResponse({ error: 'Datos incompletos' });

      const sheet = ss.getSheetByName('Usuarios');
      const data = sheet.getDataRange().getValues();
      let empIdToReset = null;
      let rowIndex = -1;

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][3]).trim() === String(ticket).trim()) {
          empIdToReset = data[i][0];
          rowIndex = i + 1;
          break;
        }
      }

      if (!empIdToReset) return createJsonResponse({ error: 'Ticket inválido o expirado' });

      const sheetEmp = ss.getSheetByName('Empleados');
      const empData = sheetEmp.getDataRange().getValues();
      let curpMatch = false;
      const headers = empData[0];
      const curpColIdx = headers.findIndex(h => String(h).toLowerCase() === 'curp');

      for (let j = 1; j < empData.length; j++) {
        if (String(empData[j][0]).trim().toLowerCase() === String(empIdToReset).trim().toLowerCase()) {
          if (curpColIdx !== -1 && String(empData[j][curpColIdx]).trim().toLowerCase() === String(curp).trim().toLowerCase()) {
            curpMatch = true;
          }
          break;
        }
      }

      if (!curpMatch) return createJsonResponse({ error: 'Validación CURP fallida.' });

      sheet.getRange(rowIndex, 3).setValue(Utilities.base64Encode(String(newPassword), Utilities.Charset.UTF_8));
      sheet.getRange(rowIndex, 4).setValue('');
      sheet.getRange(rowIndex, 9).setValue(new Date());

      return createJsonResponse({ ok: true, message: 'Contrasena restablecida con exito' });
    }

    // 1. GUARDAR O ACTUALIZAR EMPLEADO
    if (action === 'saveEmployee') {
      const emp = payload.employee || payload;
      const sheet = ss.getSheetByName('Empleados');
      if (!sheet) return createJsonResponse({ error: 'Hoja Empleados no encontrada' });

      // Verificar si ya existe por ID
      const data = sheet.getDataRange().getValues();
      let rowIndex = -1;
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] == emp.id) {
          rowIndex = i + 1;
          break;
        }
      }

      const rowValues = [
        emp.id || 'EMP-' + Date.now(),
        emp.name || '',
        emp.email || '',
        emp.role || '',
        emp.department || '',
        emp.status || 'Activo',
        emp.curp || '',
        emp.rfc || '',
        emp.nss || '',
        emp.hireDate || emp.fecha_ingreso || new Date(),
        emp.dailySalary || emp.salario_diario || 0,
        emp.shift || emp.turno || 'Diurno',
        emp.workSchedule || emp.horario_laboral || '',
        emp.lunchSchedule || emp.horario_comida || '',
        emp.emergencyContact || emp.contacto_emergencia || '',
        emp.phone || emp.telefono || '',
        emp.bankAccount || emp.cuenta_bancaria || '',
        emp.faceDescriptor ? JSON.stringify(emp.faceDescriptor) : ''
      ];

      if (rowIndex > 0) {
        sheet.getRange(rowIndex, 1, 1, rowValues.length).setValues([rowValues]);
        return createJsonResponse({ ok: true, message: 'Empleado actualizado en Sheets', id: emp.id });
      } else {
        sheet.appendRow(rowValues);
        return createJsonResponse({ ok: true, message: 'Empleado insertado en Sheets', id: rowValues[0] });
      }
    }

    // 2. GUARDAR CHECADA DE ASISTENCIA
    if (action === 'saveAttendance') {
      const r = payload.record || payload;
      const sheet = ss.getSheetByName('Asistencia');
      if (!sheet) return createJsonResponse({ error: 'Hoja Asistencia no encontrada' });

      sheet.appendRow([
        r.id || 'ATT-' + Date.now(),
        r.employeeId || '',
        r.employeeName || '',
        r.department || '',
        r.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
        r.checkIn || '',
        r.lunchOut || '',
        r.lunchIn || '',
        r.checkOut || '',
        r.status || 'A Tiempo',
        r.shift || '',
        r.workHours || 8,
        r.overtimeHours || 0,
        r.notes || '',
        r.verifiedByFace ? 'SÍ' : 'NO',
        r.gpsLocation ? r.gpsLocation.lat : '',
        r.gpsLocation ? r.gpsLocation.lng : ''
      ]);
      return createJsonResponse({ ok: true, message: 'Checada registrada en Sheets' });
    }

    // 3. GUARDAR SOLICITUD DE INCIDENCIA
    if (action === 'saveIncident') {
      const inc = payload.incident || payload;
      const sheet = ss.getSheetByName('Incidencias');
      if (!sheet) return createJsonResponse({ error: 'Hoja Incidencias no encontrada' });

      sheet.appendRow([
        inc.id || 'INC-' + Date.now(),
        inc.employeeId || '',
        inc.employeeName || '',
        inc.department || '',
        inc.type || '',
        inc.startDate || '',
        inc.endDate || '',
        inc.daysCount || 1,
        inc.status || 'Pendiente',
        inc.folioIMSS || '',
        inc.reason || '',
        inc.approver || '',
        inc.requestedAt || new Date()
      ]);
      return createJsonResponse({ ok: true, message: 'Incidencia guardada en Sheets' });
    }

    // 4. ACTUALIZAR ESTATUS DE INCIDENCIA (APROBAR / RECHAZAR)
    if (action === 'updateIncidentStatus') {
      const sheet = ss.getSheetByName('Incidencias');
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] == payload.id) {
          sheet.getRange(i + 1, 9).setValue(payload.status); // Columna estatus
          if (payload.approver) sheet.getRange(i + 1, 12).setValue(payload.approver); // Columna autorizado_por
          return createJsonResponse({ ok: true, message: 'Estatus de incidencia actualizado en Sheets' });
        }
      }
      return createJsonResponse({ ok: false, message: 'Incidencia no encontrada' });
    }

    // 5. GUARDAR TIEMPO EXTRAORDINARIO
    if (action === 'saveOvertime') {
      const ot = payload.overtime || payload;
      const sheet = ss.getSheetByName('Tiempo_Extra');
      if (!sheet) return createJsonResponse({ error: 'Hoja Tiempo_Extra no encontrada' });

      sheet.appendRow([
        ot.id || 'HEX-' + Date.now(),
        ot.employeeId || '',
        ot.employeeName || '',
        ot.department || '',
        ot.date || '',
        ot.startTime || '',
        ot.endTime || '',
        ot.totalHours || 0,
        ot.type || 'Doble (LFT)',
        ot.motive || '',
        ot.status || 'Pendiente',
        ot.authorizedBy || ''
      ]);
      return createJsonResponse({ ok: true, message: 'Tiempo extra guardado en Sheets' });
    }

    // 6. ACTUALIZAR ESTATUS DE TIEMPO EXTRA
    if (action === 'updateOvertimeStatus') {
      const sheet = ss.getSheetByName('Tiempo_Extra');
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] == payload.id) {
          sheet.getRange(i + 1, 11).setValue(payload.status);
          if (payload.authorizedBy) sheet.getRange(i + 1, 12).setValue(payload.authorizedBy);
          return createJsonResponse({ ok: true, message: 'Tiempo extra actualizado en Sheets' });
        }
      }
      return createJsonResponse({ ok: false, message: 'Registro de tiempo extra no encontrado' });
    }

    // 7. GUARDAR DISPERSIÓN DE PRENÓMINA
    if (action === 'savePayroll') {
      const sheet = ss.getSheetByName('Prenomina');
      const rows = payload.payrollRows || [payload];
      rows.forEach(r => {
        sheet.appendRow([
          r.id || 'PAY-' + Date.now(),
          payload.period || '2026-Q1-SEP',
          r.employeeId || '',
          r.employeeName || '',
          r.department || '',
          r.dailySalary || 0,
          r.daysWorked || 15,
          r.absences || 0,
          r.doubleOvertimeHours || 0,
          r.doubleOvertimeAmount || 0,
          r.tripleOvertimeHours || 0,
          r.tripleOvertimeAmount || 0,
          r.sundayPremium || 0,
          r.bonuses || 0,
          r.deducciones || 0,
          r.grossTotal || 0,
          r.netEstimated || 0
        ]);
      });
      return createJsonResponse({ ok: true, message: 'Prenómina guardada en Sheets' });
    }

    // 8. GUARDAR CONFIGURACIÓN
    if (action === 'saveConfig') {
      const conf = payload.config || payload;
      const sheet = ss.getSheetByName('Configuraciones');
      if (sheet) {
        sheet.appendRow([
          'ajuste_portal_' + Date.now(),
          JSON.stringify(conf),
          'Portal General',
          'Configuración guardada desde el Portal Web',
          new Date()
        ]);
      }
      return createJsonResponse({ ok: true, message: 'Configuración guardada en Sheets' });
    }

    // 8b. CAPACITACIÓN DC-3
    if (action === 'saveTraining') {
      const t = payload.training || payload;
      const sheet = ss.getSheetByName('Capacitacion_DC3');
      if (sheet) {
        sheet.appendRow([
          t.id, t.employeeId, t.employeeName, t.courseName, t.dc3Folio,
          t.hours, t.completionDate, t.expiryDate || 'Permanente', t.instructor || ''
        ]);
      }
      return createJsonResponse({ ok: true, message: 'Capacitación DC-3 guardada en Sheets' });
    }

    // 8c. EVALUACIONES Y NOM-035
    if (action === 'saveEvaluation') {
      const ev = payload.evaluation || payload;
      const sheet = ss.getSheetByName('Evaluaciones_NOM035');
      if (sheet) {
        sheet.appendRow([
          ev.id, ev.employeeId, ev.employeeName, ev.type, ev.period,
          ev.score, ev.riskLevel, ev.notes || '', ev.date
        ]);
      }
      return createJsonResponse({ ok: true, message: 'Evaluación guardada en Sheets' });
    }

    // 8d. ACTIVOS Y EPP
    if (action === 'saveAsset') {
      const a = payload.asset || payload;
      const sheet = ss.getSheetByName('Activos_EPP');
      if (sheet) {
        const data = sheet.getDataRange().getValues();
        for (let i = 1; i < data.length; i++) {
          if (data[i][0] == a.id) {
            sheet.getRange(i + 1, 8).setValue(a.status);
            return createJsonResponse({ ok: true, message: 'Activo actualizado en Sheets' });
          }
        }
        sheet.appendRow([
          a.id, a.employeeId, a.employeeName, a.category, a.itemName,
          a.serialNumber || 'S/N', a.assignedDate, a.status
        ]);
      }
      return createJsonResponse({ ok: true, message: 'Activo guardado en Sheets' });
    }

    // 8e. BITÁCORA DE AUDITORÍA
    if (action === 'saveAudit') {
      const aud = payload.audit || payload;
      const sheet = ss.getSheetByName('Auditoria_Asistencia');
      if (sheet) {
        sheet.appendRow([
          aud.id, aud.timestamp, aud.employeeId, aud.employeeName, aud.action,
          aud.field, aud.oldValue || '', aud.newValue || '', aud.reason || '', aud.actor || 'Admin'
        ]);
      }
      return createJsonResponse({ ok: true, message: 'Auditoría guardada en Sheets' });
    }

    // 8f. RECLUTAMIENTO Y SELECCIÓN (ATS)
    if (action === 'saveCandidate') {
      const c = payload.candidate || payload;
      const sheet = ss.getSheetByName('Reclutamiento');
      if (sheet) {
        const data = sheet.getDataRange().getValues();
        for (let i = 1; i < data.length; i++) {
          if (data[i][0] == c.id) {
            sheet.getRange(i + 1, 8).setValue(c.stage);
            sheet.getRange(i + 1, 9).setValue(c.interviewDate || '');
            sheet.getRange(i + 1, 10).setValue(c.notes || '');
            return createJsonResponse({ ok: true, message: 'Candidato actualizado en Sheets' });
          }
        }
        sheet.appendRow([
          c.id, c.vacancy, c.department, c.candidateName, c.phone || '',
          c.email || '', c.expectedSalary || 0, c.stage, c.interviewDate || '',
          c.notes || '', c.appliedDate
        ]);
      }
      return createJsonResponse({ ok: true, message: 'Candidato guardado en Sheets' });
    }


    // 9. SUBIR DOCUMENTO DE EXPEDIENTE (Colaborador)
    if (action === 'uploadDocument') {
      const { empleado_id, doc_name, file_base64, file_mime, file_name } = payload;
      if (!empleado_id || !doc_name || !file_base64) {
        return createJsonResponse({ error: 'Faltan datos: empleado_id, doc_name, file_base64' });
      }

      // 1. Guardar el archivo en Google Drive
      let fileUrl = '';
      try {
        const folder = DriveApp.getFolderById(FOLDER_ID);
        
        // Crear subcarpeta del empleado si no existe
        let empFolder;
        const subFolders = folder.getFoldersByName(empleado_id);
        if (subFolders.hasNext()) {
          empFolder = subFolders.next();
        } else {
          empFolder = folder.createFolder(empleado_id);
        }

        const decoded = Utilities.base64Decode(file_base64);
        const blob = Utilities.newBlob(decoded, file_mime || 'application/octet-stream', file_name || doc_name);
        const driveFile = empFolder.createFile(blob);
        driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        fileUrl = driveFile.getUrl();
      } catch (driveErr) {
        return createJsonResponse({ error: 'Error al guardar en Drive: ' + driveErr.toString() });
      }

      // 2. Marcar el documento como entregado en la hoja Empleados
      const empSheet = ss.getSheetByName('Empleados');
      if (empSheet) {
        const data = empSheet.getDataRange().getValues();
        const headers = data[0];
        const idCol = headers.indexOf('id');
        const docsColName = 'expediente_docs';
        let docsCol = headers.indexOf(docsColName);

        // Si no existe la columna, crearla
        if (docsCol === -1) {
          empSheet.getRange(1, headers.length + 1).setValue(docsColName);
          docsCol = headers.length;
          data[0].push(docsColName);
        }

        for (let i = 1; i < data.length; i++) {
          if (String(data[i][idCol]) === String(empleado_id)) {
            let docsObj = {};
            const rawDocs = data[i][docsCol];
            if (rawDocs) {
              try { docsObj = JSON.parse(rawDocs); } catch(e) { docsObj = {}; }
            }
            docsObj[doc_name] = true;
            empSheet.getRange(i + 1, docsCol + 1).setValue(JSON.stringify(docsObj));
            break;
          }
        }
      }

      return createJsonResponse({ ok: true, url: fileUrl, message: 'Documento subido correctamente.' });
    }

    return createJsonResponse({ error: 'Acción no reconocida: ' + action });
  } catch(err) {
    return createJsonResponse({ error: err.toString() });
  }
}

// ============================================================================
// FUNCIONES AUXILIARES
// ============================================================================
function getSheetDataAsJson(sheetName) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    return createJsonResponse({ 
      error: 'Hoja ' + sheetName + ' no encontrada en Google Sheets. Corre setupDatabase() primero.' 
    });
  }
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return createJsonResponse([]);

  const headers = data[0];
  const list = [];
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let obj = {};
    headers.forEach((header, index) => {
      let val = row[index];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      obj[header] = val;
    });
    list.push(obj);
  }
  
  return createJsonResponse(list);
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doOptions(e) {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.JSON);
}


