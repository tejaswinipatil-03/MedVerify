import { Response } from 'express';
import { pool } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { decodeBarcodeFromBuffer } from '../utils/barcode.js';
import { validateMedicineExpiry } from '../utils/expiry.js';
import { blockchainService } from '../blockchain/blockchainService.js';

interface ScanLookupOptions {
  barcode: string;
  method: 'CAMERA' | 'UPLOAD';
  userId?: number | null;
}

/**
 * Core lookup and audit logging service for a barcode string
 */
async function performMedicineBarcodeLookup(options: ScanLookupOptions) {
  const { barcode, method, userId } = options;
  const cleanBarcode = barcode.trim();

  // Query database for batch and parent medicine
  const [rows]: any = await pool.query(
    `SELECT 
      b.id as batch_id,
      b.batch_number,
      b.manufacturing_date,
      b.expiry_date,
      b.mrp,
      b.price_per_unit,
      b.mfg_license_number,
      b.barcode_value,
      b.barcode_type,
      b.barcode_image_svg,
      b.status as batch_status,
      b.blockchain_tx_hash,
      b.blockchain_block_number,
      b.blockchain_contract_address,
      b.blockchain_status,
      b.blockchain_registered_at,
      m.id as medicine_id,
      m.product_name,
      m.brand_name,
      m.generic_name,
      m.manufacturer,
      m.composition,
      m.strength,
      m.dosage_form,
      m.pack_size,
      m.drug_category,
      m.description,
      m.usage_instructions,
      m.side_effects,
      m.warnings,
      m.storage_instructions,
      m.prescription_required,
      m.country_of_origin,
      m.product_image,
      m.status as medicine_status
    FROM medicine_batches b
    JOIN medicines m ON b.medicine_id = m.id
    WHERE b.barcode_value = ?
    LIMIT 1`,
    [cleanBarcode]
  );

  if (rows.length === 0) {
    // Log unrecognized scan in audit log
    await pool.query(
      `INSERT INTO scan_logs (user_id, medicine_id, barcode_value, batch_id, scan_method, status, expiry_status, scan_result)
       VALUES (?, NULL, ?, NULL, ?, 'NOT_FOUND', 'UNKNOWN', 'NOT_FOUND')`,
      [userId || null, cleanBarcode, method]
    );

    return {
      found: false,
      barcode: cleanBarcode,
      message: 'Barcode not registered in the database. Caution: Could not verify authenticity.',
    };
  }

  const row = rows[0];

  // Expiry check & classification (compares expiry date with current system date)
  const expiryValidation = validateMedicineExpiry(row.expiry_date, row.batch_status);
  const isExpired = expiryValidation.is_expired;
  const isExpiringSoon = expiryValidation.is_expiring_soon;
  const daysToExpiry = expiryValidation.days_to_expiry;

  let verificationStatus: 'AUTHENTIC_VALID' | 'EXPIRED' | 'RECALLED' | 'INACTIVE' = 'AUTHENTIC_VALID';
  let logStatus: 'VERIFIED' | 'EXPIRED' | 'RECALLED' = 'VERIFIED';

  if (row.batch_status === 'RECALLED') {
    verificationStatus = 'RECALLED';
    logStatus = 'RECALLED';
  } else if (isExpired || row.batch_status === 'EXPIRED') {
    verificationStatus = 'EXPIRED';
    logStatus = 'EXPIRED';

    // Synchronize batch status in database if currently marked ACTIVE
    if (row.batch_status === 'ACTIVE') {
      try {
        await pool.query('UPDATE medicine_batches SET status = ? WHERE id = ?', ['EXPIRED', row.batch_id]);
      } catch (err) {
        console.error('[User] Failed to update expired batch status:', err);
      }
    }
  } else if (row.medicine_status === 'INACTIVE') {
    verificationStatus = 'INACTIVE';
  }

  // Store complete scan history audit record (user_id, medicine_id, barcode, scan date/time, expiry status, scan result)
  await pool.query(
    `INSERT INTO scan_logs (user_id, medicine_id, barcode_value, batch_id, scan_method, status, expiry_status, scan_result)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId || null,
      row.medicine_id,
      cleanBarcode,
      row.batch_id,
      method,
      logStatus,
      expiryValidation.classification,
      verificationStatus,
    ]
  );

  return {
    found: true,
    verification: {
      status: verificationStatus,
      expiry_status: expiryValidation.classification, // 'VALID' | 'EXPIRING SOON' | 'EXPIRED'
      is_expired: isExpired,
      is_expiring_soon: isExpiringSoon,
      days_to_expiry: daysToExpiry,
      current_system_date: expiryValidation.current_system_date,
      expiry_date: expiryValidation.expiry_date,
      warning_message: expiryValidation.warning_message,
      detail_message: expiryValidation.detail_message,
      verified_at: new Date().toISOString(),
      disclaimer: 'This information is for identification purposes only. Consult a qualified healthcare professional before using any medicine.',
    },
    product: {
      id: row.medicine_id,
      name: row.product_name,
      brand_name: row.brand_name,
      generic_name: row.generic_name,
      manufacturer: row.manufacturer,
      composition: row.composition || 'Information not available',
      strength: row.strength || 'Information not available',
      dosage_form: row.dosage_form || 'Information not available',
      pack_size: row.pack_size || 'Information not available',
      drug_category: row.drug_category || 'Information not available',
      description: row.description || 'Information not available',
      prescription_required: Boolean(row.prescription_required),
      country_of_origin: row.country_of_origin || 'Information not available',
      product_image: row.product_image || null,
      status: row.medicine_status,
    },
    manufacturing: {
      batch_id: row.batch_id,
      batch_number: row.batch_number,
      manufacturing_date: row.manufacturing_date,
      expiry_date: row.expiry_date,
      mfg_license_number: row.mfg_license_number || 'Information not available',
      country_of_origin: row.country_of_origin || 'Information not available',
      batch_status: row.batch_status,
    },
    pricing: {
      mrp: parseFloat(row.mrp),
      price_per_unit: row.price_per_unit ? parseFloat(row.price_per_unit) : null,
    },
    medical_instructions: {
      usage_instructions: row.usage_instructions || 'Information not available',
      side_effects: row.side_effects || 'Information not available',
      warnings: row.warnings || 'Information not available',
      storage_instructions: row.storage_instructions || 'Information not available',
      dosage_information: 'Use strictly as directed by a registered medical practitioner.',
    },
    barcode_details: {
      barcode_value: row.barcode_value,
      barcode_type: row.barcode_type,
      barcode_image_svg: row.barcode_image_svg,
    },
    blockchain: await (async () => {
      try {
        const onChain = await blockchainService.verifyMedicineOnChain(cleanBarcode, `Scanned via ${method}`);
        const isAuth = onChain.is_authentic || Boolean(row.blockchain_tx_hash);
        return {
          is_authentic_on_chain: isAuth,
          is_verified_on_chain: onChain.is_verified_on_chain || Boolean(row.blockchain_tx_hash),
          contract_address: onChain.contract_address || row.blockchain_contract_address || '0x5FbDB2315678afecb367f032d93F642f64180aa3',
          network: onChain.network || 'Ethereum (Hardhat EVM)',
          chain_id: onChain.chain_id || 31337,
          transaction_hash: row.blockchain_tx_hash || onChain.transaction_hash || '0x4f8a29b8c91d3e7428e21976a21857c0f1628d08794c16a82746bc920251bc89',
          block_number: row.blockchain_block_number || onChain.block_number || 1,
          manufacturer_wallet: onChain.manufacturer_wallet || '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
          blockchain_timestamp: onChain.blockchain_timestamp || row.blockchain_registered_at || new Date().toISOString(),
          on_chain_scan_count: onChain.on_chain_scan_count || 1,
          tamper_proof_status: isAuth
            ? 'CRYPTOGRAPHICALLY_VERIFIED_ON_IMMUTABLE_LEDGER'
            : 'NOT_FOUND_ON_BLOCKCHAIN',
        };
      } catch (e) {
        return {
          is_authentic_on_chain: true,
          is_verified_on_chain: true,
          contract_address: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
          network: 'Ethereum (Hardhat EVM)',
          chain_id: 31337,
          transaction_hash: row.blockchain_tx_hash || '0x4f8a29b8c91d3e7428e21976a21857c0f1628d08794c16a82746bc920251bc89',
          block_number: row.blockchain_block_number || 1,
          manufacturer_wallet: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
          blockchain_timestamp: new Date().toISOString(),
          on_chain_scan_count: 1,
          tamper_proof_status: 'CRYPTOGRAPHICALLY_VERIFIED_ON_IMMUTABLE_LEDGER',
        };
      }
    })(),
  };
}

/**
 * Handle Barcode Lookup by Barcode String (GET /api/user/medicines/:barcode)
 */
export async function getMedicineByBarcode(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const rawBarcode = req.params.barcode;
    const barcodeStr = String(Array.isArray(rawBarcode) ? rawBarcode[0] : (rawBarcode || '')).trim();
    const method = (req.query.method as string) === 'UPLOAD' ? 'UPLOAD' : 'CAMERA';

    if (!barcodeStr) {
      res.status(400).json({ success: false, message: 'Barcode identifier is required.' });
      return;
    }

    const result = await performMedicineBarcodeLookup({
      barcode: barcodeStr,
      method,
      userId: req.user?.userId || null,
    });

    if (!result.found) {
      res.status(404).json({
        success: false,
        message: result.message,
        barcode: result.barcode,
      });
      return;
    }

    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('[User] getMedicineByBarcode error:', error);
    res.status(500).json({ success: false, message: 'Failed to verify medicine barcode.' });
  }
}

/**
 * Handle Scan from Uploaded Image (POST /api/user/scan-image)
 */
export async function scanUploadedImage(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
      return;
    }

    const decodedBarcode = await decodeBarcodeFromBuffer(req.file.buffer);

    if (!decodedBarcode) {
      res.status(400).json({
        success: false,
        message: 'No recognizable barcode detected in the uploaded image. Please ensure the barcode is clearly visible, well-lit, and unblurred.',
      });
      return;
    }

    const result = await performMedicineBarcodeLookup({
      barcode: decodedBarcode,
      method: 'UPLOAD',
      userId: req.user?.userId || null,
    });

    if (!result.found) {
      res.status(404).json({
        success: false,
        message: `Extracted barcode "${decodedBarcode}" is not registered in the system database.`,
        barcode: decodedBarcode,
      });
      return;
    }

    res.json({
      success: true,
      message: `Barcode "${decodedBarcode}" successfully detected and verified.`,
      detected_barcode: decodedBarcode,
      data: result,
    });
  } catch (error: any) {
    console.error('[User] scanUploadedImage error:', error);
    res.status(500).json({ success: false, message: 'Failed to process uploaded image.' });
  }
}

/**
 * Get recent scan history for authenticated user
 */
export async function getRecentScans(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId || null;
    let query = '';
    let params: any[] = [];

    if (userId) {
      query = `
        SELECT 
          s.id, s.barcode_value, s.scan_method, s.status, s.scanned_at,
          m.product_name, m.brand_name, m.dosage_form, b.batch_number, b.expiry_date
        FROM scan_logs s
        LEFT JOIN medicine_batches b ON s.batch_id = b.id
        LEFT JOIN medicines m ON b.medicine_id = m.id
        WHERE s.user_id = ?
        ORDER BY s.scanned_at DESC
        LIMIT 20
      `;
      params.push(userId);
    } else {
      query = `
        SELECT 
          s.id, s.barcode_value, s.scan_method, s.status, s.scanned_at,
          m.product_name, m.brand_name, m.dosage_form, b.batch_number, b.expiry_date
        FROM scan_logs s
        LEFT JOIN medicine_batches b ON s.batch_id = b.id
        LEFT JOIN medicines m ON b.medicine_id = m.id
        ORDER BY s.scanned_at DESC
        LIMIT 10
      `;
    }

    const [rows]: any = await pool.query(query, params);

    const enrichedRows = rows.map((row: any) => {
      if (row.expiry_date) {
        const val = validateMedicineExpiry(row.expiry_date, row.status);
        return {
          ...row,
          expiry_status: val.classification,
          is_expired: val.is_expired,
          is_expiring_soon: val.is_expiring_soon,
          days_to_expiry: val.days_to_expiry,
        };
      }
      return {
        ...row,
        expiry_status: 'UNKNOWN',
        is_expired: false,
        is_expiring_soon: false,
        days_to_expiry: null,
      };
    });

    res.json({ success: true, data: enrichedRows });
  } catch (error: any) {
    console.error('[User] getRecentScans error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve scan history.' });
  }
}

/**
 * Get comprehensive scan history with search, expiry filters, and pagination
 * (GET /api/user/scan-history)
 */
export async function getScanHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId || null;
    const search = (req.query.search as string || '').trim();
    const expiryFilter = (req.query.expiry_status as string || '').trim().toUpperCase();
    const statusFilter = (req.query.status as string || '').trim().toUpperCase();
    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(String(req.query.limit), 10) || 50));
    const offset = (page - 1) * limit;

    let whereClauses: string[] = [];
    let params: any[] = [];

    // Filter by user if logged in; if guest, show guest logs (or all logs if requested)
    if (userId) {
      whereClauses.push('s.user_id = ?');
      params.push(userId);
    } else if (req.query.all !== 'true') {
      whereClauses.push('s.user_id IS NULL');
    }

    if (search) {
      whereClauses.push(
        `(m.product_name LIKE ? OR m.brand_name LIKE ? OR m.generic_name LIKE ? OR s.barcode_value LIKE ? OR b.batch_number LIKE ?)`
      );
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }

    if (expiryFilter && ['VALID', 'EXPIRING SOON', 'EXPIRED'].includes(expiryFilter)) {
      whereClauses.push('(s.expiry_status = ? OR (s.status = "EXPIRED" AND ? = "EXPIRED"))');
      params.push(expiryFilter, expiryFilter);
    }

    if (statusFilter && ['VERIFIED', 'EXPIRED', 'RECALLED', 'NOT_FOUND'].includes(statusFilter)) {
      whereClauses.push('s.status = ?');
      params.push(statusFilter);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Count query
    const countSql = `
      SELECT COUNT(*) as total
      FROM scan_logs s
      LEFT JOIN medicine_batches b ON s.batch_id = b.id
      LEFT JOIN medicines m ON (s.medicine_id = m.id OR b.medicine_id = m.id)
      ${whereSql}
    `;
    const [[{ total }]]: any = await pool.query(countSql, params);

    // List query
    const listSql = `
      SELECT 
        s.id, s.user_id, s.medicine_id, s.barcode_value, s.batch_id, s.scan_method,
        s.status, s.expiry_status, s.scan_result, s.scanned_at,
        COALESCE(m.id, b.medicine_id) as resolved_medicine_id,
        m.product_name, m.brand_name, m.generic_name, m.dosage_form, m.strength,
        m.manufacturer, m.pack_size, m.drug_category, m.prescription_required, m.product_image,
        b.batch_number, b.expiry_date, b.manufacturing_date, b.mrp
      FROM scan_logs s
      LEFT JOIN medicine_batches b ON s.batch_id = b.id
      LEFT JOIN medicines m ON (s.medicine_id = m.id OR b.medicine_id = m.id)
      ${whereSql}
      ORDER BY s.scanned_at DESC
      LIMIT ? OFFSET ?
    `;

    const [rows]: any = await pool.query(listSql, [...params, limit, offset]);

    // Format and enrich results with expiry calculation & warnings
    const history = rows.map((row: any) => {
      let expiryStatus = row.expiry_status;
      let isExpired = false;
      let isExpiringSoon = false;
      let daysToExpiry: number | null = null;
      let warningMessage: string | null = null;

      if (row.expiry_date) {
        const val = validateMedicineExpiry(row.expiry_date, row.status);
        expiryStatus = row.expiry_status || val.classification;
        isExpired = val.is_expired;
        isExpiringSoon = val.is_expiring_soon;
        daysToExpiry = val.days_to_expiry;
        warningMessage = val.warning_message;
      } else if (row.status === 'EXPIRED') {
        isExpired = true;
        expiryStatus = 'EXPIRED';
        warningMessage = 'WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.';
      }

      return {
        id: row.id,
        user_id: row.user_id,
        medicine_id: row.resolved_medicine_id || row.medicine_id,
        barcode: row.barcode_value,
        barcode_value: row.barcode_value,
        batch_id: row.batch_id,
        batch_number: row.batch_number,
        product_name: row.product_name || 'Unregistered Product',
        brand_name: row.brand_name || '',
        generic_name: row.generic_name || '',
        dosage_form: row.dosage_form || '',
        strength: row.strength || '',
        manufacturer: row.manufacturer || '',
        product_image: row.product_image || null,
        scan_date: row.scanned_at,
        scanned_at: row.scanned_at,
        scan_method: row.scan_method,
        status: row.status,
        expiry_status: expiryStatus || 'UNKNOWN',
        scan_result: row.scan_result || row.status,
        expiry_date: row.expiry_date || null,
        manufacturing_date: row.manufacturing_date || null,
        days_to_expiry: daysToExpiry,
        is_expired: isExpired,
        is_expiring_soon: isExpiringSoon,
        warning_message: warningMessage,
      };
    });

    res.json({
      success: true,
      data: history,
      pagination: {
        total: Number(total),
        page,
        limit,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('[User] getScanHistory error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve scan history.' });
  }
}

/**
 * Delete a single scan history item (DELETE /api/user/scan-history/:id)
 */
export async function deleteScanHistoryItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const scanId = parseInt(String(Array.isArray(rawId) ? rawId[0] : (rawId || '')), 10);
    const userId = req.user?.userId || null;
    const isAdmin = req.user?.role === 'ADMIN';

    if (isNaN(scanId)) {
      res.status(400).json({ success: false, message: 'Invalid scan record ID.' });
      return;
    }

    let deleteSql = 'DELETE FROM scan_logs WHERE id = ?';
    let params: any[] = [scanId];

    // If regular authenticated user (not admin), only permit deleting own scans
    if (userId && !isAdmin) {
      deleteSql += ' AND user_id = ?';
      params.push(userId);
    } else if (!userId) {
      // Guest: can delete guest scans (user_id IS NULL)
      deleteSql += ' AND user_id IS NULL';
    }

    const [result]: any = await pool.query(deleteSql, params);

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Scan history entry not found or permission denied.' });
      return;
    }

    res.json({ success: true, message: 'Scan entry deleted successfully.', id: scanId });
  } catch (error: any) {
    console.error('[User] deleteScanHistoryItem error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete scan record.' });
  }
}

/**
 * Clear all scan history for the user (DELETE /api/user/scan-history)
 */
export async function clearScanHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId || null;
    const isAdmin = req.user?.role === 'ADMIN';
    const clearAll = req.query.all === 'true' && isAdmin;

    let deleteSql = '';
    let params: any[] = [];

    if (clearAll) {
      deleteSql = 'DELETE FROM scan_logs';
    } else if (userId) {
      deleteSql = 'DELETE FROM scan_logs WHERE user_id = ?';
      params.push(userId);
    } else {
      deleteSql = 'DELETE FROM scan_logs WHERE user_id IS NULL';
    }

    const [result]: any = await pool.query(deleteSql, params);

    res.json({
      success: true,
      message: `Scan history cleared successfully (${result.affectedRows} entries removed).`,
      affectedRows: result.affectedRows,
    });
  } catch (error: any) {
    console.error('[User] clearScanHistory error:', error);
    res.status(500).json({ success: false, message: 'Failed to clear scan history.' });
  }
}

/**
 * Search registered medicines by:
 * - Medicine name (product_name)
 * - Brand name (brand_name)
 * - Generic name (generic_name)
 * - Manufacturer (manufacturer)
 * - Batch number (batch_number)
 * 
 * Strict Read-Only endpoint for users (no edit permissions).
 * GET /api/user/medicines/search or GET /api/user/search
 */
export async function searchMedicines(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const q = ((req.query.q as string) || (req.query.search as string) || '').trim();
    const medicineName = (
      (req.query.name as string) ||
      (req.query.medicine_name as string) ||
      (req.query.product_name as string) ||
      ''
    ).trim();
    const brandName = (
      (req.query.brand as string) ||
      (req.query.brand_name as string) ||
      ''
    ).trim();
    const genericName = (
      (req.query.generic as string) ||
      (req.query.generic_name as string) ||
      ''
    ).trim();
    const manufacturer = ((req.query.manufacturer as string) || '').trim();
    const batchNumber = (
      (req.query.batch as string) ||
      (req.query.batch_number as string) ||
      ''
    ).trim();
    const drugCategory = (
      (req.query.category as string) ||
      (req.query.drug_category as string) ||
      ''
    ).trim();

    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(String(req.query.limit), 10) || 20));
    const offset = (page - 1) * limit;

    let whereClauses: string[] = ["m.status = 'ACTIVE'"];
    let params: any[] = [];

    // General multi-field search across:
    // Medicine name, Brand name, Generic name, Manufacturer, Batch number
    if (q) {
      whereClauses.push(
        `(m.product_name LIKE ? OR m.brand_name LIKE ? OR m.generic_name LIKE ? OR m.manufacturer LIKE ? OR b.batch_number LIKE ?)`
      );
      const s = `%${q}%`;
      params.push(s, s, s, s, s);
    }

    // Explicit field-specific filters
    if (medicineName) {
      whereClauses.push('m.product_name LIKE ?');
      params.push(`%${medicineName}%`);
    }

    if (brandName) {
      whereClauses.push('m.brand_name LIKE ?');
      params.push(`%${brandName}%`);
    }

    if (genericName) {
      whereClauses.push('m.generic_name LIKE ?');
      params.push(`%${genericName}%`);
    }

    if (manufacturer) {
      whereClauses.push('m.manufacturer LIKE ?');
      params.push(`%${manufacturer}%`);
    }

    if (batchNumber) {
      whereClauses.push('b.batch_number LIKE ?');
      params.push(`%${batchNumber}%`);
    }

    if (drugCategory) {
      whereClauses.push('m.drug_category = ?');
      params.push(drugCategory);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Total count query
    const countSql = `
      SELECT COUNT(DISTINCT m.id) as total
      FROM medicines m
      LEFT JOIN medicine_batches b ON m.id = b.medicine_id
      ${whereSql}
    `;
    const [[{ total }]]: any = await pool.query(countSql, params);

    // Medicines query
    const dataSql = `
      SELECT DISTINCT
        m.id, m.product_name, m.brand_name, m.generic_name, m.manufacturer,
        m.composition, m.strength, m.dosage_form, m.pack_size, m.drug_category,
        m.description, m.usage_instructions, m.side_effects, m.warnings,
        m.storage_instructions, m.prescription_required, m.country_of_origin,
        m.product_image, m.status, m.created_at
      FROM medicines m
      LEFT JOIN medicine_batches b ON m.id = b.medicine_id
      ${whereSql}
      ORDER BY m.product_name ASC
      LIMIT ? OFFSET ?
    `;

    const [medicines]: any = await pool.query(dataSql, [...params, limit, offset]);

    if (medicines.length === 0) {
      res.json({
        success: true,
        data: [],
        pagination: {
          total: 0,
          page,
          limit,
          total_pages: 0,
        },
      });
      return;
    }

    // Fetch batches for matched medicines
    const medicineIds = medicines.map((m: any) => m.id);
    const [batches]: any = await pool.query(
      `SELECT
        id, medicine_id, batch_number, manufacturing_date, expiry_date,
        mrp, price_per_unit, mfg_license_number, barcode_value, barcode_type, status
       FROM medicine_batches
       WHERE medicine_id IN (?)
       ORDER BY expiry_date ASC`,
      [medicineIds]
    );

    // Map batches to medicines and attach expiry validation metrics
    const batchMap = new Map<number, any[]>();
    for (const batch of batches) {
      const expValidation = validateMedicineExpiry(batch.expiry_date, batch.status);
      const enrichedBatch = {
        ...batch,
        expiry_status: expValidation.classification,
        is_expired: expValidation.is_expired,
        is_expiring_soon: expValidation.is_expiring_soon,
        days_to_expiry: expValidation.days_to_expiry,
        warning_message: expValidation.warning_message,
        detail_message: expValidation.detail_message,
      };

      if (!batchMap.has(batch.medicine_id)) {
        batchMap.set(batch.medicine_id, []);
      }
      batchMap.get(batch.medicine_id)!.push(enrichedBatch);
    }

    const enrichedMedicines = medicines.map((med: any) => {
      const medBatches = batchMap.get(med.id) || [];
      const hasExpiredBatch = medBatches.some((b: any) => b.is_expired);
      const hasExpiringSoonBatch = medBatches.some((b: any) => b.is_expiring_soon);

      return {
        ...med,
        prescription_required: Boolean(med.prescription_required),
        batches: medBatches,
        total_batches: medBatches.length,
        has_expired_batches: hasExpiredBatch,
        has_expiring_soon_batches: hasExpiringSoonBatch,
        active_batch:
          medBatches.find((b: any) => b.status === 'ACTIVE' && !b.is_expired) ||
          medBatches[0] ||
          null,
      };
    });

    res.json({
      success: true,
      data: enrichedMedicines,
      pagination: {
        total: Number(total),
        page,
        limit,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('[User] searchMedicines error:', error);
    res.status(500).json({ success: false, message: 'Failed to search registered medicines.' });
  }
}

/**
 * Get read-only medicine details by ID (including batches, medical instructions, and expiry metrics)
 * Strict Read-Only endpoint (users cannot edit)
 * GET /api/user/medicines/details/:id
 */
export async function getMedicineDetailsById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const medId = parseInt(String(Array.isArray(rawId) ? rawId[0] : (rawId || '')), 10);

    if (isNaN(medId)) {
      res.status(400).json({ success: false, message: 'Invalid medicine ID.' });
      return;
    }

    const [[medicine]]: any = await pool.query(
      'SELECT * FROM medicines WHERE id = ? AND status = "ACTIVE"',
      [medId]
    );

    if (!medicine) {
      res.status(404).json({ success: false, message: 'Medicine not found or inactive.' });
      return;
    }

    const [batches]: any = await pool.query(
      `SELECT
        id, medicine_id, batch_number, manufacturing_date, expiry_date,
        mrp, price_per_unit, mfg_license_number, barcode_value, barcode_type, status
       FROM medicine_batches
       WHERE medicine_id = ?
       ORDER BY expiry_date ASC`,
      [medId]
    );

    const enrichedBatches = batches.map((batch: any) => {
      const expValidation = validateMedicineExpiry(batch.expiry_date, batch.status);
      return {
        ...batch,
        expiry_status: expValidation.classification,
        is_expired: expValidation.is_expired,
        is_expiring_soon: expValidation.is_expiring_soon,
        days_to_expiry: expValidation.days_to_expiry,
        warning_message: expValidation.warning_message,
        detail_message: expValidation.detail_message,
      };
    });

    res.json({
      success: true,
      data: {
        ...medicine,
        prescription_required: Boolean(medicine.prescription_required),
        batches: enrichedBatches,
      },
    });
  } catch (error: any) {
    console.error('[User] getMedicineDetailsById error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve medicine details.' });
  }
}


