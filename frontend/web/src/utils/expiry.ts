import { ExpiryClassification } from '../types/index.js';

export const EXPIRED_PROMINENT_WARNING =
  'WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.';

export interface ClientExpiryInfo {
  classification: ExpiryClassification;
  is_expired: boolean;
  is_expiring_soon: boolean;
  days_to_expiry: number;
  current_system_date: string;
  expiry_date: string;
  warning_message: string | null;
  detail_message: string;
}

/**
 * Format date to YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Determine expiry status based on backend verification result or date string
 */
export function getExpiryStatus(
  expiryDateStr?: string,
  batchStatus?: string,
  backendVerification?: {
    expiry_status?: ExpiryClassification;
    is_expired?: boolean;
    is_expiring_soon?: boolean;
    days_to_expiry?: number;
    current_system_date?: string;
    warning_message?: string | null;
    detail_message?: string;
  }
): ClientExpiryInfo {
  const now = new Date();
  const systemDate = backendVerification?.current_system_date || formatDate(now);

  // If backend already validated and returned expiry_status, respect backend validation
  if (backendVerification && backendVerification.expiry_status) {
    const isExpired = Boolean(backendVerification.is_expired);
    const isExpiringSoon = Boolean(backendVerification.is_expiring_soon);
    const days = backendVerification.days_to_expiry ?? 0;

    return {
      classification: backendVerification.expiry_status,
      is_expired: isExpired,
      is_expiring_soon: isExpiringSoon,
      days_to_expiry: days,
      current_system_date: systemDate,
      expiry_date: expiryDateStr || '',
      warning_message: isExpired ? EXPIRED_PROMINENT_WARNING : null,
      detail_message:
        backendVerification.detail_message ||
        (isExpired
          ? `Expired ${Math.abs(days)} days ago.`
          : isExpiringSoon
          ? `Expiring soon: ${days} days remaining.`
          : `Valid: ${days} days remaining.`),
    };
  }

  // Fallback calculation in case raw batch date is provided without verification wrapper
  const dateStr = expiryDateStr ? String(expiryDateStr).split('T')[0] : '';
  if (!dateStr) {
    return {
      classification: 'VALID',
      is_expired: false,
      is_expiring_soon: false,
      days_to_expiry: 0,
      current_system_date: systemDate,
      expiry_date: '',
      warning_message: null,
      detail_message: 'No expiry date recorded.',
    };
  }

  const parts = dateStr.split('-');
  const expYear = parseInt(parts[0], 10);
  const expMonth = parseInt(parts[1], 10) - 1;
  const expDay = parseInt(parts[2], 10);

  const expDate = new Date(expYear, expMonth, expDay, 0, 0, 0, 0);
  const sysDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const diffMs = expDate.getTime() - sysDate.getTime();
  const daysToExpiry = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const isExpired = daysToExpiry < 0 || String(batchStatus).toUpperCase() === 'EXPIRED';
  const isExpiringSoon = !isExpired && daysToExpiry <= 90;

  let classification: ExpiryClassification = 'VALID';
  let warningMessage: string | null = null;
  let detailMessage = '';

  if (isExpired) {
    classification = 'EXPIRED';
    warningMessage = EXPIRED_PROMINENT_WARNING;
    const absDays = Math.abs(daysToExpiry);
    detailMessage = `This medicine expired ${absDays} ${absDays === 1 ? 'day' : 'days'} ago on ${dateStr}.`;
  } else if (isExpiringSoon) {
    classification = 'EXPIRING SOON';
    detailMessage = daysToExpiry === 0
      ? `This medicine expires today (${dateStr}).`
      : `This medicine will expire in ${daysToExpiry} ${daysToExpiry === 1 ? 'day' : 'days'} on ${dateStr}.`;
  } else {
    classification = 'VALID';
    detailMessage = `This medicine is valid for ${daysToExpiry} days (expires on ${dateStr}).`;
  }

  return {
    classification,
    is_expired: isExpired,
    is_expiring_soon: isExpiringSoon,
    days_to_expiry: daysToExpiry,
    current_system_date: systemDate,
    expiry_date: dateStr,
    warning_message: warningMessage,
    detail_message: detailMessage,
  };
}
