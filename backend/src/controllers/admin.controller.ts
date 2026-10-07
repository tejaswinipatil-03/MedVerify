import { Response } from 'express';
import { pool } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import {
  generateUniqueBarcodeValue,
  generateBarcodeSvg,
  generateBarcodePngBuffer,
} from '../utils/barcode.js';
import { recordAuditLog } from '../utils/audit.js';
import { blockchainService } from '../blockchain/blockchainService.js';

/**
 * Get aggregated dashboard statistics
 */
export async function getDashboardStats(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const [[{ total_medicines }]]: any = await pool.query(
      'SELECT COUNT(*) as total_medicines FROM medicines'
    );
    const [[{ total_batches, active_batches, expired_batches, recalled_batches }]]: any = await pool.query(
      `SELECT 
        COUNT(*) as total_batches,
        SUM(CASE WHEN status = 'ACTIVE' AND expiry_date >= CURDATE() THEN 1 ELSE 0 END) as active_batches,
        SUM(CASE WHEN status = 'EXPIRED' OR expiry_date < CURDATE() THEN 1 ELSE 0 END) as expired_batches,
        SUM(CASE WHEN status = 'RECALLED' THEN 1 ELSE 0 END) as recalled_batches
       FROM medicine_batches`
    );
    const [[{ expiring_soon }]]: any = await pool.query(
      `SELECT COUNT(*) as expiring_soon FROM medicine_batches 
       WHERE expiry_date >= CURDATE() AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL 90 DAY)`
    );
    const [[{ total_scans }]]: any = await pool.query(
      'SELECT COUNT(*) as total_scans FROM scan_logs'
    );

    const [recentBatches]: any = await pool.query(
      `SELECT b.id as batch_id, b.batch_number, b.mrp, b.price_per_unit, b.expiry_date, b.barcode_value, b.status as batch_status,
              m.id as medicine_id, m.product_name, m.brand_name, m.dosage_form, b.created_at
       FROM medicine_batches b
       JOIN medicines m ON b.medicine_id = m.id
       ORDER BY b.created_at DESC LIMIT 5`
    );

    res.json({
      success: true,
      stats: {
        total_medicines: total_medicines || 0,
        total_batches: total_batches || 0,
        active_batches: active_batches || 0,
        expired_batches: expired_batches || 0,
        recalled_batches: recalled_batches || 0,
        expiring_soon: expiring_soon || 0,
        total_scans: total_scans || 0,
      },
      recent_batches: recentBatches,
    });
  } catch (error: any) {
    console.error('[Admin] getDashboardStats error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve dashboard statistics.' });
  }
}

/**
 * List all medicines with search, filtering, and pagination
 */
