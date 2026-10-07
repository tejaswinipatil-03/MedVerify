import { pool } from './connection.js';

/**
 * Migration to add blockchain verification columns to medicine_batches
 */
export async function migrateBlockchainColumns(): Promise<void> {
  try {
    const connection = await pool.getConnection();

    // Check existing columns in medicine_batches
    const [columns]: any = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medicine_batches'`
    );

    const columnNames = columns.map((c: any) => c.COLUMN_NAME);

    if (!columnNames.includes('blockchain_tx_hash')) {
      await connection.query(
        `ALTER TABLE medicine_batches 
         ADD COLUMN blockchain_tx_hash VARCHAR(66) NULL,
         ADD COLUMN blockchain_block_number INT NULL,
         ADD COLUMN blockchain_contract_address VARCHAR(42) NULL,
         ADD COLUMN blockchain_status ENUM('CONFIRMED', 'PENDING', 'FAILED', 'NOT_REGISTERED') DEFAULT 'NOT_REGISTERED',
         ADD COLUMN blockchain_registered_at TIMESTAMP NULL`
      );
      console.log('[Migration] Added blockchain verification columns to medicine_batches table.');
    } else {
      console.log('[Migration] Blockchain columns already present in medicine_batches table.');
    }

    connection.release();
  } catch (error) {
    console.error('[Migration] Failed to migrate blockchain columns:', error);
  }
}
