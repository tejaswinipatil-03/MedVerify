export type ExpiryClassification = 'VALID' | 'EXPIRING SOON' | 'EXPIRED';

export const EXPIRED_PROMINENT_WARNING =
  'WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.';

export interface ExpiryValidationResult {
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
 * Format a Date object to YYYY-MM-DD using local calendar year, month, day
 */
export function formatDateToYYYYMMDD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parse a YYYY-MM-DD string or Date into a midnight Date object without timezone shifting
 */
export function parseDateToMidnight(dateInput: string | Date): { date: Date; dateStr: string } {
  if (dateInput instanceof Date) {
    const y = dateInput.getFullYear();
    const m = dateInput.getMonth();
    const d = dateInput.getDate();
    return {
      date: new Date(y, m, d, 0, 0, 0, 0),
      dateStr: formatDateToYYYYMMDD(dateInput),
    };
  }

  const str = String(dateInput).trim().split('T')[0];
  const parts = str.split('-');
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);

  return {
    date: new Date(y, m, d, 0, 0, 0, 0),
    dateStr: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
}

/**
 * Core Expiry Validation:
 * - Compares the expiry date with the current system date.
 * - Automatically classifies medicine as:
 *     VALID
 *     EXPIRING SOON (within 90 days of shelf-life)
 *     EXPIRED (passed expiry date or marked EXPIRED)
 * - Returns prominent healthcare warning if expired.
 */
export function validateMedicineExpiry(
  expiryDateInput: string | Date,
  batchStatus?: string,
  referenceDate?: Date
): ExpiryValidationResult {
  const now = referenceDate ? new Date(referenceDate) : new Date();
  const { date: sysMidnight, dateStr: currentSystemDate } = parseDateToMidnight(now);
  const { date: expMidnight, dateStr: expiryDate } = parseDateToMidnight(expiryDateInput);

  const diffMs = expMidnight.getTime() - sysMidnight.getTime();
  const daysToExpiry = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const isBatchStatusExpired = String(batchStatus).toUpperCase() === 'EXPIRED';
  const isExpired = daysToExpiry < 0 || isBatchStatusExpired;
  const isExpiringSoon = !isExpired && daysToExpiry <= 90;

  let classification: ExpiryClassification = 'VALID';
  let warningMessage: string | null = null;
  let detailMessage = '';

  if (isExpired) {
    classification = 'EXPIRED';
    warningMessage = EXPIRED_PROMINENT_WARNING;
    const absDays = Math.abs(daysToExpiry);
    detailMessage = isBatchStatusExpired && daysToExpiry >= 0
      ? 'This batch has been marked as EXPIRED in the system.'
      : `This medicine expired ${absDays} ${absDays === 1 ? 'day' : 'days'} ago on ${expiryDate}.`;
  } else if (isExpiringSoon) {
    classification = 'EXPIRING SOON';
    detailMessage = daysToExpiry === 0
      ? `This medicine expires today (${expiryDate}).`
      : `This medicine will expire in ${daysToExpiry} ${daysToExpiry === 1 ? 'day' : 'days'} on ${expiryDate}.`;
  } else {
    classification = 'VALID';
    detailMessage = `This medicine is valid for ${daysToExpiry} days (expires on ${expiryDate}).`;
  }

  return {
    classification,
    is_expired: isExpired,
    is_expiring_soon: isExpiringSoon,
    days_to_expiry: daysToExpiry,
    current_system_date: currentSystemDate,
    expiry_date: expiryDate,
    warning_message: warningMessage,
    detail_message: detailMessage,
  };
}
