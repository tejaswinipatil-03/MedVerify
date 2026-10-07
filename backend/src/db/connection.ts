import mysql from 'mysql2/promise';
import { ENV } from '../config/env.js';

export const pool = mysql.createPool({
  host: ENV.DB.HOST,
  port: ENV.DB.PORT,
  user: ENV.DB.USER,
  password: ENV.DB.PASSWORD,
  database: ENV.DB.NAME,
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  dateStrings: true, // Return dates as strings (YYYY-MM-DD) to prevent timezone distortion
});

export async function testDbConnection(): Promise<boolean> {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log(`[DB] Connected to MySQL database "${ENV.DB.NAME}" successfully.`);
    return true;
  } catch (error) {
    console.error('[DB] Database connection error:', error);
    return false;
  }
}
