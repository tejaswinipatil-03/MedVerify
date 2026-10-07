export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export type MedicineStatus = 'ACTIVE' | 'INACTIVE';
export type BatchStatus = 'ACTIVE' | 'RECALLED' | 'EXPIRED';

export interface MedicineBatch {
  id: number;
  medicine_id?: number;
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
  blockchain_status?: 'CONFIRMED' | 'PENDING' | 'FAILED' | 'NOT_REGISTERED';
  expiry_status?: ExpiryClassification | string;
  is_expired?: boolean;
  is_expiring_soon?: boolean;
  days_to_expiry?: number | null;
  warning_message?: string | null;
  detail_message?: string;
  created_at?: string;
  updated_at?: string;
}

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
  batch_count?: number;
  total_batches?: number;
  has_expired_batches?: boolean;
  has_expiring_soon_batches?: boolean;
  active_batch?: MedicineBatch | null;
  latest_batch?: MedicineBatch;
  batches?: MedicineBatch[];
}

export type ExpiryClassification = 'VALID' | 'EXPIRING SOON' | 'EXPIRED';

export interface VerificationResult {
  found: boolean;
  message?: string;
  barcode?: string;
  verification?: {
    status: 'AUTHENTIC_VALID' | 'EXPIRED' | 'RECALLED' | 'INACTIVE';
    expiry_status?: ExpiryClassification;
    is_expired: boolean;
    is_expiring_soon?: boolean;
    days_to_expiry: number;
    current_system_date?: string;
    expiry_date?: string;
    warning_message?: string | null;
    detail_message?: string;
    verified_at: string;
    disclaimer: string;
  };
  product?: {
    id: number;
    name: string;
    brand_name: string;
    generic_name: string;
    manufacturer: string;
    composition: string;
    strength: string;
    dosage_form: string;
    pack_size: string;
    drug_category: string;
    description?: string;
    prescription_required: boolean;
    country_of_origin: string;
    product_image?: string | null;
    status: MedicineStatus;
  };
  manufacturing?: {
    batch_id: number;
    batch_number: string;
    manufacturing_date: string;
    expiry_date: string;
    mfg_license_number: string;
    country_of_origin: string;
    batch_status: BatchStatus;
  };
  pricing?: {
    mrp: number;
    price_per_unit?: number | null;
  };
  medical_instructions?: {
    usage_instructions: string;
    side_effects: string;
    warnings: string;
    storage_instructions: string;
    dosage_information: string;
  };
  barcode_details?: {
    barcode_value: string;
    barcode_type: string;
    barcode_image_svg?: string | null;
  };
  blockchain?: BlockchainVerification;
}

export interface BlockchainVerification {
  is_authentic_on_chain: boolean;
  is_verified_on_chain: boolean;
  contract_address: string;
  network: string;
  chain_id?: number;
  transaction_hash?: string | null;
  block_number?: number | null;
  manufacturer_wallet?: string | null;
  blockchain_timestamp?: string | null;
  on_chain_scan_count?: number;
  tamper_proof_status?: string;
}

export interface DashboardStats {
  total_medicines: number;
  total_batches: number;
  active_batches: number;
  expired_batches: number;
  recalled_batches: number;
  expiring_soon: number;
  total_scans: number;
}

export interface ScanHistoryItem {
  id: number;
  user_id?: number | null;
  medicine_id?: number | null;
  barcode: string;
  barcode_value: string;
  batch_id?: number | null;
  batch_number?: string | null;
  product_name: string;
  brand_name: string;
  generic_name: string;
  dosage_form: string;
  strength: string;
  manufacturer: string;
  product_image?: string | null;
  scan_date: string;
  scanned_at: string;
  scan_method: 'CAMERA' | 'UPLOAD';
  status: 'VERIFIED' | 'NOT_FOUND' | 'EXPIRED' | 'RECALLED';
  expiry_status: ExpiryClassification | string;
  scan_result: string;
  expiry_date?: string | null;
  manufacturing_date?: string | null;
  days_to_expiry?: number | null;
  is_expired?: boolean;
  is_expiring_soon?: boolean;
  warning_message?: string | null;
}

export interface AuditLog {
  id: number;
  admin_id: number;
  admin_name: string;
  admin_email: string;
  action: string;
  medicine_id?: number | null;
  product_name?: string | null;
  brand_name?: string | null;
  previous_value?: any;
  new_value?: any;
  created_at: string;
  timestamp: string;
}

