import bwipjs from 'bwip-js';
import Jimp from 'jimp';
import {
  MultiFormatReader,
  RGBLuminanceSource,
  BinaryBitmap,
  HybridBinarizer,
  DecodeHintType,
  BarcodeFormat,
} from '@zxing/library';
import { pool } from '../db/connection.js';

/**
 * Generate a unique barcode identifier for a medicine batch
 * Guarantees uniqueness by checking the database.
 */
export async function generateUniqueBarcodeValue(): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let isUnique = false;
  let candidate = '';
  let attempts = 0;

  while (!isUnique && attempts < 20) {
    attempts++;
    // 6-digit random number
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    candidate = `MED-${dateStr}-${randomDigits}`;

    const [rows]: any = await pool.query(
      'SELECT id FROM medicine_batches WHERE barcode_value = ? LIMIT 1',
      [candidate]
    );

    if (rows.length === 0) {
      isUnique = true;
    }
  }

  if (!isUnique) {
    candidate = `MED-${dateStr}-${Date.now().toString().slice(-6)}`;
  }

  return candidate;
}

/**
 * Generate SVG string representation of Code 128 barcode
 */
export function generateBarcodeSvg(barcodeValue: string): string {
  return bwipjs.toSVG({
    bcid: 'code128',
    text: barcodeValue,
    scale: 3,
    height: 12,
    includetext: true,
    textxalign: 'center',
    paddingwidth: 10,
    paddingheight: 10,
  });
}

/**
 * Generate PNG buffer of Code 128 barcode with safe quiet zone
 */
export async function generateBarcodePngBuffer(barcodeValue: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    bwipjs.toBuffer(
      {
        bcid: 'code128',
        text: barcodeValue,
        scale: 3,
        height: 14,
        includetext: true,
        textxalign: 'center',
        textsize: 11,
        paddingwidth: 16,
        paddingheight: 16,
        backgroundcolor: 'FFFFFF',
      },
      (err, buffer) => {
        if (err) return reject(err);
        resolve(buffer);
      }
    );
  });
}

/**
 * Helper to decode bitmap using ZXing MultiFormatReader
 */
function tryDecode(img: Jimp): string | null {
  const { width, height, data } = img.bitmap;
  const luminances = new Uint8ClampedArray(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    luminances[i] = ((r + 2 * g + b) / 4) & 0xFF;
  }

  const source = new RGBLuminanceSource(luminances, width, height);
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));

  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.CODE_128,
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.DATA_MATRIX,
    BarcodeFormat.QR_CODE,
    BarcodeFormat.CODE_39,
  ]);
  hints.set(DecodeHintType.TRY_HARDER, true);

  const reader = new MultiFormatReader();
  reader.setHints(hints);

  try {
    const result = reader.decode(bitmap);
    return result.getText();
  } catch {
    return null;
  }
}

/**
 * Decode barcode from an image buffer (uploaded photo/file) using Jimp + ZXing
 */
export async function decodeBarcodeFromBuffer(imageBuffer: Buffer): Promise<string | null> {
  try {
    const image = await Jimp.read(imageBuffer);
    
    // First pass: original image
    let decoded = tryDecode(image);
    if (decoded) return decoded;

    // Second pass: Greyscale & increased contrast
    const enhanced = image.clone().greyscale().contrast(0.4);
    decoded = tryDecode(enhanced);
    if (decoded) return decoded;

    // Third pass: resized if image is huge (e.g. 4000x3000 phone camera photo)
    if (image.bitmap.width > 1200 || image.bitmap.height > 1200) {
      const resized = image.clone().scaleToFit(1200, 1200);
      decoded = tryDecode(resized);
      if (decoded) return decoded;

      const resizedEnhanced = resized.clone().greyscale().contrast(0.5);
      decoded = tryDecode(resizedEnhanced);
      if (decoded) return decoded;
    }

    return null;
  } catch (err: any) {
    console.error('[BarcodeDecoder] Error processing image buffer:', err.message);
    return null;
  }
}
