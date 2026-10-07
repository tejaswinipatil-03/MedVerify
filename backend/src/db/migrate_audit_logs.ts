import { pool } from './connection.js';

export async function migrateAuditLogsTable() {
  console.log('[Migration] Ensuring audit_logs table for Administrator Actions...');

  try {
    const createTableSql = `
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        action VARCHAR(100) NOT NULL,
        medicine_id INT NULL,
        previous_value JSON NULL,
        new_value JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_audit_logs_admin FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_audit_logs_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL,
        INDEX idx_audit_admin (admin_id),
        INDEX idx_audit_medicine (medicine_id),
        INDEX idx_audit_action (action),
        INDEX idx_audit_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createTableSql);
    console.log('[Migration] audit_logs table successfully verified and ready.');
  } catch (error: any) {
    console.error('[Migration] Failed to migrate audit_logs table:', error);
  }
}

if (process.argv[1]?.includes('migrate_audit_logs')) {
  migrateAuditLogsTable().then(() => process.exit(0)).catch(() => process.exit(1));
}
