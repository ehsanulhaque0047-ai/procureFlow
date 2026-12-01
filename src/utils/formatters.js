/**
 * Formats a sequential serial number as zero-padded 4+ digits (e.g., 1 -> 0001).
 */
export function formatSerialNumber(serialNumber) {
  const num = Number(serialNumber);
  if (!Number.isFinite(num) || num <= 0) return '—';
  return String(Math.floor(num)).padStart(4, '0');
}

/**
 * Formats a numeric value as Saudi Riyal (SAR) currency.
 */
export function formatSAR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formats byte count into human-readable file size.
 */
export function formatFileSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return '0 B';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Formats YYYY-MM-DD or ISO date string into a clean readable date.
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats ISO timestamp into date + time.
 */
export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Maps any purchase status (current or legacy) to a consistent badge CSS class.
 */
export function getStatusBadgeClass(status) {
  switch (status) {
    case 'APPROVED':
    case 'Reviewed':
      return 'badge badge--success';
    case 'REJECTED':
      return 'badge badge--danger';
    case 'CORRECTION REQUIRED':
    case 'Flagged for Correction':
      return 'badge badge--warning';
    case 'UNDER REVIEW':
      return 'badge badge--info';
    case 'DRAFT':
      return 'badge badge--neutral';
    case 'SUBMITTED':
    case 'Pending Review':
    default:
      return 'badge badge--pending';
  }
}
