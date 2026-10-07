import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const ENV = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB: {
    HOST: process.env.DB_HOST || 'localhost',
    PORT: parseInt(process.env.DB_PORT || '3306', 10),
    USER: process.env.DB_USER || 'root',
    PASSWORD: process.env.DB_PASSWORD || 'Tejaswini@03',
    NAME: process.env.DB_NAME || 'medicine_verification_db',
  },
  JWT: {
    SECRET: process.env.JWT_SECRET || 'super_secret_medicine_verify_jwt_key_2026_secure!',
    EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  },
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
};
