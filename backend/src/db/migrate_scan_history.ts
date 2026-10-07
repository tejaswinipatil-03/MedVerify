import { pool } from './connection.js';

export async function migrateScanLogsTable() {
  console.log('[Migration] Ensuring scan_logs table columns for Scan History feature...');

  try {
    const [columns]: any = await pool.query('DESCRIBE scan_logs');
    const columnNames = columns.map((c: any) => c.Field);

    if (!columnNames.includes('medicine_id')) {
      await pool.query('ALTER TABLE scan_logs ADD COLUMN medicine_id INT NULL AFTER user_id');
      console.log('[Migration] Added column medicine_id to scan_logs');
      try {
        await pool.query(
          'ALTER TABLE scan_logs ADD CONSTRAINT fk_scan_logs_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL'
        );
      } catch (fkErr: any) {
        console.warn('[Migration] Could not add fk constraint (may already exist):', fkErr.message);
      }
    }

    if (!columnNames.includes('expiry_status')) {
      await pool.query('ALTER TABLE scan_logs ADD COLUMN expiry_status VARCHAR(32) NULL AFTER status');
      console.log('[Migration] Added column expiry_status to scan_logs');
    }

    if (!columnNames.includes('scan_result')) {
      await pool.query('ALTER TABLE scan_logs ADD COLUMN scan_result VARCHAR(255) NULL AFTER expiry_status');
      console.log('[Migration] Added column scan_result to scan_logs');
    }

    console.log('[Migration] scan_logs table successfully verified and updated.');
  } catch (error: any) {
    console.error('[Migration] Failed to migrate scan_logs table:', error);
  }
}

if (process.argv[1]?.includes('migrate_scan_history')) {
  migrateScanLogsTable().then(() => process.exit(0)).catch(() => process.exit(1));
}