export async function getMedicines(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const search = (req.query.search as string) || '';
    const category = (req.query.category as string) || '';
    const status = (req.query.status as string) || '';
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;

    let whereClauses: string[] = [];
    let params: any[] = [];

    if (search.trim()) {
      whereClauses.push(
        `(m.product_name LIKE ? OR m.brand_name LIKE ? OR m.generic_name LIKE ? OR m.manufacturer LIKE ? OR b.barcode_value LIKE ? OR b.batch_number LIKE ?)`
      );
      const s = `%${search.trim()}%`;
      params.push(s, s, s, s, s, s);
    }

    if (category.trim()) {
      whereClauses.push('m.drug_category = ?');
      params.push(category.trim());
    }

    if (status.trim()) {
      whereClauses.push('m.status = ?');
      params.push(status.trim());
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Count total query
    const countSql = `
      SELECT COUNT(DISTINCT m.id) as total
      FROM medicines m
      LEFT JOIN medicine_batches b ON m.id = b.medicine_id
      ${whereSql}
    `;
    const [[{ total }]]: any = await pool.query(countSql, params);

    // List query
    const listSql = `
      SELECT 
        m.*,
        COUNT(b.id) as batch_count,
        MAX(b.created_at) as latest_batch_date,
        (
          SELECT JSON_OBJECT(
            'id', b2.id,
            'batch_number', b2.batch_number,
            'barcode_value', b2.barcode_value,
            'expiry_date', b2.expiry_date,
            'mrp', b2.mrp,
            'status', b2.status,
            'blockchain_tx_hash', b2.blockchain_tx_hash,
            'blockchain_block_number', b2.blockchain_block_number,
            'blockchain_status', b2.blockchain_status
          )
          FROM medicine_batches b2
          WHERE b2.medicine_id = m.id
          ORDER BY b2.created_at DESC
          LIMIT 1
        ) as latest_batch
      FROM medicines m
      LEFT JOIN medicine_batches b ON m.id = b.medicine_id
      ${whereSql}
      GROUP BY m.id
      ORDER BY m.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const [rows]: any = await pool.query(listSql, [...params, limit, offset]);

    const formattedRows = rows.map((r: any) => ({
      ...r,
      prescription_required: Boolean(r.prescription_required),
      latest_batch: typeof r.latest_batch === 'string' ? JSON.parse(r.latest_batch) : r.latest_batch,
    }));

    res.json({
      success: true,
      data: formattedRows,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('[Admin] getMedicines error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve medicines.' });
  }
}

/**
 * Get single medicine details along with all associated batches
 */
export async function getMedicineById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, message: 'Invalid medicine ID.' });
      return;
    }

    const [medicines]: any = await pool.query('SELECT * FROM medicines WHERE id = ? LIMIT 1', [id]);
    if (medicines.length === 0) {
      res.status(404).json({ success: false, message: 'Medicine not found.' });
      return;
    }

    const medicine = medicines[0];
    medicine.prescription_required = Boolean(medicine.prescription_required);

    const [batches]: any = await pool.query(
      `SELECT id, medicine_id, batch_number, manufacturing_date, expiry_date, mrp, price_per_unit,
              mfg_license_number, barcode_value, barcode_type, barcode_image_svg, status,
              blockchain_tx_hash, blockchain_block_number, blockchain_status, blockchain_registered_at, created_at, updated_at
       FROM medicine_batches
       WHERE medicine_id = ?
       ORDER BY created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      medicine: {
        ...medicine,
        batches,
      },
    });
  } catch (error: any) {
    console.error('[Admin] getMedicineById error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch medicine details.' });
  }
}

/**
 * Add a new medicine and generate initial batch with automatic unique barcode
 */
