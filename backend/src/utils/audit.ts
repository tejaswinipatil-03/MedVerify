import { pool } from '../db/connection.js';

export interface AuditActionParams {
  adminId: number;
  action: string;
  medicineId?: number | null;
  previousValue?: any;
  newValue?: any;
}

/**
 * Record an administrator action into the immutable audit_logs table.
 * Stores Admin ID, Action performed, Medicine ID, Timestamp (automatic),
 * Previous value where applicable, and New value where applicable.
 */
export async function recordAuditLog(params: AuditActionParams): Promise<void> {
  try {
    const { adminId, action, medicineId = null, previousValue = null, newValue = null } = params;

    const prevJson = previousValue !== null && previousValue !== undefined ? JSON.stringify(previousValue) : null;
    const newJson = newValue !== null && newValue !== undefined ? JSON.stringify(newValue) : null;

    try {
      await pool.query(
        `INSERT INTO audit_logs (admin_id, action, medicine_id, previous_value, new_value)
         VALUES (?, ?, ?, ?, ?)`,
        [adminId, action, medicineId, prevJson, newJson]
      );
    } catch (insertErr: any) {
      // If foreign key constraint fails (e.g. medicine already deleted), retry with medicine_id = null
      if (insertErr?.code === 'ER_NO_REFERENCED_ROW_2' || insertErr?.errno === 1452) {
        await pool.query(
          `INSERT INTO audit_logs (admin_id, action, medicine_id, previous_value, new_value)
           VALUES (?, ?, NULL, ?, ?)`,
          [adminId, action, prevJson, newJson]
        );
      } else {
        throw insertErr;
      }
    }
  } catch (error: any) {
    console.error('[AuditLog] Failed to record audit log:', error);
  }
}
