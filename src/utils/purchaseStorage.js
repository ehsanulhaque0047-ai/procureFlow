const STORAGE_KEY = 'procureflow_purchases_v1';
const SERIAL_COUNTER_KEY = 'procureflow_serial_counter_v1';

export const CURRENT_DEMO_USER = 'Procurement User';

export const PURCHASE_STATUS = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CORRECTION_REQUIRED: 'CORRECTION REQUIRED',
};

export const PURCHASE_CATEGORIES = [
  'IT Equipment & Hardware',
  'Software & Cloud Subscriptions',
  'Office Supplies',
  'Raw Materials & Inventory',
  'Logistics & Freight',
  'Professional & Consulting Services',
  'Maintenance & Repairs',
  'Utilities & Facilities',
  'Marketing & Events',
  'Other',
];

/**
 * Reads all purchase records from LocalStorage, sorted newest first.
 */
export function getPurchases() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  } catch {
    return [];
  }
}

/**
 * Persists the purchase list to LocalStorage.
 */
function savePurchases(list) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

/**
 * Generates a unique purchase reference ID (e.g., PUR-20261202-4K9M).
 */
export function generatePurchaseId() {
  const existing = new Set(getPurchases().map((p) => p.id));
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  let candidate = '';
  do {
    let suffix = '';
    for (let i = 0; i < 4; i += 1) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    candidate = `PUR-${y}${m}${d}-${suffix}`;
  } while (existing.has(candidate));

  return candidate;
}

/**
 * Reads the monotonic serial counter from LocalStorage.
 */
function readSerialCounter() {
  const raw = window.localStorage.getItem(SERIAL_COUNTER_KEY);
  const parsed = Number.parseInt(raw || '0', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Generates the next unique sequential serial number and persists the monotonic counter.
 * Never reuses numbers even if older records are deleted.
 */
export function getNextSerialNumber() {
  const currentCounter = readSerialCounter();
  const purchases = getPurchases();
  const maxExisting = purchases.reduce((max, item) => {
    const sn = Number(item.serialNumber);
    return Number.isFinite(sn) && sn > max ? sn : max;
  }, 0);

  const nextSerial = Math.max(currentCounter, maxExisting) + 1;
  window.localStorage.setItem(SERIAL_COUNTER_KEY, String(nextSerial));
  return nextSerial;
}

/**
 * Adds a new purchase record to LocalStorage and returns the updated array.
 */
export function addPurchase(record) {
  const current = getPurchases();
  const assignedSerial =
    Number.isFinite(Number(record.serialNumber)) && Number(record.serialNumber) > 0
      ? Number(record.serialNumber)
      : getNextSerialNumber();

  const recordWithSerial = {
    ...record,
    serialNumber: assignedSerial,
  };

  const updated = [recordWithSerial, ...current];
  savePurchases(updated);
  return updated;
}

/**
 * Updates status or admin remarks for a purchase record without modifying its IndexedDB file.
 */
export function updatePurchaseRecord(purchaseId, updates) {
  const current = getPurchases();
  const updated = current.map((item) => {
    if (item.id !== purchaseId) return item;
    return {
      ...item,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
  });
  savePurchases(updated);
  return updated;
}

/**
 * Deletes a purchase record from LocalStorage without touching the monotonic serial counter
 * or the original invoice stored in IndexedDB.
 */
export function deletePurchaseRecord(purchaseId) {
  const current = getPurchases();
  const updated = current.filter((item) => item.id !== purchaseId);
  savePurchases(updated);
  return updated;
}

/**
 * Clears all purchase records and resets the serial counter (used exclusively for Demo Reset).
 */
export function clearAllPurchases() {
  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(SERIAL_COUNTER_KEY);
}
