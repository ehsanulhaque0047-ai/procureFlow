import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Download,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Building2,
  Calendar,
  FileText,
  Hash,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { getInvoiceFile } from '../utils/invoiceDb';
import {
  formatSAR,
  formatDate,
  formatDateTime,
  formatFileSize,
  formatSerialNumber,
  getStatusBadgeClass,
} from '../utils/formatters';

function isPdfRecord(record) {
  if (!record) return false;
  return (
    record.fileType === 'application/pdf' ||
    (record.fileName && record.fileName.toLowerCase().endsWith('.pdf'))
  );
}

export default function UserPurchaseDetails({ purchase, onClose }) {
  const [loadingInvoice, setLoadingInvoice] = useState(true);
  const [invoiceError, setInvoiceError] = useState('');
  const [fileRecord, setFileRecord] = useState(null);
  const [objectUrl, setObjectUrl] = useState('');

  const loadInvoice = useCallback(async () => {
    if (!purchase?.invoiceFileId) {
      setInvoiceError('No invoice file ID is linked to this purchase.');
      setLoadingInvoice(false);
      return;
    }

    setLoadingInvoice(true);
    setInvoiceError('');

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
      setInvoiceError(
        err?.message || 'Unable to load original invoice from IndexedDB.'
      );
    } finally {
      setLoadingInvoice(false);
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
    link.href = urlSafe(objectUrl);
    link.download = fileRecord.fileName || `invoice-${purchase.id}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenNewTab = () => {
    if (!objectUrl) return;
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
  };

  const lastUpdated =
    purchase.reviewedAt || purchase.updatedAt || purchase.submittedAt;
  const pdf = isPdfRecord(fileRecord);

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-details-title"
    >
      <div className="modal modal--lg">
        <div className="modal__header">
          <div>
            <div className="details-title-row">
              <span className="mono serial-chip">
                #{formatSerialNumber(purchase.serialNumber)}
              </span>
              <h2 id="user-details-title" className="modal__title">
                Purchase Details — {purchase.id}
              </h2>
              <span className={getStatusBadgeClass(purchase.status)}>
                {purchase.status}
              </span>
            </div>
            <p className="modal__subtitle">
              Submitted {formatDateTime(purchase.submittedAt)} • Last status update{' '}
              {formatDateTime(lastUpdated)}
            </p>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close purchase details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal__body">
          <div className="details-grid">
            <div className="details-section">
              <h3 className="details-section__title">Purchase Information</h3>
              <dl className="details-list">
                <div className="details-item">
                  <dt>Serial Number / Purchase ID</dt>
                  <dd className="mono">
                    #{formatSerialNumber(purchase.serialNumber)} • {purchase.id}
                  </dd>
                </div>
                <div className="details-item">
                  <dt>Purchase / Material Name</dt>
                  <dd className="font-semibold">{purchase.materialName}</dd>
                </div>
                <div className="details-item">
                  <dt>Category</dt>
                  <dd>{purchase.category}</dd>
                </div>
                <div className="details-item">
                  <dt>Description</dt>
                  <dd>{purchase.description || 'No description provided.'}</dd>
                </div>
              </dl>
            </div>

            <div className="details-section">
              <h3 className="details-section__title">Supplier &amp; Timeline</h3>
              <dl className="details-list">
                <div className="details-item">
                  <dt>
                    <Building2 size={13} className="inline-icon" /> Supplier Name
                  </dt>
                  <dd className="font-semibold">{purchase.supplierName}</dd>
                </div>
                <div className="details-item">
                  <dt>
                    <Hash size={13} className="inline-icon" /> Supplier VAT Number
                  </dt>
                  <dd className="mono">{purchase.supplierVatNumber}</dd>
                </div>
                <div className="details-item">
                  <dt>
                    <FileText size={13} className="inline-icon" /> Invoice Number
                  </dt>
                  <dd className="mono">{purchase.invoiceNumber}</dd>
                </div>
                <div className="details-item">
                  <dt>
                    <Calendar size={13} className="inline-icon" /> Invoice Date
                  </dt>
                  <dd>{formatDate(purchase.invoiceDate)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="details-financial-bar">
            <div className="details-fin-cell">
              <span>Purchase Amount (SAR)</span>
              <strong>{formatSAR(purchase.purchaseAmount)}</strong>
            </div>
            <div className="details-fin-cell">
              <span>VAT Amount (SAR)</span>
              <strong>{formatSAR(purchase.vatAmount)}</strong>
            </div>
            <div className="details-fin-cell details-fin-cell--total">
              <span>Grand Total (SAR)</span>
              <strong>{formatSAR(purchase.grandTotal)}</strong>
            </div>
          </div>

          {/* Read-only Admin Remarks */}
          <div className="user-remarks-card">
            <div className="user-remarks-card__header">
              <MessageSquare size={15} />
              <span>Admin Remarks</span>
              <span className={getStatusBadgeClass(purchase.status)}>
                {purchase.status}
              </span>
            </div>
            <p className="user-remarks-card__text">
              {purchase.adminRemarks
                ? purchase.adminRemarks
                : 'No admin remarks yet. Status updates automatically when reviewed by Admin.'}
            </p>
          </div>

          {/* Inline Original Invoice Preview */}
          <div className="user-invoice-section">
            <div className="details-invoice-box">
              <div>
                <div className="details-invoice-box__label">
                  Original Uploaded Invoice (IndexedDB)
                </div>
                <div className="details-invoice-box__name">
                  {fileRecord
                    ? `${fileRecord.fileName} (${formatFileSize(fileRecord.fileSize)})`
                    : `${purchase.invoiceFileName || 'Invoice File'} (${formatFileSize(
                        purchase.invoiceFileSize
                      )})`}
                </div>
              </div>
              {fileRecord && objectUrl && (
                <div className="details-invoice-box__actions">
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
                    Download
                  </button>
                </div>
              )}
            </div>

            <div className="user-invoice-preview-box">
              {loadingInvoice && (
                <div className="preview-state">
                  <Loader2 size={24} className="spin text-blue" />
                  <p className="preview-state__sub">
                    Loading original invoice from IndexedDB...
                  </p>
                </div>
              )}

              {!loadingInvoice && invoiceError && (
                <div className="preview-state preview-state--error">
                  <AlertTriangle size={26} className="text-danger" />
                  <p className="preview-state__sub">{invoiceError}</p>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={loadInvoice}
                  >
                    <RefreshCw size={14} />
                    Retry
                  </button>
                </div>
              )}

              {!loadingInvoice && !invoiceError && objectUrl && fileRecord && (
                pdf ? (
                  <iframe
                    src={objectUrl}
                    title={`Invoice PDF: ${fileRecord.fileName}`}
                    className="uploaded-card__pdf-frame"
                  />
                ) : (
                  <img
                    src={objectUrl}
                    alt={`Original invoice: ${fileRecord.fileName}`}
                    className="uploaded-card__img"
                  />
                )
              )}
            </div>
          </div>
        </div>

        <div className="modal__footer">
          <span className="field-hint">
            Submission Date: {formatDateTime(purchase.submittedAt)}
          </span>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function urlSafe(url) {
  return url;
}
