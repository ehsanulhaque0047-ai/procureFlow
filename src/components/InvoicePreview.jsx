import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Download,
  ExternalLink,
  AlertTriangle,
  Loader2,
  FileText,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import { getInvoiceFile } from '../utils/invoiceDb';
import { formatFileSize, formatDateTime } from '../utils/formatters';

function isPdfRecord(record) {
  if (!record) return false;
  return (
    record.fileType === 'application/pdf' ||
    (record.fileName && record.fileName.toLowerCase().endsWith('.pdf'))
  );
}

export default function InvoicePreview({ purchase, onClose }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fileRecord, setFileRecord] = useState(null);
  const [objectUrl, setObjectUrl] = useState('');

  const loadInvoice = useCallback(async () => {
    if (!purchase?.invoiceFileId) {
      setError('No invoice file ID is linked to this purchase record.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const record = await getInvoiceFile(purchase.invoiceFileId);
      const url = URL.createObjectURL(record.fileBlob);
      setFileRecord(record);
      setObjectUrl((prevUrl) => {
        if (prevUrl) URL.revokeObjectURL(prevUrl);
        return url;
      });
    } catch (err) {
      setFileRecord(null);
      setError(
        err?.message ||
          'Unable to retrieve the original invoice file from browser IndexedDB.'
      );
    } finally {
      setLoading(false);
    }
  }, [purchase]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleDownload = () => {
    if (!objectUrl || !fileRecord) return;
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileRecord.fileName || `invoice-${purchase.id}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenNewTab = () => {
    if (!objectUrl) return;
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
  };

  const pdf = isPdfRecord(fileRecord);

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-preview-title"
    >
      <div className="modal modal--xl">
        <div className="modal__header">
          <div className="modal__title-group">
            <div className="modal__icon-badge">
              {pdf ? <FileText size={18} /> : <ImageIcon size={18} />}
            </div>
            <div>
              <h2 id="invoice-preview-title" className="modal__title">
                Original Invoice Preview — {purchase.id}
              </h2>
              <p className="modal__subtitle">
                {fileRecord
                  ? `${fileRecord.fileName} (${formatFileSize(
                      fileRecord.fileSize
                    )}) • Uploaded ${formatDateTime(fileRecord.uploadedAt)}`
                  : `${purchase.supplierName} • Invoice #${purchase.invoiceNumber}`}
              </p>
            </div>
          </div>

          <div className="modal__header-actions">
            {fileRecord && objectUrl && (
              <>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={handleOpenNewTab}
                >
                  <ExternalLink size={14} />
                  Open in New Tab
                </button>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={handleDownload}
                >
                  <Download size={14} />
                  Download Original Invoice
                </button>
              </>
            )}
            <button
              type="button"
              className="btn-icon"
              onClick={onClose}
              aria-label="Close invoice preview"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal__body modal__body--preview">
          {loading && (
            <div className="preview-state">
              <Loader2 size={32} className="spin text-blue" />
              <p className="preview-state__title">Retrieving original invoice from IndexedDB...</p>
              <p className="preview-state__sub">Loading unmodified file binary</p>
            </div>
          )}

          {!loading && error && (
            <div className="preview-state preview-state--error">
              <AlertTriangle size={36} className="text-danger" />
              <p className="preview-state__title">Invoice File Unavailable</p>
              <p className="preview-state__sub">{error}</p>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={loadInvoice}
              >
                <RefreshCw size={14} />
                Retry Retrieval
              </button>
            </div>
          )}

          {!loading && !error && objectUrl && fileRecord && (
            <div className="preview-viewer">
              {pdf ? (
                <iframe
                  src={objectUrl}
                  title={`Original Invoice PDF: ${fileRecord.fileName}`}
                  className="preview-viewer__pdf"
                />
              ) : (
                <div className="preview-viewer__img-wrap">
                  <img
                    src={objectUrl}
                    alt={`Original Invoice: ${fileRecord.fileName}`}
                    className="preview-viewer__img"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