export async function createMedicine(req: AuthenticatedRequest, res: Response): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const {
      product_name,
      brand_name,
      generic_name,
      manufacturer,
      composition,
      strength,
      dosage_form,
      pack_size,
      drug_category,
      description,
      usage_instructions,
      side_effects,
      warnings,
      storage_instructions,
      prescription_required,
      country_of_origin,
      // Batch fields
      batch_number,
      manufacturing_date,
      expiry_date,
      mrp,
      price_per_unit,
      mfg_license_number,
    } = req.body;

    // Required fields validation
    const missingFields: string[] = [];
    if (!product_name) missingFields.push('product_name');
    if (!brand_name) missingFields.push('brand_name');
    if (!generic_name) missingFields.push('generic_name');
    if (!manufacturer) missingFields.push('manufacturer');
    if (!composition) missingFields.push('composition');
    if (!strength) missingFields.push('strength');
    if (!dosage_form) missingFields.push('dosage_form');
    if (!pack_size) missingFields.push('pack_size');
    if (!drug_category) missingFields.push('drug_category');
    if (!usage_instructions) missingFields.push('usage_instructions');
    if (!side_effects) missingFields.push('side_effects');
    if (!warnings) missingFields.push('warnings');
    if (!storage_instructions) missingFields.push('storage_instructions');
    if (!batch_number) missingFields.push('batch_number');
    if (!manufacturing_date) missingFields.push('manufacturing_date');
    if (!expiry_date) missingFields.push('expiry_date');
    if (mrp === undefined || mrp === null || mrp === '') missingFields.push('mrp');

    if (missingFields.length > 0) {
      await connection.rollback();
      res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
      return;
    }

    // Handle optional uploaded image
    let productImagePath: string | null = null;
    if (req.file) {
      productImagePath = `/uploads/${req.file.filename}`;
    }

    // Check if a medicine with the same product_name and brand_name already exists
    const [existingMeds]: any = await connection.query(
      'SELECT id, product_name FROM medicines WHERE LOWER(product_name) = LOWER(?) AND LOWER(brand_name) = LOWER(?) LIMIT 1',
      [product_name.trim(), brand_name.trim()]
    );

    let medicineId: number;

    if (existingMeds.length > 0) {
      medicineId = existingMeds[0].id;
      // Check if batch number already exists for this medicine
      const [existingBatches]: any = await connection.query(
        'SELECT id FROM medicine_batches WHERE medicine_id = ? AND LOWER(batch_number) = LOWER(?) LIMIT 1',
        [medicineId, batch_number.trim()]
      );

      if (existingBatches.length > 0) {
        await connection.rollback();
        res.status(409).json({
          success: false,
          message: `Batch "${batch_number.trim()}" already exists for "${existingMeds[0].product_name}". Duplicate product/batch records are not permitted.`,
        });
        return;
      }
    } else {
      // 1. Insert New Medicine Record
      const [medResult]: any = await connection.query(
        `INSERT INTO medicines (
          product_name, brand_name, generic_name, manufacturer, composition,
          strength, dosage_form, pack_size, drug_category, description,
          usage_instructions, side_effects, warnings, storage_instructions,
          prescription_required, country_of_origin, product_image, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [
          product_name.trim(),
          brand_name.trim(),
          generic_name.trim(),
          manufacturer.trim(),
          composition.trim(),
          strength.trim(),
          dosage_form.trim(),
          pack_size.trim(),
          drug_category.trim(),
          description ? description.trim() : null,
          usage_instructions.trim(),
          side_effects.trim(),
          warnings.trim(),
          storage_instructions.trim(),
          Boolean(prescription_required === true || prescription_required === 'true' || prescription_required === 1),
          country_of_origin ? country_of_origin.trim() : 'India',
          productImagePath,
        ]
      );
      medicineId = medResult.insertId;
    }

    // 2. Automatically generate unique Code 128 barcode
    const barcodeValue = await generateUniqueBarcodeValue();
    const barcodeSvg = generateBarcodeSvg(barcodeValue);

    // 3. Insert Initial Batch
    const [batchResult]: any = await connection.query(
      `INSERT INTO medicine_batches (
        medicine_id, batch_number, manufacturing_date, expiry_date,
        mrp, price_per_unit, mfg_license_number, barcode_value,
        barcode_type, barcode_image_svg, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CODE128', ?, 'ACTIVE')`,
      [
        medicineId,
        batch_number.trim(),
        manufacturing_date,
        expiry_date,
        parseFloat(mrp),
        price_per_unit ? parseFloat(price_per_unit) : null,
        mfg_license_number ? mfg_license_number.trim() : null,
        barcodeValue,
        barcodeSvg,
      ]
    );

    await connection.commit();

    if (req.user?.userId) {
      await recordAuditLog({
        adminId: req.user.userId,
        action: 'CREATE_MEDICINE',
        medicineId,
        previousValue: null,
        newValue: {
          product_name: product_name.trim(),
          brand_name: brand_name.trim(),
          generic_name: generic_name.trim(),
          manufacturer: manufacturer.trim(),
          composition: composition.trim(),
          strength: strength.trim(),
          dosage_form: dosage_form.trim(),
          pack_size: pack_size.trim(),
          drug_category: drug_category.trim(),
          description: description ? description.trim() : null,
          prescription_required: Boolean(
            prescription_required === true || prescription_required === 'true' || prescription_required === 1
          ),
          country_of_origin: country_of_origin ? country_of_origin.trim() : 'India',
          product_image: productImagePath,
          initial_batch: {
            batch_id: batchResult.insertId,
            batch_number: batch_number.trim(),
            manufacturing_date,
            expiry_date,
            mrp: parseFloat(mrp),
            barcode_value: barcodeValue,
          },
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Medicine added successfully with automatically generated barcode.',
      medicine_id: medicineId,
      batch: {
        id: batchResult.insertId,
        batch_number: batch_number.trim(),
        barcode_value: barcodeValue,
        barcode_type: 'CODE128',
        barcode_image_svg: barcodeSvg,
        manufacturing_date,
        expiry_date,
        mrp: parseFloat(mrp),
      },
    });
  } catch (error: any) {
    await connection.rollback();
    console.error('[Admin] createMedicine error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({
        success: false,
        message: 'A batch with this number already exists or barcode collision occurred. Please verify batch number.',
      });
      return;
    }
    res.status(500).json({ success: false, message: 'Failed to create medicine record.' });
  } finally {
    connection.release();
  }
}

