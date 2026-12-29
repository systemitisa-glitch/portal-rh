import type { 
  Employee, 
  AttendanceRecord, 
  IncidentRecord, 
  OvertimeRecord, 
  PayrollRow, 
  CompanyConfig 
} from '../data/mockData';
import { getStoredData } from '../data/mockData';

function getApiUrl(): string {
  const config = getStoredData<CompanyConfig | null>('config', null);
  if (config && config.appsScriptUrl && config.appsScriptUrl.trim().length > 10) {
    return config.appsScriptUrl.trim();
  }
  return import.meta.env.VITE_APPS_SCRIPT_URL || '';
}

async function sendPostToAppsScript(action: string, payload: any): Promise<{ ok: boolean; message?: string; error?: string }> {
  const url = getApiUrl();
  if (!url || url.includes('AQUÍ_VA_TU_URL')) {
    console.warn(`[Sync Google Sheets] URL no configurada para acción: ${action}. Se mantiene en almacenamiento local.`);
    return { ok: false, error: 'URL de Google Apps Script no configurada' };
  }

  try {
    const postBody = {
      action,
      ...payload
    };

    // Usar text/plain evita que el navegador haga preflight OPTIONS y elimina errores de CORS en Google Apps Script
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(postBody),
      redirect: 'follow'
    });

    const data = await response.json();
    return data;
  } catch (err: any) {
    console.warn(`[Sync Google Sheets] Error al sincronizar ${action}:`, err);
    return { ok: false, error: err.message || 'Error de red con Google Sheets' };
  }
}

// 1. Empleados
export async function syncSaveEmployee(emp: Employee) {
  return await sendPostToAppsScript('saveEmployee', { employee: emp });
}

// 2. Asistencia
export async function syncSaveAttendance(record: AttendanceRecord) {
  return await sendPostToAppsScript('saveAttendance', { record });
}

// 3. Incidencias
export async function syncSaveIncident(incident: IncidentRecord) {
  return await sendPostToAppsScript('saveIncident', { incident });
}

export async function syncUpdateIncidentStatus(id: string, status: string, approver?: string) {
  return await sendPostToAppsScript('updateIncidentStatus', { id, status, approver });
}

// 4. Tiempo Extraordinario
export async function syncSaveOvertime(overtime: OvertimeRecord) {
  return await sendPostToAppsScript('saveOvertime', { overtime });
}

export async function syncUpdateOvertimeStatus(id: string, status: string, authorizedBy?: string) {
  return await sendPostToAppsScript('updateOvertimeStatus', { id, status, authorizedBy });
}

// 5. Prenómina
export async function syncSavePayroll(payrollRows: PayrollRow[], period: string) {
  const mappedRows = payrollRows.map((r: any) => ({
    ...r,
    absences: r.rawAbsences || r.absences,
    deducciones: r.deductions || r.deducciones
  }));
  return await sendPostToAppsScript('savePayroll', { payrollRows: mappedRows, period });
}

// 6. Configuración
export async function syncSaveConfig(config: CompanyConfig) {
  return await sendPostToAppsScript('saveConfig', { config });
}

// 7. Capacitación DC-3, Evaluaciones NOM-035, Activos EPP y Auditoría
export async function syncSaveTraining(training: any) {
  return await sendPostToAppsScript('saveTraining', { training });
}

export async function syncSaveEvaluation(evaluation: any) {
  return await sendPostToAppsScript('saveEvaluation', { evaluation });
}

export async function syncSaveAsset(asset: any) {
  return await sendPostToAppsScript('saveAsset', { asset });
}

export async function syncSaveAudit(audit: any) {
  return await sendPostToAppsScript('saveAudit', { audit });
}

export async function syncSaveCandidate(candidate: any) {
  return await sendPostToAppsScript('saveCandidate', { candidate });
}

export async function fetchFromAppsScript<T = any>(action: string): Promise<T[] | null> {
  const url = getApiUrl();
  if (!url || url.includes('AQUÍ_VA_TU_URL')) return null;
  try {
    const res = await fetch(`${url}?action=${encodeURIComponent(action)}&t=${Date.now()}`);
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}
