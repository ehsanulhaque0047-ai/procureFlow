import React, { useMemo, useState } from 'react';
import { ClipboardList, Eye, Inbox } from 'lucide-react';
import UserPurchaseDetails from './UserPurchaseDetails';
import { CURRENT_DEMO_USER } from '../utils/purchaseStorage';
import {
  formatSAR,
  formatDateTime,
  formatSerialNumber,
  getStatusBadgeClass,
} from '../utils/formatters';

export default function UserPurchaseRecords({ purchases }) {
  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);

  // Filter strictly to purchases submitted by the current demo user
  const myPurchases = useMemo(
    () =>
      purchases.filter(
        (p) => !p.userName || p.userName === CURRENT_DEMO_USER
      ),
    [purchases]
  );

  const selectedPurchase = useMemo(
    () => myPurchases.find((p) => p.id === selectedPurchaseId) || null,
    [myPurchases, selectedPurchaseId]
  );

  return (
    <div className="page-container user-records-container">
      <section className="card" aria-label="My Purchase Records">
        <div className="card__header">
          <div className="register-header-left">
            <h2 className="card__title">
              <ClipboardList size={18} className="inline-icon text-blue" />
              My Purchase Records
            </h2>
            <span className="card__badge">
              {myPurchases.length}{' '}
              {myPurchases.length === 1 ? 'Submission' : 'Submissions'}
            </span>
          </div>
          <span className="field-hint">
            Logged in as: <strong>{CURRENT_DEMO_USER}</strong>
          </span>
        </div>

        {myPurchases.length === 0 ? (
          <div className="empty-state empty-state--compact">
            <div className="empty-state__icon">
              <Inbox size={24} />
            </div>
            <h3 className="empty-state__title">No purchase submissions yet</h3>
            <p className="empty-state__text">
              Submit a purchase above to track its real-time review status here.
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Serial No.</th>
                  <th>Purchase ID</th>
                  <th>Purchase / Material Name</th>
                  <th>Supplier Name</th>
                  <th>Invoice Number</th>
                  <th className="text-right">Purchase Amount (SAR)</th>
                  <th className="text-right">VAT Amount (SAR)</th>
                  <th className="text-right">Grand Total (SAR)</th>
                  <th>Submission Date</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {myPurchases.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="mono serial-chip">
                        {formatSerialNumber(item.serialNumber)}
                      </span>
                    </td>
                    <td>
                      <span className="mono id-chip">{item.id}</span>
                    </td>
                    <td>
                      <div className="cell-primary">{item.materialName}</div>
                      <div className="cell-secondary">{item.category}</div>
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
                    <td className="whitespace-nowrap cell-secondary">
                      {formatDateTime(item.submittedAt)}
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(item.status)}>
                        {item.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn-action btn-action--primary"
                        onClick={() => setSelectedPurchaseId(item.id)}
                      >
                        <Eye size={14} />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedPurchase && (
        <UserPurchaseDetails
          purchase={selectedPurchase}
          onClose={() => setSelectedPurchaseId(null)}
        />
      )}
    </div>
  );
}
