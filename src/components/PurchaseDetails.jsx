import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  Flag,
  Eye,
  Download,
  Save,
  FileText,
  Building2,
  Calendar,
  Hash,
} from 'lucide-react';
import { PURCHASE_STATUS } from '../utils/purchaseStorage';
import {
  formatSAR,
  formatDate,
  formatDateTime,
  formatFileSize,
  getStatusBadgeClass,
} from '../utils/formatters';

export default function PurchaseDetails({
  purchase,
  onClose,
  onUpdateStatus,
  onViewInvoice,
  onDownloadInvoice,
}) {
  const [remarks, setRemarks] = useState(purchase.adminRemarks || '');
  const [savedFeedback, setSavedFeedback] = useState('');

  useEffect(() => {
    setRemarks(purchase.adminRemarks || '');
    setSavedFeedback('');
  }, [purchase]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleAction = (newStatus) => {
    onUpdateStatus(purchase.id, {
      status: newStatus,
      adminRemarks: remarks.trim(),
      reviewedAt: new Date().toISOString(),
    });
    setSavedFeedback(`Status updated to "${newStatus}".`);
  };

  const handleSaveRemarksOnly = () => {
    onUpdateStatus(purchase.id, {
      adminRemarks: remarks.trim(),
    });
    setSavedFeedback('Admin remarks saved.');
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-details-title"
    >
      <div className="modal modal--lg">
        <div className="modal__header">
          <div>
            <div className="details-title-row">
              <h2 id="purchase-details-title" className="modal__title">
                Purchase Details — {purchase.id}
              </h2>
              <span className={getStatusBadgeClass(purchase.status)}>{purchase.status}</span>
            </div>
            <p className="modal__subtitle">
              Submitted on {formatDateTime(purchase.submittedAt)}
              {purchase.reviewedAt ? ` • Last reviewed ${formatDateTime(purchase.reviewedAt)}` : ''}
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
              <h3 className="details-section__title">Procurement Information</h3>
              <dl className="details-list">
                <div className="details-item">
                  <dt>Material / Purchase Name</dt>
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
              <h3 className="details-section__title">Supplier &amp; Invoice</h3>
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
              <span>Purchase Amount (Before VAT)</span>
              <strong>{formatSAR(purchase.purchaseAmount)}</strong>
            </div>
            <div className="details-fin-cell">
              <span>VAT Amount</span>
              <strong>{formatSAR(purchase.vatAmount)}</strong>
            </div>
            <div className="details-fin-cell details-fin-cell--total">
              <span>Grand Total</span>
              <strong>{formatSAR(purchase.grandTotal)}</strong>
            </div>
          </div>

          <div className="details-invoice-box">
            <div>
              <div className="details-invoice-box__label">Attached Original Invoice</div>
              <div className="details-invoice-box__name">
                {purchase.invoiceFileName || 'Original Invoice File'} (
                {formatFileSize(purchase.invoiceFileSize)})
              </div>
            </div>
            <div className="details-invoice-box__actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onViewInvoice(purchase)}
              >
                <Eye size={14} />
                View Invoice
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onDownloadInvoice(purchase)}
              >
                <Download size={14} />
                Download Original
              </button>
            </div>
          </div>

          <div className="details-remarks-box">
            <label htmlFor="adminRemarks" className="form-label">
              Admin Review Remarks
            </label>
            <textarea
              id="adminRemarks"
              rows={3}
              value={remarks}
              onChange={(e) => {
                setRemarks(e.target.value);
                if (savedFeedback) setSavedFeedback('');
              }}
              placeholder="Add verification notes, VAT discrepancy details, or correction instructions..."
              className="form-input form-textarea"
            />
            {savedFeedback && (
              <div className="inline-feedback" role="status">
                <CheckCircle2 size={14} />
                <span>{savedFeedback}</span>
              </div>
            )}
          </div>
        </div>

        <div className="modal__footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleSaveRemarksOnly}
          >
            <Save size={15} />
            Save Remarks
          </button>
          <div className="modal__footer-right">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => handleAction(PURCHASE_STATUS.UNDER_REVIEW)}
            >
              Under Review
            </button>
            <button
              type="button"
              className="btn btn--warning"
              onClick={() => handleAction(PURCHASE_STATUS.CORRECTION_REQUIRED)}
            >
              <Flag size={15} />
              Correction Required
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => handleAction(PURCHASE_STATUS.REJECTED)}
            >
              <X size={15} />
              Reject
            </button>
            <button
              type="button"
              className="btn btn--success"
              onClick={() => handleAction(PURCHASE_STATUS.APPROVED)}
            >
              <CheckCircle2 size={15} />
              Approve
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
