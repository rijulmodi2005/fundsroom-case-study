import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';
import { Modal } from '../components/Modal';

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlertQty: number;
  location: string;
  stockStatus: string;
}

export const Inventory: React.FC = () => {
  const { showToast } = useToast();
  const { hasRole } = useAuth();

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Stock adjustment modal
  const [stockModal, setStockModal] = useState<{ open: boolean; type: 'IN' | 'OUT'; product: InventoryItem | null }>({ open: false, type: 'IN', product: null });
  const [stockQty, setStockQty] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [stockSubmitting, setStockSubmitting] = useState(false);

  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params: any = { page, limit, search };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/inventory', { params });
      setItems(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      setError('Failed to load inventory data.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchInventory, 300);
    return () => clearTimeout(t);
  }, [fetchInventory]);

  const openStockModal = (product: InventoryItem, type: 'IN' | 'OUT') => {
    setStockModal({ open: true, type, product });
    setStockQty('');
    setStockReason('');
  };

  const handleStockAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockModal.product || !stockQty || parseInt(stockQty) <= 0) {
      showToast('Enter a valid quantity', 'error');
      return;
    }
    if (!stockReason.trim()) {
      showToast('Please enter a reason for this adjustment', 'error');
      return;
    }
    setStockSubmitting(true);
    try {
      const endpoint = stockModal.type === 'IN' ? '/inventory/stock-in' : '/inventory/stock-out';
      await api.post(endpoint, {
        productId: stockModal.product.id,
        quantity: parseInt(stockQty),
        reason: stockReason.trim()
      });
      showToast(`Stock ${stockModal.type === 'IN' ? 'added' : 'removed'} successfully`, 'success');
      setStockModal({ open: false, type: 'IN', product: null });
      fetchInventory();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Stock adjustment failed', 'error');
    } finally {
      setStockSubmitting(false);
    }
  };

  const getStatusStyle = (status: string) => {
    if (status === 'OUT OF STOCK') return { cls: 'badge badge-danger', icon: '🚫' };
    if (status === 'LOW STOCK') return { cls: 'badge badge-warning', icon: '⚠️' };
    return { cls: 'badge badge-success', icon: '✅' };
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Stock Operations & Inventory</h1>
          <p>Real-time stock levels across all products</p>
        </div>
      </div>

      <div className="filters-panel">
        <div className="filter-item">
          <input type="text" className="form-control" placeholder="🔍 Search by product name or SKU..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="filter-item" style={{ minWidth: '180px', flex: 'unset' }}>
          <select className="form-control" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Stock Statuses</option>
            <option value="IN STOCK">✅ In Stock</option>
            <option value="LOW STOCK">⚠️ Low Stock</option>
            <option value="OUT OF STOCK">🚫 Out of Stock</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
          <button className="btn btn-primary" onClick={fetchInventory}>Retry</button>
        </div>
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</p>
          <h3>No inventory records found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Try adjusting the search or add products first.</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Current Stock</th>
                  <th>Min Alert</th>
                  <th>Stock Status</th>
                  <th>Location</th>
                  {hasRole(['ADMIN', 'WAREHOUSE']) && <th>Adjust Stock</th>}
                </tr>
              </thead>
              <tbody>
                {items.map(item => {
                  const statusStyle = getStatusStyle(item.stockStatus);
                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 500 }}>{item.name}</td>
                      <td><code style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>{item.sku}</code></td>
                      <td>
                        <span style={{ fontSize: '1.25rem', fontWeight: 700, color: item.currentStock === 0 ? 'var(--error)' : item.currentStock <= item.minStockAlertQty ? 'var(--warning)' : 'var(--success)' }}>
                          {item.currentStock}
                        </span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginLeft: '0.3rem' }}>units</span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{item.minStockAlertQty}</td>
                      <td>
                        <span className={statusStyle.cls}>{statusStyle.icon} {item.stockStatus}</span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{item.location}</td>
                      {hasRole(['ADMIN', 'WAREHOUSE']) && (
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem', borderColor: 'var(--success)', color: 'var(--success)' }} onClick={() => openStockModal(item, 'IN')}>
                              + Stock IN
                            </button>
                            <button className="btn btn-secondary" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem', borderColor: 'var(--error)', color: 'var(--error)' }} onClick={() => openStockModal(item, 'OUT')} disabled={item.currentStock === 0}>
                              - Stock OUT
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination-container">
            <span className="pagination-summary">Showing {((page-1)*limit)+1}–{Math.min(page*limit,total)} of {total} products</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" onClick={() => setPage(p => p-1)} disabled={page <= 1}>← Prev</button>
              <span style={{ padding: '0.5rem 1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Page {page} / {totalPages}</span>
              <button className="btn btn-secondary" onClick={() => setPage(p => p+1)} disabled={page >= totalPages}>Next →</button>
            </div>
          </div>
        </>
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={stockModal.open}
        onClose={() => setStockModal({ open: false, type: 'IN', product: null })}
        title={`Stock ${stockModal.type === 'IN' ? '↑ IN' : '↓ OUT'}: ${stockModal.product?.name}`}
      >
        <form onSubmit={handleStockAdjust}>
          {stockModal.product && (
            <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', marginBottom: '1.25rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Current Stock: <strong style={{ color: 'var(--text-primary)' }}>{stockModal.product.currentStock} units</strong>
              {stockModal.type === 'OUT' && <span style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>Max: {stockModal.product.currentStock}</span>}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Quantity *</label>
            <input
              type="number" min="1" max={stockModal.type === 'OUT' ? stockModal.product?.currentStock : undefined}
              className="form-control" placeholder="Enter quantity" value={stockQty}
              onChange={e => setStockQty(e.target.value)} autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Reason *</label>
            <input className="form-control" placeholder={stockModal.type === 'IN' ? 'e.g. Shipment received from supplier' : 'e.g. Damaged goods clearance'} value={stockReason} onChange={e => setStockReason(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStockModal({ open: false, type: 'IN', product: null })}>Cancel</button>
            <button type="submit" className={`btn ${stockModal.type === 'IN' ? 'btn-primary' : 'btn-danger'}`} disabled={stockSubmitting}>
              {stockSubmitting ? <Spinner size="sm" /> : `Confirm Stock ${stockModal.type}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default Inventory;
