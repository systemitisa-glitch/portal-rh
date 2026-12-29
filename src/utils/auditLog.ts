import { syncSaveAudit } from '../services/api';

export interface AttendanceAuditEntry {
  id: string;
  timestamp: string;
  employeeId: string;
  employeeName: string;
  action: 'EDIT' | 'CREATE' | 'DELETE';
  field: string;
  oldValue: string;
  newValue: string;
  reason: string;
  actor: string;
}

const AUDIT_STORAGE_KEY = 'attendance_audit_log';

export function getAttendanceAudits(): AttendanceAuditEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function logAttendanceAudit(entry: Omit<AttendanceAuditEntry, 'id' | 'timestamp'>): AttendanceAuditEntry {
  const full: AttendanceAuditEntry = {
    ...entry,
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
  };
  const current = getAttendanceAudits();
  current.unshift(full);
  localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(current.slice(0, 500)));
  syncSaveAudit(full).catch(console.error);
  return full;
}