/**
 * Update medicine details
 */
export async function updateMedicine(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, message: 'Invalid medicine ID.' });
      return;
    }

    const [existingMeds]: any = await pool.query('SELECT * FROM medicines WHERE id = ? LIMIT 1', [id]);
    if (existingMeds.length === 0) {
      res.status(404).json({ success: false, message: 'Medicine not found.' });
      return;
    }
    const previousMedicine = existingMeds[0];

    const {
      product_name,
      brand_name,
      generic_name,
      manufacturer,
      composition,
      strength,
      dosage_form,
      pack_size,
      drug_category,
      description,
      usage_instructions,
      side_effects,
      warnings,
      storage_instructions,
      prescription_required,
      country_of_origin,
      status,
    } = req.body;

    let productImageClause = '';
    const params: any[] = [
      product_name !== undefined ? product_name : previousMedicine.product_name,
      brand_name !== undefined ? brand_name : previousMedicine.brand_name,
      generic_name !== undefined ? generic_name : previousMedicine.generic_name,
      manufacturer !== undefined ? manufacturer : previousMedicine.manufacturer,
      composition !== undefined ? composition : previousMedicine.composition,
      strength !== undefined ? strength : previousMedicine.strength,
      dosage_form !== undefined ? dosage_form : previousMedicine.dosage_form,
      pack_size !== undefined ? pack_size : previousMedicine.pack_size,
      drug_category !== undefined ? drug_category : previousMedicine.drug_category,
      description !== undefined ? description : previousMedicine.description,
      usage_instructions !== undefined ? usage_instructions : previousMedicine.usage_instructions,
      side_effects !== undefined ? side_effects : previousMedicine.side_effects,
      warnings !== undefined ? warnings : previousMedicine.warnings,
      storage_instructions !== undefined ? storage_instructions : previousMedicine.storage_instructions,
      prescription_required !== undefined
        ? Boolean(prescription_required === true || prescription_required === 'true' || prescription_required === 1)
        : Boolean(previousMedicine.prescription_required),
      country_of_origin !== undefined ? country_of_origin : previousMedicine.country_of_origin,
      status !== undefined ? status : previousMedicine.status,
    ];

    if (req.file) {
      productImageClause = ', product_image = ?';
      params.push(`/uploads/${req.file.filename}`);
    }

    params.push(id);

    const [result]: any = await pool.query(
      `UPDATE medicines SET
        product_name = ?, brand_name = ?, generic_name = ?, manufacturer = ?,
        composition = ?, strength = ?, dosage_form = ?, pack_size = ?,
        drug_category = ?, description = ?, usage_instructions = ?, side_effects = ?,
        warnings = ?, storage_instructions = ?, prescription_required = ?,
        country_of_origin = ?, status = ? ${productImageClause}
       WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Medicine not found.' });
      return;
    }

    const [updatedMeds]: any = await pool.query('SELECT * FROM medicines WHERE id = ? LIMIT 1', [id]);
    const updatedMedicine = updatedMeds[0] || null;

    if (req.user?.userId) {
      await recordAuditLog({
        adminId: req.user.userId,
        action: 'UPDATE_MEDICINE',
        medicineId: id,
        previousValue: previousMedicine,
        newValue: updatedMedicine,
      });
    }

    res.json({ success: true, message: 'Medicine details updated successfully.' });
  } catch (error: any) {
    console.error('[Admin] updateMedicine error:', error);
    res.status(500).json({ success: false, message: 'Failed to update medicine.' });
  }
}

/**
 * Delete / Deactivate a medicine
 */
export async function deleteMedicine(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = parseInt(String(req.params.id), 10);
    const permanent = req.query.permanent === 'true';

    const [existingMeds]: any = await pool.query('SELECT * FROM medicines WHERE id = ? LIMIT 1', [id]);
    if (existingMeds.length === 0) {
      res.status(404).json({ success: false, message: 'Medicine not found.' });
      return;
    }
    const previousMedicine = existingMeds[0];

    if (permanent) {
      if (req.user?.userId) {
        await recordAuditLog({
          adminId: req.user.userId,
          action: 'PERMANENT_DELETE_MEDICINE',
          medicineId: null,
          previousValue: previousMedicine,
          newValue: { deleted: true },
        });
      }

      const [result]: any = await pool.query('DELETE FROM medicines WHERE id = ?', [id]);
      if (result.affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Medicine not found.' });
        return;
      }

      res.json({ success: true, message: 'Medicine permanently removed.' });
    } else {
      const [result]: any = await pool.query("UPDATE medicines SET status = 'INACTIVE' WHERE id = ?", [id]);
      if (result.affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Medicine not found.' });
        return;
      }

      if (req.user?.userId) {
        await recordAuditLog({
          adminId: req.user.userId,
          action: 'DEACTIVATE_MEDICINE',
          medicineId: id,
          previousValue: previousMedicine,
          newValue: { ...previousMedicine, status: 'INACTIVE' },
        });
      }

      res.json({ success: true, message: 'Medicine deactivated successfully.' });
    }
  } catch (error: any) {
    console.error('[Admin] deleteMedicine error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete medicine.' });
  }
}

/**
 * Add a new batch with automatically generated barcode to an existing medicine
 */
export async function addBatch(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const medicineId = parseInt(String(req.params.id), 10);
    const { batch_number, manufacturing_date, expiry_date, mrp, price_per_unit, mfg_license_number } = req.body;

    if (!batch_number || !manufacturing_date || !expiry_date || mrp === undefined) {
      res.status(400).json({ success: false, message: 'batch_number, manufacturing_date, expiry_date, and mrp are required.' });
      return;
    }

    // Verify medicine exists
    const [meds]: any = await pool.query(
      'SELECT id, product_name, generic_name, manufacturer FROM medicines WHERE id = ?',
      [medicineId]
    );
    if (meds.length === 0) {
      res.status(404).json({ success: false, message: 'Medicine not found.' });
      return;
    }
    const currentMed = meds[0];

    const barcodeValue = await generateUniqueBarcodeValue();
    const barcodeSvg = generateBarcodeSvg(barcodeValue);

    // Register on Ethereum smart contract
    let onChainTxHash: string | null = null;
    let onChainBlockNumber: number | null = null;
    let onChainStatus: string = 'PENDING';

    try {
      const onChainRes = await blockchainService.registerBatchOnChain({
        barcodeValue,
        batchNumber: batch_number.trim(),
        productName: currentMed.product_name,
        genericName: currentMed.generic_name,
        manufacturerName: currentMed.manufacturer,
        mfgDate: manufacturing_date,
        expDate: expiry_date,
      });

      if (onChainRes.success && onChainRes.txHash) {
        onChainTxHash = onChainRes.txHash;
        onChainBlockNumber = onChainRes.blockNumber || null;
        onChainStatus = 'CONFIRMED';
      }
    } catch (bcErr) {
      console.warn('[Admin] Non-fatal blockchain registration error:', bcErr);
    }

    const [batchResult]: any = await pool.query(
      `INSERT INTO medicine_batches (
        medicine_id, batch_number, manufacturing_date, expiry_date,
        mrp, price_per_unit, mfg_license_number, barcode_value,
        barcode_type, barcode_image_svg, status,
        blockchain_tx_hash, blockchain_block_number, blockchain_status, blockchain_registered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CODE128', ?, 'ACTIVE', ?, ?, ?, NOW())`,
      [
        medicineId,
        batch_number.trim(),
        manufacturing_date,
        expiry_date,
        parseFloat(mrp),
        price_per_unit ? parseFloat(price_per_unit) : null,
        mfg_license_number ? mfg_license_number.trim() : null,
        barcodeValue,
        barcodeSvg,
        onChainTxHash,
        onChainBlockNumber,
        onChainStatus,
      ]
    );

    if (req.user?.userId) {
      await recordAuditLog({
        adminId: req.user.userId,
        action: 'ADD_BATCH',
        medicineId,
        previousValue: null,
        newValue: {
          batch_id: batchResult.insertId,
          batch_number: batch_number.trim(),
          manufacturing_date,
          expiry_date,
          mrp: parseFloat(mrp),
          price_per_unit: price_per_unit ? parseFloat(price_per_unit) : null,
          mfg_license_number: mfg_license_number ? mfg_license_number.trim() : null,
          barcode_value: barcodeValue,
          status: 'ACTIVE',
          blockchain_tx_hash: onChainTxHash,
          blockchain_block_number: onChainBlockNumber,
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'New batch added, barcode generated, and minted to Blockchain.',
      batch: {
        id: batchResult.insertId,
        medicine_id: medicineId,
        batch_number: batch_number.trim(),
        barcode_value: barcodeValue,
        barcode_type: 'CODE128',
        barcode_image_svg: barcodeSvg,
        manufacturing_date,
        expiry_date,
        mrp: parseFloat(mrp),
        blockchain_tx_hash: onChainTxHash,
        blockchain_block_number: onChainBlockNumber,
        blockchain_status: onChainStatus,
      },
    });
  } catch (error: any) {
    console.error('[Admin] addBatch error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ success: false, message: 'This batch number already exists for this medicine.' });
      return;
    }
    res.status(500).json({ success: false, message: 'Failed to add new batch.' });
  }
}

/**
 * Download or view barcode label (SVG or PNG format)
 */
export async function getBatchBarcode(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const batchId = parseInt(String(req.params.batchId), 10);
    const format = (req.query.format as string || 'svg').toLowerCase();

    const [batches]: any = await pool.query(
      `SELECT b.barcode_value, b.barcode_image_svg, b.batch_number, b.expiry_date, b.mrp,
              m.product_name, m.brand_name
       FROM medicine_batches b
       JOIN medicines m ON b.medicine_id = m.id
       WHERE b.id = ? LIMIT 1`,
      [batchId]
    );

    if (batches.length === 0) {
      res.status(404).json({ success: false, message: 'Batch not found.' });
      return;
    }

    const batch = batches[0];

    if (format === 'png') {
      const pngBuffer = await generateBarcodePngBuffer(batch.barcode_value);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `inline; filename="barcode-${batch.barcode_value}.png"`);
      res.send(pngBuffer);
      return;
    }

    // Default SVG
    const svg = batch.barcode_image_svg || generateBarcodeSvg(batch.barcode_value);
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Content-Disposition', `inline; filename="barcode-${batch.barcode_value}.svg"`);
    res.send(svg);
  } catch (error: any) {
    console.error('[Admin] getBatchBarcode error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate barcode image.' });
  }
}

