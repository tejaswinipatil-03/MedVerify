import { Router, Request, Response } from 'express';
import { blockchainService } from '../blockchain/blockchainService.js';
import { pool } from '../db/connection.js';

const router = Router();

/**
 * GET /api/blockchain/status
 * Get current smart contract & blockchain network health
 */
router.get('/status', async (req: Request, res: Response) => {
  try {
    const status = await blockchainService.getStatus();
    res.json({
      success: true,
      data: status,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/blockchain/batch/:barcode
 * Fetch raw batch record directly from smart contract storage
 */
router.get('/batch/:barcode', async (req: Request, res: Response) => {
  try {
    const barcode = String(req.params.barcode);
    const onChainData = await blockchainService.verifyMedicineOnChain(barcode);
    res.json({
      success: true,
      data: onChainData,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/blockchain/sync-existing
 * Synchronize all medicine batches from MySQL onto the smart contract
 */
router.post('/sync-existing', async (req: Request, res: Response) => {
  try {
    const [batches]: any = await pool.query(
      `SELECT b.barcode_value, b.batch_number, b.manufacturing_date, b.expiry_date,
              m.product_name, m.generic_name, m.manufacturer
       FROM medicine_batches b
       JOIN medicines m ON b.medicine_id = m.id`
    );

    const syncedResults: any[] = [];

    for (const b of batches) {
      const resOnChain = await blockchainService.registerBatchOnChain({
        barcodeValue: b.barcode_value,
        batchNumber: b.batch_number,
        productName: b.product_name,
        genericName: b.generic_name,
        manufacturerName: b.manufacturer,
        mfgDate: b.manufacturing_date,
        expDate: b.expiry_date,
      });

      if (resOnChain.success && resOnChain.txHash) {
        await pool.query(
          `UPDATE medicine_batches 
           SET blockchain_tx_hash = ?, blockchain_block_number = ?, blockchain_status = 'CONFIRMED', blockchain_registered_at = NOW()
           WHERE barcode_value = ?`,
          [resOnChain.txHash, resOnChain.blockNumber, b.barcode_value]
        );
      }

      syncedResults.push({
        barcode: b.barcode_value,
        product: b.product_name,
        synced: resOnChain.success,
        txHash: resOnChain.txHash,
        blockNumber: resOnChain.blockNumber,
      });
    }

    res.json({
      success: true,
      message: `Processed ${syncedResults.length} batches for on-chain synchronization.`,
      results: syncedResults,
    });
  } catch (error: any) {
    console.error('[BlockchainSync] Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
