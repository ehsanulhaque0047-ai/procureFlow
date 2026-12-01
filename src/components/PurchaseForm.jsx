import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Calculator,
  Send,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import InvoiceUploader from './InvoiceUploader';
import {
  CURRENT_DEMO_USER,
  PURCHASE_CATEGORIES,
  PURCHASE_STATUS,
  generatePurchaseId,
  getNextSerialNumber,
} from '../utils/purchaseStorage';
import { saveInvoiceFile } from '../utils/invoiceDb';
import { formatSAR, formatSerialNumber } from '../utils/formatters';

const INITIAL_FORM = {
  materialName: '',
  category: '',
  supplierName: '',
  supplierVatNumber: '',
  invoiceNumber: '',
  invoiceDate: '',
  purchaseAmount: '',
  vatAmount: '',
  description: '',
};

export default function PurchaseForm({ onPurchaseSubmitted }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState(null);

  const parsedPurchaseAmount = useMemo(() => {
    const val = parseFloat(form.purchaseAmount);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }, [form.purchaseAmount]);

  const parsedVatAmount = useMemo(() => {
    const val = parseFloat(form.vatAmount);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }, [form.vatAmount]);

  const grandTotal = useMemo(
    () => parsedPurchaseAmount + parsedVatAmount,
    [parsedPurchaseAmount, parsedVatAmount]
  );

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (submitBanner) {
      setSubmitBanner(null);
    }
  };

  const handleFileChange = (file) => {
    setInvoiceFile(file);
    if (errors.invoiceFile) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.invoiceFile;
        return next;
      });
    }
    if (submitBanner) {
      setSubmitBanner(null);
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.materialName.trim()) {
      nextErrors.materialName = 'Purchase / Material Name is required.';
    }
    if (!form.category) {
      nextErrors.category = 'Please select a Purchase Category.';
    }
    if (!form.supplierName.trim()) {
      nextErrors.supplierName = 'Supplier Name is required.';
    }
    if (!form.supplierVatNumber.trim()) {
      nextErrors.supplierVatNumber = 'Supplier VAT Number is required.';
    } else if (!/^[0-9A-Za-z-]{8,20}$/.test(form.supplierVatNumber.trim())) {
      nextErrors.supplierVatNumber =
        'Enter a valid VAT registration number (8–20 alphanumeric characters).';
    }
    if (!form.invoiceNumber.trim()) {
      nextErrors.invoiceNumber = 'Invoice Number is required.';
    }
    if (!form.invoiceDate) {
      nextErrors.invoiceDate = 'Invoice Date is required.';
    }

    if (form.purchaseAmount === '' || Number.isNaN(Number(form.purchaseAmount))) {
      nextErrors.purchaseAmount = 'Enter a valid Purchase Amount (SAR).';
    } else if (Number(form.purchaseAmount) <= 0) {
      nextErrors.purchaseAmount = 'Purchase Amount must be greater than 0.';
    }

    if (form.vatAmount === '' || Number.isNaN(Number(form.vatAmount))) {
      nextErrors.vatAmount = 'Enter a valid VAT Amount (SAR). Use 0 if exempt.';
    } else if (Number(form.vatAmount) < 0) {
      nextErrors.vatAmount = 'VAT Amount cannot be negative.';
    }

    if (!invoiceFile) {
      nextErrors.invoiceFile = 'Original invoice attachment (JPG, PNG, or PDF) is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setInvoiceFile(null);
    setErrors({});
    setSubmitBanner(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setSubmitBanner({
        type: 'error',
        message: 'Please correct the highlighted fields and attach the original invoice.',
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitBanner(null);

    try {
      const purchaseId = generatePurchaseId();
      const invoiceFileId = `INV-${purchaseId}`;

      // 1. Save actual File object in IndexedDB without modification
      const fileMeta = await saveInvoiceFile(invoiceFileId, invoiceFile);

      // 2. Assign permanent sequential serial number only after file upload succeeds
      const serialNumber = getNextSerialNumber();

      // 3. Construct purchase metadata record for LocalStorage
      const purchaseRecord = {
        serialNumber,
        id: purchaseId,
        userName: CURRENT_DEMO_USER,
        materialName: form.materialName.trim(),
        category: form.category,
        supplierName: form.supplierName.trim(),
        supplierVatNumber: form.supplierVatNumber.trim(),
        invoiceNumber: form.invoiceNumber.trim(),
        invoiceDate: form.invoiceDate,
        purchaseAmount: Number(parsedPurchaseAmount.toFixed(2)),
        vatAmount: Number(parsedVatAmount.toFixed(2)),
        grandTotal: Number(grandTotal.toFixed(2)),
        currency: 'SAR',
        description: form.description.trim(),
        invoiceFileId: fileMeta.id,
        invoiceFileName: fileMeta.fileName,
        invoiceFileType: fileMeta.fileType,
        invoiceFileSize: fileMeta.fileSize,
        submittedAt: new Date().toISOString(),
        status: PURCHASE_STATUS.SUBMITTED,
        adminRemarks: '',
        reviewedAt: null,
      };

      onPurchaseSubmitted(purchaseRecord);

      // Reset form after successful submission
      setForm(INITIAL_FORM);
      setInvoiceFile(null);
      setErrors({});
      setSubmitBanner({
        type: 'success',
        title: `Purchase #${formatSerialNumber(serialNumber)} (${purchaseId}) submitted successfully`,
        message: `Invoice "${fileMeta.fileName}" was stored in IndexedDB and purchase metadata was saved. It is now visible in the Admin Dashboard.`,
      });
    } catch (err) {
      setSubmitBanner({
        type: 'error',
        message: err?.message || 'Failed to submit purchase. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Submit New Purchase</h1>
          <p className="page-subtitle">
            Enter procurement details, record VAT breakdown in SAR, and attach the original supplier invoice.
          </p>
        </div>
      </div>

      {submitBanner && (
        <div
          className={`alert ${
            submitBanner.type === 'success' ? 'alert--success' : 'alert--error'
          }`}
          role="status"
        >
          {submitBanner.type === 'success' ? (
            <CheckCircle2 size={20} className="alert__icon" />
          ) : (
            <AlertCircle size={20} className="alert__icon" />
          )}
          <div className="alert__body">
            {submitBanner.title && <div className="alert__title">{submitBanner.title}</div>}
            <div className="alert__message">{submitBanner.message}</div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="purchase-form-layout">
        <div className="form-main-col">
          {/* Purchase & Supplier Information */}
          <section className="card">
            <div className="card__header">
              <h2 className="card__title">Purchase &amp; Supplier Details</h2>
              <span className="card__badge">Required Fields *</span>
            </div>

            <div className="form-grid">
              <div className="form-field form-field--full">
                <label htmlFor="materialName" className="form-label">
                  Purchase / Material Name <span className="req">*</span>
                </label>
                <input
                  id="materialName"
                  name="materialName"
                  type="text"
                  value={form.materialName}
                  onChange={handleFieldChange}
                  placeholder="e.g., Dell Latitude 5550 Workstations (x5)"
                  className={`form-input ${errors.materialName ? 'form-input--error' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.materialName && (
                  <span className="field-error">{errors.materialName}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="category" className="form-label">
                  Purchase Category <span className="req">*</span>
                </label>
                <select
                  id="category"
                  name="category"
                  value={form.category}
                  onChange={handleFieldChange}
                  className={`form-input ${errors.category ? 'form-input--error' : ''}`}
                  disabled={isSubmitting}
                >
                  <option value="">Select category...</option>
                  {PURCHASE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && <span className="field-error">{errors.category}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="supplierName" className="form-label">
                  Supplier Name <span className="req">*</span>
                </label>
                <input
                  id="supplierName"
                  name="supplierName"
                  type="text"
                  value={form.supplierName}
                  onChange={handleFieldChange}
                  placeholder="e.g., Al-Futtaim Tech Solutions LLC"
                  className={`form-input ${errors.supplierName ? 'form-input--error' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.supplierName && (
                  <span className="field-error">{errors.supplierName}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="supplierVatNumber" className="form-label">
                  Supplier VAT Number <span className="req">*</span>
                </label>
                <input
                  id="supplierVatNumber"
                  name="supplierVatNumber"
                  type="text"
                  value={form.supplierVatNumber}
                  onChange={handleFieldChange}
                  placeholder="e.g., 300123456700003"
                  className={`form-input ${errors.supplierVatNumber ? 'form-input--error' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.supplierVatNumber && (
                  <span className="field-error">{errors.supplierVatNumber}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="invoiceNumber" className="form-label">
                  Invoice Number <span className="req">*</span>
                </label>
                <input
                  id="invoiceNumber"
                  name="invoiceNumber"
                  type="text"
                  value={form.invoiceNumber}
                  onChange={handleFieldChange}
                  placeholder="e.g., INV-2026-8841"
                  className={`form-input ${errors.invoiceNumber ? 'form-input--error' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.invoiceNumber && (
                  <span className="field-error">{errors.invoiceNumber}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="invoiceDate" className="form-label">
                  Invoice Date <span className="req">*</span>
                </label>
                <input
                  id="invoiceDate"
                  name="invoiceDate"
                  type="date"
                  value={form.invoiceDate}
                  onChange={handleFieldChange}
                  className={`form-input ${errors.invoiceDate ? 'form-input--error' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.invoiceDate && (
                  <span className="field-error">{errors.invoiceDate}</span>
                )}
              </div>

              <div className="form-field form-field--full">
                <label htmlFor="description" className="form-label">
                  Description / Notes
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  value={form.description}
                  onChange={handleFieldChange}
                  placeholder="Optional procurement justification, cost center, or delivery notes..."
                  className="form-input form-textarea"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </section>

          {/* Invoice Upload */}
          <section className="card">
            <div className="card__header">
              <h2 className="card__title">
                Upload Original Invoice <span className="req">*</span>
              </h2>
              <span className="card__badge">JPG, JPEG, PNG, PDF</span>
            </div>
            <InvoiceUploader
              file={invoiceFile}
              onFileChange={handleFileChange}
              error={errors.invoiceFile}
              disabled={isSubmitting}
            />
          </section>
        </div>

        {/* Right Sticky Financial Column */}
        <aside className="form-side-col">
          <section className="card card--sticky">
            <div className="card__header">
              <h2 className="card__title">
                <Calculator size={18} className="inline-icon" />
                Financial Summary
              </h2>
              <span className="currency-pill">SAR</span>
            </div>

            <div className="financial-fields">
              <div className="form-field">
                <label htmlFor="purchaseAmount" className="form-label">
                  Purchase Amount (SAR) <span className="req">*</span>
                </label>
                <div className="input-prefix-wrap">
                  <span className="input-prefix">SAR</span>
                  <input
                    id="purchaseAmount"
                    name="purchaseAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.purchaseAmount}
                    onChange={handleFieldChange}
                    placeholder="0.00"
                    className={`form-input form-input--with-prefix ${
                      errors.purchaseAmount ? 'form-input--error' : ''
                    }`}
                    disabled={isSubmitting}
                  />
                </div>
                <span className="field-hint">Amount before VAT</span>
                {errors.purchaseAmount && (
                  <span className="field-error">{errors.purchaseAmount}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="vatAmount" className="form-label">
                  VAT Amount (SAR) <span className="req">*</span>
                </label>
                <div className="input-prefix-wrap">
                  <span className="input-prefix">SAR</span>
                  <input
                    id="vatAmount"
                    name="vatAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.vatAmount}
                    onChange={handleFieldChange}
                    placeholder="0.00"
                    className={`form-input form-input--with-prefix ${
                      errors.vatAmount ? 'form-input--error' : ''
                    }`}
                    disabled={isSubmitting}
                  />
                </div>
                <span className="field-hint">Enter VAT amount manually</span>
                {errors.vatAmount && (
                  <span className="field-error">{errors.vatAmount}</span>
                )}
              </div>
            </div>

            <div className="summary-divider" />

            <div className="summary-rows">
              <div className="summary-row">
                <span>Purchase Subtotal</span>
                <span>{formatSAR(parsedPurchaseAmount)}</span>
              </div>
              <div className="summary-row">
                <span>VAT Amount</span>
                <span>{formatSAR(parsedVatAmount)}</span>
              </div>
              <div className="summary-row summary-row--total">
                <span>Grand Total</span>
                <span>{formatSAR(grandTotal)}</span>
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn--primary btn--full"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Submitting Purchase...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Submit Purchase
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn--secondary btn--full"
                onClick={handleReset}
                disabled={isSubmitting}
              >
                <RotateCcw size={15} />
                Clear Form
              </button>
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}
