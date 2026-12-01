import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  ArrowUpDown,
  Eye,
  Download,
  Trash2,
  Inbox,
} from 'lucide-react';
import {
  formatSAR,
  formatDate,
  formatSerialNumber,
  getStatusBadgeClass,
} from '../utils/formatters';

export default function PurchaseRegister({
  purchases,
  onViewInvoice,
  onDownloadInvoice,
  onDeletePurchase,
}) {
  const [sortOrder, setSortOrder] = useState('asc');

  const orderedRegister = useMemo(() => {
    const copy = [...purchases];
    copy.sort((a, b) => {
      const snA = Number(a.serialNumber) || 0;
      const snB = Number(b.serialNumber) || 0;
      return sortOrder === 'asc' ? snA - snB : snB - snA;
    });
    return copy;
  }, [purchases, sortOrder]);

  return (
    <section className="card register-card" aria-label="Sequential Purchase Register">
      <div className="card__header">
        <div className="register-header-left">
          <h2 className="card__title">
            <BookOpenCheck size={18} className="inline-icon text-blue" />
            Sequential Purchase Register
          </h2>
          <span className="card__badge">Permanent Serial Ledger (SAR)</span>
        </div>

        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
          title="Toggle serial sort order without changing permanent serial numbers"
        >
          <ArrowUpDown size={14} />
          Serial: {sortOrder === 'asc' ? '0001 → Latest' : 'Latest → 0001'}
        </button>
      </div>

      {orderedRegister.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <div className="empty-state__icon">
            <Inbox size={24} />
          </div>
          <h3 className="empty-state__title">Purchase Register is empty</h3>
          <p className="empty-state__text">
            Submitted purchases will be permanently logged here with sequential serial numbers (0001, 0002, 0003...).
          </p>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Serial No.</th>
                <th>Purchase ID</th>
                <th>Purchase Date</th>
                <th>User Name</th>
                <th>Material Name</th>
                <th>Supplier Name</th>
                <th>Invoice Number</th>
                <th className="text-right">Purchase Amount</th>
                <th className="text-right">VAT Amount</th>
                <th className="text-right">Grand Total</th>
                <th>Review Status</th>
                <th className="text-right">Original Invoice</th>
              </tr>
            </thead>
            <tbody>
              {orderedRegister.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="mono serial-chip">
                      {formatSerialNumber(item.serialNumber)}
                    </span>
                  </td>
                  <td>
                    <span className="mono id-chip">{item.id}</span>
                  </td>
                  <td className="whitespace-nowrap">{formatDate(item.invoiceDate)}</td>
                  <td className="whitespace-nowrap">{item.userName || 'Procurement User'}</td>
                  <td>
                    <span className="cell-primary">{item.materialName}</span>
                  </td>
                  <td>{item.supplierName}</td>
                  <td>
                    <span className="mono">{item.invoiceNumber}</span>
                  </td>
                  <td className="text-right whitespace-nowrap">
                    {formatSAR(item.purchaseAmount)}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    {formatSAR(item.vatAmount)}
                  </td>
                  <td className="text-right whitespace-nowrap font-semibold">
                    {formatSAR(item.grandTotal)}
                  </td>
                  <td>
                    <span className={getStatusBadgeClass(item.status)}>{item.status}</span>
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
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        className="btn-action"
                        onClick={() => onDownloadInvoice(item)}
                        title="Download Original Invoice"
                      >
                        <Download size={14} />
                      </button>
                      {onDeletePurchase && (
                        <button
                          type="button"
                          className="btn-action btn-action--danger"
                          onClick={() => onDeletePurchase(item.id)}
                          title="Delete register entry (serial number will never be reused)"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
