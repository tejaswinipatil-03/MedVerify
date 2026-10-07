import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { ENV } from './config/env.js';
import { testDbConnection } from './db/connection.js';
import { migrateScanLogsTable } from './db/migrate_scan_history.js';
import { migrateAuditLogsTable } from './db/migrate_audit_logs.js';
import { migrateBlockchainColumns } from './db/migrate_blockchain.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import userRoutes from './routes/user.routes.js';
import blockchainRoutes from './routes/blockchain.routes.js';

const app = express();

// Ensure upload directory exists
if (!fs.existsSync(ENV.UPLOAD_DIR)) {
  fs.mkdirSync(ENV.UPLOAD_DIR, { recursive: true });
}

// Middleware
app.use(
  cors({
    origin: '*', // Allow web and mobile clients
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static uploads serving
app.use('/uploads', express.static(ENV.UPLOAD_DIR));

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Medicine Verification & Barcode Management API',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api/blockchain', blockchainRoutes);

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.method} ${req.originalUrl} not found.` });
});

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('[ServerError]', err);
  if (err.name === 'MulterError') {
    res.status(400).json({ success: false, message: `File upload error: ${err.message}` });
    return;
  }
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error occurred.',
  });
});

// Start Server
async function startServer() {
  const dbConnected = await testDbConnection();
  if (!dbConnected) {
    console.error('[Server] WARNING: Could not connect to database. Check MySQL settings.');
  } else {
    await migrateScanLogsTable();
    await migrateAuditLogsTable();
    await migrateBlockchainColumns();
  }

  app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(` Medicine Verification API running on port ${ENV.PORT}`);
    console.log(` URL: http://localhost:${ENV.PORT}`);
    console.log(` Health check: http://localhost:${ENV.PORT}/api/health`);
    console.log(`====================================================`);
  });
}

startServer();
