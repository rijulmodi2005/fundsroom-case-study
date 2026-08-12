import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { SalesChallan } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';
import { ConfirmDialog } from '../components/ConfirmDialog';

const getStatusBadge = (status: string) => {
  const map: Record<string, string> = { DRAFT: 'badge badge-info', CONFIRMED: 'badge badge-success', CANCELLED: 'badge badge-danger' };
  return map[status] || 'badge badge-info';
};

export const ChallanDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { hasRole } = useAuth();

  const [challan, setChallan] = useState<SalesChallan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => { fetchChallan(); }, [id]);

  const fetchChallan = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/challans/${id}`);
      setChallan(res.data.data);
    } catch (err: any) {
      setError(err.response?.status === 404 ? 'Challan not found.' : 'Failed to load challan details.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setActionLoading(true);
    try {
      await api.post(`/challans/${id}/confirm`);
      showToast('Challan confirmed! Stock has been updated.', 'success');
      fetchChallan();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to confirm challan', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    try {
      await api.post(`/challans/${id}/cancel`);
      showToast('Challan cancelled. Stock has been restored if applicable.', 'success');
      fetchChallan();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to cancel challan', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => { window.print(); };

  const formatDate = (dt: string) =>
    new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>;
  if (error) return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      <p style={{ color: 'var(--error)', marginBottom: '1rem' }}>⚠️ {error}</p>
      <button className="btn btn-secondary" onClick={() => navigate('/challans')}>← Back to Challans</button>
    </div>
  );
  if (!challan) return null;

  const totalAmount = challan.items?.reduce((acc, item) => acc + (Number(item.unitPriceSnapshot) * item.quantity), 0) || 0;

  return (
    <div>
      <div className="page-header" id="print-header">
        <div className="page-header-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary no-print" onClick={() => navigate('/challans')} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>← Back</button>
            <h1 style={{ marginBottom: 0, fontFamily: 'monospace' }}>{challan.challanNumber}</h1>
            <span className={getStatusBadge(challan.status)}>{challan.status}</span>
          </div>
          <p>Sales Challan Document</p>
        </div>
        <div className="page-header-actions no-print">
          <button className="btn btn-secondary" onClick={handlePrint}>🖨️ Print</button>
          {hasRole(['ADMIN', 'SALES']) && challan.status === 'DRAFT' && (
            <button className="btn btn-primary" onClick={() => setConfirmDialogOpen(true)} disabled={actionLoading}>
              {actionLoading ? <Spinner size="sm" /> : '✅ Confirm Challan'}
            </button>
          )}
          {hasRole(['ADMIN', 'SALES']) && challan.status !== 'CANCELLED' && (
            <button className="btn btn-danger" onClick={() => setCancelDialogOpen(true)} disabled={actionLoading} style={{ fontSize: '0.875rem' }}>
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Draft Warning Banner */}
      {challan.status === 'DRAFT' && (
        <div style={{ background: 'var(--warning-bg)', border: '1px solid var(--warning-border)', borderRadius: 'var(--radius-sm)', padding: '0.875rem 1.25rem', marginBottom: '1.5rem', color: 'var(--warning)', fontSize: '0.875rem' }}>
          ⚠️ <strong>Draft Challan</strong> — Stock has NOT been deducted yet. Confirm this challan to reserve and reduce inventory.
        </div>
      )}

      {challan.status === 'CANCELLED' && (
        <div style={{ background: 'var(--error-bg)', border: '1px solid var(--error-border)', borderRadius: 'var(--radius-sm)', padding: '0.875rem 1.25rem', marginBottom: '1.5rem', color: 'var(--error)', fontSize: '0.875rem' }}>
          🚫 <strong>Cancelled Challan</strong> — This challan has been cancelled. If it was previously confirmed, stock has been restored.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Customer Details */}
        <div className="card">
          <h3 style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '1rem' }}>Customer</h3>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '0.25rem' }}>{challan.customer.name}</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{challan.customer.businessName}</div>
        </div>

        {/* Challan Meta */}
        <div className="card">
          <h3 style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '1rem' }}>Challan Details</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Created By</span>
              <span style={{ fontWeight: 500 }}>{challan.createdBy.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Created On</span>
              <span>{formatDate(challan.createdAt)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Last Updated</span>
              <span>{formatDate(challan.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <h3>Products in this Challan</h3>
        </div>
        <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>SKU</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Line Total</th>
              </tr>
            </thead>
            <tbody>
              {challan.items?.map((item, idx) => (
                <tr key={item.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                  <td style={{ fontWeight: 500 }}>{item.productNameSnapshot}</td>
                  <td><code style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>{item.skuSnapshot}</code></td>
                  <td style={{ color: 'var(--text-secondary)' }}>₹{Number(item.unitPriceSnapshot).toFixed(2)}</td>
                  <td style={{ fontWeight: 700, fontSize: '1rem' }}>{item.quantity}</td>
                  <td style={{ fontWeight: 600, color: 'var(--success)' }}>₹{(Number(item.unitPriceSnapshot) * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '3rem' }}>
          <div style={{ textAlign: 'right' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Total Quantity</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 700 }}>{challan.totalQuantity} units</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>Total Amount</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--success)' }}>₹{totalAmount.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        onConfirm={handleConfirm}
        title="Confirm Sales Challan"
        message={`This will deduct stock for all ${challan.items?.length} products listed. This action cannot be easily reversed. Confirm challan ${challan.challanNumber}?`}
        confirmText="Confirm & Deduct Stock"
      />

      <ConfirmDialog
        isOpen={cancelDialogOpen}
        onClose={() => setCancelDialogOpen(false)}
        onConfirm={handleCancel}
        title="Cancel Sales Challan"
        message={challan.status === 'CONFIRMED'
          ? 'This is a CONFIRMED challan. Cancelling it will RESTORE all deducted stock back to inventory. Continue?'
          : 'Cancel this draft challan? No stock changes will occur.'}
        confirmText="Cancel Challan"
        isDanger
      />

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .sidebar-container { display: none !important; }
          .main-content { margin-left: 0 !important; }
          .header-container { display: none !important; }
          body { background: white !important; color: black !important; }
          .card { border: 1px solid #ddd !important; box-shadow: none !important; }
          .custom-table th, .custom-table td { border: 1px solid #ddd !important; }
        }
        @media (max-width: 768px) {
          div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};
export default ChallanDetails;