/**
 * Update batch status (ACTIVE, RECALLED, EXPIRED)
 */
export async function updateBatchStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const batchId = parseInt(String(req.params.batchId), 10);
    const { status } = req.body;

    if (!['ACTIVE', 'RECALLED', 'EXPIRED'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid status. Must be ACTIVE, RECALLED, or EXPIRED.' });
      return;
    }

    const [existingBatches]: any = await pool.query('SELECT * FROM medicine_batches WHERE id = ? LIMIT 1', [batchId]);
    if (existingBatches.length === 0) {
      res.status(404).json({ success: false, message: 'Batch not found.' });
      return;
    }
    const previousBatch = existingBatches[0];

    const [result]: any = await pool.query(
      'UPDATE medicine_batches SET status = ? WHERE id = ?',
      [status, batchId]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Batch not found.' });
      return;
    }

    if (req.user?.userId) {
      await recordAuditLog({
        adminId: req.user.userId,
        action: 'UPDATE_BATCH_STATUS',
        medicineId: previousBatch.medicine_id,
        previousValue: {
          batch_id: batchId,
          batch_number: previousBatch.batch_number,
          status: previousBatch.status,
        },
        newValue: {
          batch_id: batchId,
          batch_number: previousBatch.batch_number,
          status,
        },
      });
    }

    res.json({ success: true, message: `Batch status updated to ${status}.` });
  } catch (error: any) {
    console.error('[Admin] updateBatchStatus error:', error);
    res.status(500).json({ success: false, message: 'Failed to update batch status.' });
  }
}

