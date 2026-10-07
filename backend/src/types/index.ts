export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: number;
  name: string;
  email: string;
  password_hash?: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export type MedicineStatus = 'ACTIVE' | 'INACTIVE';
export type BatchStatus = 'ACTIVE' | 'RECALLED' | 'EXPIRED';

export interface Medicine {
  id: number;
  product_name: string;
  brand_name: string;
  generic_name: string;
  manufacturer: string;
  composition: string;
  strength: string;
  dosage_form: string;
  pack_size: string;
  drug_category: string;
  description?: string;
  usage_instructions: string;
  side_effects: string;
  warnings: string;
  storage_instructions: string;
  prescription_required: boolean;
  country_of_origin: string;
  product_image?: string | null;
  status: MedicineStatus;
  created_at: string;
  updated_at: string;
  batches?: MedicineBatch[];
}

export interface MedicineBatch {
  id: number;
  medicine_id: number;
  batch_number: string;
  manufacturing_date: string;
  expiry_date: string;
  mrp: number;
  price_per_unit?: number | null;
  mfg_license_number?: string | null;
  barcode_value: string;
  barcode_type: string;
  barcode_image_svg?: string | null;
  status: BatchStatus;
  blockchain_tx_hash?: string | null;
  blockchain_block_number?: number | null;
  blockchain_contract_address?: string | null;
  blockchain_status?: 'CONFIRMED' | 'PENDING' | 'FAILED' | 'NOT_REGISTERED';
  blockchain_registered_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type ExpiryClassification = 'VALID' | 'EXPIRING SOON' | 'EXPIRED';

export interface FullMedicineVerificationResult {
  medicine: Medicine;
  batch: MedicineBatch;
  is_expired: boolean;
  is_expiring_soon: boolean;
  days_to_expiry: number;
  expiry_status: ExpiryClassification;
  current_system_date: string;
  warning_message: string | null;
  verification_status: 'AUTHENTIC_VALID' | 'EXPIRED' | 'RECALLED' | 'INACTIVE';
}

export interface ScanLog {
  id: number;
  user_id?: number | null;
  medicine_id?: number | null;
  barcode_value: string;
  batch_id?: number | null;
  scan_method: 'CAMERA' | 'UPLOAD';
  status: 'VERIFIED' | 'NOT_FOUND' | 'EXPIRED' | 'RECALLED';
  expiry_status?: ExpiryClassification | string | null;
  scan_result?: string | null;
  scanned_at: string;
}

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
  name: string;
}

export interface AuditLog {
  id: number;
  admin_id: number;
  admin_name?: string;
  admin_email?: string;
  action: string;
  medicine_id?: number | null;
  product_name?: string | null;
  brand_name?: string | null;
  previous_value?: any;
  new_value?: any;
  created_at: string;
}

