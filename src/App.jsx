import React, { useEffect, useMemo, useState } from 'react';
import {
  FilePlus2,
  ShieldCheck,
  RotateCcw,
  Layers,
  Database,
  AlertTriangle,
  Menu,
  X,
} from 'lucide-react';
import PurchaseForm from './components/PurchaseForm';
import UserPurchaseRecords from './components/UserPurchaseRecords';
import AdminDashboard from './components/AdminDashboard';
import {
  PURCHASE_STATUS,
  addPurchase,
  clearAllPurchases,
  deletePurchaseRecord,
  getPurchases,
  updatePurchaseRecord,
} from './utils/purchaseStorage';
import { clearAllInvoices } from './utils/invoiceDb';

export default function App() {
  const [activeView, setActiveView] = useState('user');
  const [purchases, setPurchases] = useState(() => getPurchases());
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const handleStorageSync = () => {
      setPurchases(getPurchases());
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  const pendingCount = useMemo(
    () =>
      purchases.filter(
        (p) =>
          p.status === PURCHASE_STATUS.SUBMITTED ||
          p.status === PURCHASE_STATUS.UNDER_REVIEW ||
          p.status === 'Pending Review'
      ).length,
    [purchases]
  );

  const handlePurchaseSubmitted = (record) => {
    const updated = addPurchase(record);
    setPurchases(updated);
  };

  const handleUpdatePurchase = (purchaseId, updates) => {
    const updated = updatePurchaseRecord(purchaseId, updates);
    setPurchases(updated);
  };

  const handleDeletePurchase = (purchaseId) => {
    const updated = deletePurchaseRecord(purchaseId);
    setPurchases(updated);
  };

  const handleConfirmReset = async () => {
    setIsResetting(true);
    try {
      clearAllPurchases();
      await clearAllInvoices();
      setPurchases([]);
      setShowResetModal(false);
    } finally {
      setIsResetting(false);
    }
  };

  const switchView = (view) => {
    setActiveView(view);
    setMobileNavOpen(false);
  };

  return (
    <div className="app-shell">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <div className="brand-logo">
            <Layers size={20} />
          </div>
          <div>
            <div className="brand-name">ProcureFlow</div>
            <div className="brand-tag">Purchase Management</div>
          </div>
          <button
            type="button"
            className="btn-icon sidebar__close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar__section-label">Workspace Views</div>
        <nav className="sidebar__nav" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-item ${activeView === 'user' ? 'nav-item--active' : ''}`}
            onClick={() => switchView('user')}
          >
            <FilePlus2 size={18} />
            <span>User Dashboard</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeView === 'admin' ? 'nav-item--active' : ''}`}
            onClick={() => switchView('admin')}
          >
            <ShieldCheck size={18} />
            <span>Admin Dashboard</span>
            {pendingCount > 0 && (
              <span className="nav-badge" title={`${pendingCount} pending reviews`}>
                {pendingCount}
              </span>
            )}
          </button>
        </nav>

        <div className="sidebar__footer">
          <div className="storage-pill">
            <Database size={14} />
            <span>LocalStorage + IndexedDB</span>
          </div>
          <button
            type="button"
            className="btn btn--reset-demo"
            onClick={() => setShowResetModal(true)}
          >
            <RotateCcw size={14} />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="btn-icon topbar__menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="topbar__breadcrumb">
              <span className="topbar__module">Purchase Management</span>
              <span className="topbar__sep">/</span>
              <span className="topbar__current">
                {activeView === 'user' ? 'User Dashboard' : 'Admin Dashboard'}
              </span>
            </div>
          </div>

          <div className="topbar__right">
            <div className="view-switcher" role="group" aria-label="Switch dashboard view">
              <button
                type="button"
                className={`view-switcher__btn ${
                  activeView === 'user' ? 'view-switcher__btn--active' : ''
                }`}
                onClick={() => switchView('user')}
              >
                User View
              </button>
              <button
                type="button"
                className={`view-switcher__btn ${
                  activeView === 'admin' ? 'view-switcher__btn--active' : ''
                }`}
                onClick={() => switchView('admin')}
              >
                Admin View
                {pendingCount > 0 && <span className="view-switcher__dot">{pendingCount}</span>}
              </button>
            </div>
          </div>
        </header>

        <main className="main-content">
          {activeView === 'user' ? (
            <>
              <PurchaseForm onPurchaseSubmitted={handlePurchaseSubmitted} />
              <UserPurchaseRecords purchases={purchases} />
            </>
          ) : (
            <AdminDashboard
              purchases={purchases}
              onUpdatePurchase={handleUpdatePurchase}
              onDeletePurchase={handleDeletePurchase}
            />
          )}
        </main>
      </div>

      {/* Demo Reset Confirmation Modal */}
      {showResetModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isResetting) setShowResetModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="modal modal--sm">
            <div className="modal__header">
              <div className="modal__title-group">
                <div className="modal__icon-badge modal__icon-badge--danger">
                  <AlertTriangle size={18} />
                </div>
                <h2 id="reset-modal-title" className="modal__title">
                  Reset Demo Data?
                </h2>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setShowResetModal(false)}
                disabled={isResetting}
                aria-label="Close confirmation"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal__body">
              <p className="confirm-text">
                This will permanently clear all submitted purchase records from{' '}
                <strong>LocalStorage</strong> and all uploaded invoice files from{' '}
                <strong>IndexedDB</strong>. This action cannot be undone.
              </p>
            </div>
            <div className="modal__footer">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setShowResetModal(false)}
                disabled={isResetting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={handleConfirmReset}
                disabled={isResetting}
              >
                {isResetting ? 'Clearing...' : 'Yes, Reset Everything'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