/**
 * Retrieve immutable audit logs for administrator operations
 * Strict Read-Only endpoint: Administrators can inspect audit trails but cannot edit or delete them.
 * GET /api/admin/audit-logs
 */
export async function getAuditLogs(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(String(req.query.limit), 10) || 25));
    const offset = (page - 1) * limit;

    const action = ((req.query.action as string) || '').trim();
    const search = ((req.query.search as string) || '').trim();
    const medicineId = req.query.medicine_id ? parseInt(String(req.query.medicine_id), 10) : null;
    const adminId = req.query.admin_id ? parseInt(String(req.query.admin_id), 10) : null;
    const startDate = ((req.query.start_date as string) || '').trim();
    const endDate = ((req.query.end_date as string) || '').trim();

    let whereClauses: string[] = [];
    let params: any[] = [];

    if (action) {
      whereClauses.push('a.action = ?');
      params.push(action);
    }

    if (medicineId && !isNaN(medicineId)) {
      whereClauses.push('a.medicine_id = ?');
      params.push(medicineId);
    }

    if (adminId && !isNaN(adminId)) {
      whereClauses.push('a.admin_id = ?');
      params.push(adminId);
    }

    if (startDate) {
      whereClauses.push('a.created_at >= ?');
      params.push(`${startDate} 00:00:00`);
    }

    if (endDate) {
      whereClauses.push('a.created_at <= ?');
      params.push(`${endDate} 23:59:59`);
    }

    if (search) {
      whereClauses.push(
        `(u.name LIKE ? OR u.email LIKE ? OR m.product_name LIKE ? OR m.brand_name LIKE ? OR a.action LIKE ?)`
      );
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countSql = `
      SELECT COUNT(*) as total
      FROM audit_logs a
      LEFT JOIN users u ON a.admin_id = u.id
      LEFT JOIN medicines m ON a.medicine_id = m.id
      ${whereSql}
    `;
    const [[{ total }]]: any = await pool.query(countSql, params);

    const querySql = `
      SELECT
        a.id,
        a.admin_id,
        a.action,
        a.medicine_id,
        a.previous_value,
        a.new_value,
        a.created_at,
        u.name as admin_name,
        u.email as admin_email,
        m.product_name,
        m.brand_name
      FROM audit_logs a
      LEFT JOIN users u ON a.admin_id = u.id
      LEFT JOIN medicines m ON a.medicine_id = m.id
      ${whereSql}
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT ? OFFSET ?
    `;

    const [rows]: any = await pool.query(querySql, [...params, limit, offset]);

    const formattedRows = rows.map((row: any) => {
      let prevVal = row.previous_value;
      if (typeof prevVal === 'string') {
        try {
          prevVal = JSON.parse(prevVal);
        } catch {}
      }

      let newVal = row.new_value;
      if (typeof newVal === 'string') {
        try {
          newVal = JSON.parse(newVal);
        } catch {}
      }

      return {
        id: row.id,
        admin_id: row.admin_id,
        admin_name: row.admin_name || 'System Administrator',
        admin_email: row.admin_email || '',
        action: row.action,
        medicine_id: row.medicine_id,
        product_name: row.product_name || null,
        brand_name: row.brand_name || null,
        previous_value: prevVal,
        new_value: newVal,
        created_at: row.created_at,
        timestamp: row.created_at,
      };
    });

    res.json({
      success: true,
      data: formattedRows,
      pagination: {
        page,
        limit,
        total: Number(total),
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('[Admin] getAuditLogs error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve audit logs.' });
  }
}

