const DB_NAME = 'ProcureFlowInvoicesDB';
const DB_VERSION = 1;
const STORE_NAME = 'invoices';

/**
 * Opens (and initializes if needed) the IndexedDB database for invoice files.
 */
function openInvoiceDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB.'));
    };
  });
}

/**
 * Saves the original uploaded File/Blob into IndexedDB without modification.
 * @param {string} id - Unique invoice file identifier.
 * @param {File} file - Original File object from Browser File API.
 * @returns {Promise<{id: string, fileName: string, fileType: string, fileSize: number, uploadedAt: string}>}
 */
export async function saveInvoiceFile(id, file) {
  if (!id || !file) {
    throw new Error('Invoice file ID and File object are required.');
  }

  const db = await openInvoiceDB();
  const record = {
    id,
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSize: file.size,
    uploadedAt: new Date().toISOString(),
    fileBlob: file,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(record);

    request.onsuccess = () => {
      resolve({
        id: record.id,
        fileName: record.fileName,
        fileType: record.fileType,
        fileSize: record.fileSize,
        uploadedAt: record.uploadedAt,
      });
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to store invoice file in IndexedDB.'));
    };

    transaction.oncomplete = () => {
      db.close();
    };
  });
}

/**
 * Retrieves the original uploaded invoice record and Blob from IndexedDB.
 * Throws a clear error if missing or corrupted.
 * @param {string} id
 */
export async function getInvoiceFile(id) {
  if (!id) {
    throw new Error('No invoice file reference was provided.');
  }

  const db = await openInvoiceDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
      const record = request.result;
      if (!record) {
        reject(new Error('Invoice file was not found in browser storage (IndexedDB).'));
        return;
      }
      if (!record.fileBlob || !(record.fileBlob instanceof Blob) || record.fileBlob.size === 0) {
        reject(new Error('Stored invoice file record appears corrupted or empty.'));
        return;
      }
      resolve(record);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to read invoice file from IndexedDB.'));
    };

    transaction.oncomplete = () => {
      db.close();
    };
  });
}

/**
 * Clears all invoice files from IndexedDB (used exclusively for Demo Reset).
 */
export async function clearAllInvoices() {
  const db = await openInvoiceDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error('Failed to clear IndexedDB invoices.'));

    transaction.oncomplete = () => {
      db.close();
    };
  });
}
