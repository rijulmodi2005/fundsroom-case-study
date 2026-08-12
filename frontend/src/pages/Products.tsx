import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Product } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const Products: React.FC = () => {
  const { showToast } = useToast();
  const { hasRole } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const limit = 10;

  // Edit form state
  const [editForm, setEditForm] = useState({ name: '', sku: '', category: '', unitPrice: '', minStockAlertQty: '', location: '' });
  const [editSubmitting, setEditSubmitting] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/products', { params: { page, limit, search } });
      setProducts(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      setError('Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 300);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const openEdit = (p: Product) => {
    setEditProduct(p);
    setEditForm({ name: p.name, sku: p.sku, category: p.category, unitPrice: String(p.unitPrice), minStockAlertQty: String(p.minStockAlertQty), location: p.location });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduct) return;
    setEditSubmitting(true);
    try {
      await api.put(`/products/${editProduct.id}`, {
        name: editForm.name, sku: editForm.sku, category: editForm.category,
        unitPrice: parseFloat(editForm.unitPrice), minStockAlertQty: parseInt(editForm.minStockAlertQty), location: editForm.location
      });
      showToast('Product updated successfully', 'success');
      setEditProduct(null);
      fetchProducts();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update product', 'error');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/products/${deleteId}`);
      showToast('Product deleted', 'success');
      fetchProducts();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete product', 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const getStockStatus = (p: Product) => {
    if (p.currentStock === 0) return { label: '🚫 OUT OF STOCK', cls: 'badge badge-danger' };
    if (p.currentStock <= p.minStockAlertQty) return { label: '⚠ LOW STOCK', cls: 'badge badge-warning' };
    return { label: '✓ IN STOCK', cls: 'badge badge-success' };
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Products Catalog</h1>
          <p>{total} products registered</p>
        </div>
        {hasRole(['ADMIN', 'WAREHOUSE']) && (
          <Link to="/products/new" className="btn btn-primary">+ Add Product</Link>
        )}
      </div>

      <div className="filters-panel">
        <div className="filter-item">
          <input type="text" className="form-control" placeholder="🔍 Search by name or SKU..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
          <button className="btn btn-primary" onClick={fetchProducts}>Retry</button>
        </div>
      ) : products.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</p>
          <h3 style={{ marginBottom: '0.5rem' }}>No products found</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{search ? 'Try adjusting your search.' : 'Add your first product to get started.'}</p>
          {hasRole(['ADMIN', 'WAREHOUSE']) && !search && <Link to="/products/new" className="btn btn-primary">+ Add Product</Link>}
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>Stock</th>
                  <th>Min Alert</th>
                  <th>Status</th>
                  <th>Location</th>
                  {hasRole(['ADMIN', 'WAREHOUSE']) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {products.map(p => {
                  const stockStatus = getStockStatus(p);
                  return (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 500 }}>{p.name}</td>
                      <td><code style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>{p.sku}</code></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{p.category}</td>
                      <td style={{ fontWeight: 600, color: 'var(--success)' }}>₹{Number(p.unitPrice).toFixed(2)}</td>
                      <td style={{ fontWeight: 700, fontSize: '1rem' }}>{p.currentStock}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{p.minStockAlertQty}</td>
                      <td><span className={stockStatus.cls}>{stockStatus.label}</span></td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{p.location}</td>
                      {hasRole(['ADMIN', 'WAREHOUSE']) && (
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }} onClick={() => openEdit(p)}>Edit</button>
                            {hasRole(['ADMIN']) && (
                              <button className="btn btn-danger" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }} onClick={() => setDeleteId(p.id)}>Del</button>
                            )}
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
            <span className="pagination-summary">Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total} products</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" onClick={() => setPage(p => p - 1)} disabled={page <= 1}>← Prev</button>
              <span style={{ padding: '0.5rem 1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Page {page} / {totalPages}</span>
              <button className="btn btn-secondary" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>Next →</button>
            </div>
          </div>
        </>
      )}

      {/* Edit Modal */}
      <Modal isOpen={!!editProduct} onClose={() => setEditProduct(null)} title="Edit Product">
        <form onSubmit={handleEdit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input className="form-control" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">SKU *</label>
              <input className="form-control" value={editForm.sku} onChange={e => setEditForm(f => ({ ...f, sku: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <input className="form-control" value={editForm.category} onChange={e => setEditForm(f => ({ ...f, category: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Unit Price (₹) *</label>
              <input type="number" step="0.01" className="form-control" value={editForm.unitPrice} onChange={e => setEditForm(f => ({ ...f, unitPrice: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Min Stock Alert</label>
              <input type="number" className="form-control" value={editForm.minStockAlertQty} onChange={e => setEditForm(f => ({ ...f, minStockAlertQty: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-control" value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditProduct(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={editSubmitting}>{editSubmitting ? <Spinner size="sm" /> : 'Save Changes'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Product" message="Delete this product? This action cannot be undone and may affect existing challans." confirmText="Delete" isDanger />
    </div>
  );
};
export default Products;
