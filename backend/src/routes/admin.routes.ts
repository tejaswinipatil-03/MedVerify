import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import {
  getDashboardStats,
  getMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  addBatch,
  getBatchBarcode,
  updateBatchStatus,
  getAuditLogs,
} from '../controllers/admin.controller.js';
import { ENV } from '../config/env.js';

const router = Router();

// Ensure upload directory exists
if (!fs.existsSync(ENV.UPLOAD_DIR)) {
  fs.mkdirSync(ENV.UPLOAD_DIR, { recursive: true });
}

// Multer storage for product images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, ENV.UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `med-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    if (allowed.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WEBP) are permitted.'));
    }
  },
});

// Protect all admin routes
router.use(authenticate, requireAdmin);

router.get('/dashboard/stats', getDashboardStats);
router.get('/medicines', getMedicines);
router.get('/medicines/:id', getMedicineById);
router.post('/medicines', upload.single('product_image'), createMedicine);
router.put('/medicines/:id', upload.single('product_image'), updateMedicine);
router.delete('/medicines/:id', deleteMedicine);

router.post('/medicines/:id/batches', addBatch);
router.get('/batches/:batchId/barcode', getBatchBarcode);
router.put('/batches/:batchId/status', updateBatchStatus);

// Immutable Administrator Audit Log (Strict Read-Only)
router.get('/audit-logs', getAuditLogs);

export default router;
