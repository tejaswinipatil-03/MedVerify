import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { optionalAuth } from '../middleware/auth.js';
import {
  getMedicineByBarcode,
  scanUploadedImage,
  getRecentScans,
  getScanHistory,
  deleteScanHistoryItem,
  clearScanHistory,
  searchMedicines,
  getMedicineDetailsById,
} from '../controllers/user.controller.js';

const router = Router();

// In-memory multer storage for immediate barcode decoding from image buffer
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|bmp|gif/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    if (allowed.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Please upload a valid image format (JPG, PNG, WEBP, BMP).'));
    }
  },
});

// User routes (support both authenticated and guest scanning with optional user tracking)
router.use(optionalAuth);

// Medicine search - Strictly READ-ONLY for users (no edit permissions)
// Searches across Medicine name, Brand name, Generic name, Manufacturer, and Batch number
router.get('/search', searchMedicines);
router.get('/medicines/search', searchMedicines);
router.get('/medicines/details/:id', getMedicineDetailsById);

// Option 1 & Direct Lookup: lookup by extracted barcode string
router.get('/medicines/:barcode', getMedicineByBarcode);

// Option 2: Upload photo / gallery image for backend detection
router.post('/scan-image', memoryUpload.single('image'), scanUploadedImage);

// Recent scan history
router.get('/recent-scans', getRecentScans);

// Comprehensive scan history (view, search, filter, paginate)
router.get('/scan-history', getScanHistory);

// Delete single scan item
router.delete('/scan-history/:id', deleteScanHistoryItem);

// Clear entire scan history
router.delete('/scan-history', clearScanHistory);

export default router;
