import React from 'react';
import {
  Eye,
  FileSearch,
  Download,
  CheckCircle2,
  Flag,
  Clock,
  Inbox,
} from 'lucide-react';
import { PURCHASE_STATUS } from '../utils/purchaseStorage';
import {
  formatSAR,
  formatDate,
  formatDateTime,
  getStatusBadgeClass,
} from '../utils/formatters';

export default function PurchaseTable({
  purchases,
  totalCount,
  onViewInvoice,
  onViewDetails,
  onDownloadInvoice,
  onQuickStatusChange,
}) {
  if (!purchases || purchases.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state__icon">
          <Inbox size={28} />
        </div>
        <h3 className="empty-state__title">
          {totalCount === 0 ? 'No purchases submitted yet' : 'No matching records found'}
        </h3>
        <p className="empty-state__text">
          {totalCount === 0
            ? 'Switch to the User Dashboard to submit a purchase with an original invoice attachment.'
            : 'Try adjusting your search query or status filter to see more records.'}
        </p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Purchase ID</th>
            <th>Material Name</th>
            <th>Supplier</th>
            <th>Invoice Number</th>
            <th>Invoice Date</th>
            <th className="text-right">Purchase Amount</th>
            <th className="text-right">VAT Amount</th>
            <th className="text-right">Grand Total</th>
            <th>Submission Date</th>
            <th>Status</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="mono id-chip">{item.id}</span>
              </td>
              <td>
                <div className="cell-primary">{item.materialName}</div>
                <div className="cell-secondary">{item.category}</div>
              </td>
              <td>
                <div className="cell-primary">{item.supplierName}</div>
                <div className="cell-secondary mono">VAT: {item.supplierVatNumber}</div>
              </td>
              <td>
                <span className="mono">{item.invoiceNumber}</span>
              </td>
              <td className="whitespace-nowrap">{formatDate(item.invoiceDate)}</td>
              <td className="text-right whitespace-nowrap">
                {formatSAR(item.purchaseAmount)}
              </td>
              <td className="text-right whitespace-nowrap">
                {formatSAR(item.vatAmount)}
              </td>
              <td className="text-right whitespace-nowrap font-semibold">
                {formatSAR(item.grandTotal)}
              </td>
              <td className="whitespace-nowrap cell-secondary">
                {formatDateTime(item.submittedAt)}
              </td>
              <td>
                <span className={getStatusBadgeClass(item.status)}>{item.status}</span>
                {item.adminRemarks && (
                  <div className="cell-remark" title={item.adminRemarks}>
                    Note: {item.adminRemarks}
                  </div>
                )}
              </td>
              <td>
                <div className="table-actions">
                  <button
                    type="button"
                    className="btn-action btn-action--primary"
                    onClick={() => onViewInvoice(item)}
                    title="View Original Invoice"
                  >
                    <Eye size={14} />
                    <span>View Invoice</span>
                  </button>
                  <button
                    type="button"
                    className="btn-action"
                    onClick={() => onViewDetails(item)}
                    title="View Purchase Details & Remarks"
                  >
                    <FileSearch size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-action"
                    onClick={() => onDownloadInvoice(item)}
                    title="Download Original Invoice"
                  >
                    <Download size={14} />
                  </button>
                  {item.status !== PURCHASE_STATUS.UNDER_REVIEW &&
                    item.status !== PURCHASE_STATUS.APPROVED && (
                      <button
                        type="button"
                        className="btn-action"
                        onClick={() =>
                          onQuickStatusChange(item.id, PURCHASE_STATUS.UNDER_REVIEW)
                        }
                        title="Start Review (Under Review)"
                      >
                        <Clock size={14} />
                      </button>
                    )}
                  {item.status !== PURCHASE_STATUS.APPROVED && (
                    <button
                      type="button"
                      className="btn-action btn-action--success"
                      onClick={() => onQuickStatusChange(item.id, PURCHASE_STATUS.APPROVED)}
                      title="Approve Purchase"
                    >
                      <CheckCircle2 size={14} />
                    </button>
                  )}
                  {item.status !== PURCHASE_STATUS.CORRECTION_REQUIRED && (
                    <button
                      type="button"
                      className="btn-action btn-action--warning"
                      onClick={() =>
                        onQuickStatusChange(item.id, PURCHASE_STATUS.CORRECTION_REQUIRED)
                      }
                      title="Mark Correction Required"
                    >
                      <Flag size={14} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
