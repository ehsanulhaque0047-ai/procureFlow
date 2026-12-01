import React, { useMemo, useState } from 'react';
import {
  FileStack,
  Coins,
  Receipt,
  Wallet,
  Clock,
  CheckCircle2,
  Search,
  AlertCircle,
} from 'lucide-react';
import PurchaseTable from './PurchaseTable';
import PurchaseRegister from './PurchaseRegister';
import InvoicePreview from './InvoicePreview';
import PurchaseDetails from './PurchaseDetails';
import { PURCHASE_STATUS } from '../utils/purchaseStorage';
import { getInvoiceFile } from '../utils/invoiceDb';
import { formatSAR } from '../utils/formatters';

const FILTER_OPTIONS = [
  'All',
  PURCHASE_STATUS.SUBMITTED,
  PURCHASE_STATUS.UNDER_REVIEW,
  PURCHASE_STATUS.APPROVED,
  PURCHASE_STATUS.CORRECTION_REQUIRED,
  PURCHASE_STATUS.REJECTED,
];

export default function AdminDashboard({
  purchases,
  onUpdatePurchase,
  onDeletePurchase,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [previewPurchase, setPreviewPurchase] = useState(null);
  const [detailsPurchaseId, setDetailsPurchaseId] = useState(null);
  const [actionAlert, setActionAlert] = useState(null);

  const stats = useMemo(() => {
    return purchases.reduce(
      (acc, item) => {
        acc.totalPurchases += 1;
        acc.totalPurchaseAmount += Number(item.purchaseAmount) || 0;
        acc.totalVat += Number(item.vatAmount) || 0;
        acc.totalExpenditure += Number(item.grandTotal) || 0;
        if (
          item.status === PURCHASE_STATUS.SUBMITTED ||
          item.status === PURCHASE_STATUS.UNDER_REVIEW ||
          item.status === 'Pending Review'
        ) {
          acc.pendingReviews += 1;
        }
        if (
          item.status === PURCHASE_STATUS.APPROVED ||
          item.status === 'Reviewed'
        ) {
          acc.reviewedRecords += 1;
        }
        return acc;
      },
      {
        totalPurchases: 0,
        totalPurchaseAmount: 0,
        totalVat: 0,
        totalExpenditure: 0,
        pendingReviews: 0,
        reviewedRecords: 0,
      }
    );
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return purchases.filter((item) => {
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.materialName.toLowerCase().includes(q) ||
        item.supplierName.toLowerCase().includes(q) ||
        item.invoiceNumber.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q))
      );
    });
  }, [purchases, searchQuery, statusFilter]);

  const activeDetailsPurchase = useMemo(
    () => purchases.find((p) => p.id === detailsPurchaseId) || null,
    [purchases, detailsPurchaseId]
  );

  const handleDownloadInvoice = async (purchase) => {
    setActionAlert(null);
    try {
      const record = await getInvoiceFile(purchase.invoiceFileId);
      const url = URL.createObjectURL(record.fileBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = record.fileName || `invoice-${purchase.id}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setActionAlert({
        type: 'error',
        message: `Could not download invoice for ${purchase.id}: ${
          err?.message || 'File missing or corrupted in IndexedDB.'
        }`,
      });
    }
  };

  const handleQuickStatusChange = (purchaseId, newStatus) => {
    onUpdatePurchase(purchaseId, {
      status: newStatus,
      reviewedAt: new Date().toISOString(),
    });
    setActionAlert({
      type: 'success',
      message: `Purchase ${purchaseId} marked as "${newStatus}".`,
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Purchase Review Dashboard</h1>
          <p className="page-subtitle">
            Audit submitted purchases, inspect original invoices from IndexedDB, and record review decisions.
          </p>
        </div>
      </div>

      {actionAlert && (
        <div
          className={`alert ${
            actionAlert.type === 'error' ? 'alert--error' : 'alert--success'
          }`}
          role="status"
        >
          {actionAlert.type === 'error' ? (
            <AlertCircle size={18} className="alert__icon" />
          ) : (
            <CheckCircle2 size={18} className="alert__icon" />
          )}
          <div className="alert__body">
            <div className="alert__message">{actionAlert.message}</div>
          </div>
          <button
            type="button"
            className="btn-icon btn-icon--sm"
            onClick={() => setActionAlert(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <section className="stats-grid" aria-label="Purchase statistics">
        <div className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Total Purchases</span>
            <span className="stat-card__icon stat-card__icon--navy">
              <FileStack size={18} />
            </span>
          </div>
          <div className="stat-card__value">{stats.totalPurchases}</div>
          <div className="stat-card__foot">All submitted records</div>
        </div>

        <div className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Total Purchase Amount</span>
            <span className="stat-card__icon stat-card__icon--blue">
              <Coins size={18} />
            </span>
          </div>
          <div className="stat-card__value">{formatSAR(stats.totalPurchaseAmount)}</div>
          <div className="stat-card__foot">Excluding VAT</div>
        </div>

        <div className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Total VAT</span>
            <span className="stat-card__icon stat-card__icon--indigo">
              <Receipt size={18} />
            </span>
          </div>
          <div className="stat-card__value">{formatSAR(stats.totalVat)}</div>
          <div className="stat-card__foot">Input VAT recorded</div>
        </div>

        <div className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Total Expenditure</span>
            <span className="stat-card__icon stat-card__icon--navy">
              <Wallet size={18} />
            </span>
          </div>
          <div className="stat-card__value">{formatSAR(stats.totalExpenditure)}</div>
          <div className="stat-card__foot">Grand total (incl. VAT)</div>
        </div>

        <div className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Pending Reviews</span>
            <span className="stat-card__icon stat-card__icon--amber">
              <Clock size={18} />
            </span>
          </div>
          <div className="stat-card__value">{stats.pendingReviews}</div>
          <div className="stat-card__foot">Awaiting admin action</div>
        </div>

        <div className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Reviewed Records</span>
            <span className="stat-card__icon stat-card__icon--green">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="stat-card__value">{stats.reviewedRecords}</div>
          <div className="stat-card__foot">Verified &amp; approved</div>
        </div>
      </section>

      {/* Table Card */}
      <section className="card">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={16} className="search-box__icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Purchase ID, material, supplier, or invoice #..."
              className="search-box__input"
              aria-label="Search purchases"
            />
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Filter by status">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                role="tab"
                aria-selected={statusFilter === opt}
                className={`filter-tab ${statusFilter === opt ? 'filter-tab--active' : ''}`}
                onClick={() => setStatusFilter(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <PurchaseTable
          purchases={filteredPurchases}
          totalCount={purchases.length}
          onViewInvoice={(item) => setPreviewPurchase(item)}
          onViewDetails={(item) => setDetailsPurchaseId(item.id)}
          onDownloadInvoice={handleDownloadInvoice}
          onQuickStatusChange={handleQuickStatusChange}
        />
      </section>

      {/* Sequential Purchase Register */}
      <PurchaseRegister
        purchases={filteredPurchases}
        onViewInvoice={(item) => setPreviewPurchase(item)}
        onDownloadInvoice={handleDownloadInvoice}
        onDeletePurchase={onDeletePurchase}
      />

      {previewPurchase && (
        <InvoicePreview
          purchase={previewPurchase}
          onClose={() => setPreviewPurchase(null)}
        />
      )}

      {activeDetailsPurchase && (
        <PurchaseDetails
          purchase={activeDetailsPurchase}
          onClose={() => setDetailsPurchaseId(null)}
          onUpdateStatus={onUpdatePurchase}
          onViewInvoice={(item) => setPreviewPurchase(item)}
          onDownloadInvoice={handleDownloadInvoice}
        />
      )}
    </div>
  );
}
