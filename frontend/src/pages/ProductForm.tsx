import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/Spinner';

export const ProductForm: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: '', sku: '', category: '', unitPrice: '', currentStock: '0', minStockAlertQty: '10', location: 'Main Warehouse'
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Product name is required';
    if (!form.sku.trim() || form.sku.length < 3) e.sku = 'SKU must be at least 3 characters';
    if (!form.category.trim()) e.category = 'Category is required';
    if (!form.unitPrice || parseFloat(form.unitPrice) <= 0) e.unitPrice = 'Valid unit price is required';
    if (parseInt(form.currentStock) < 0) e.currentStock = 'Stock cannot be negative';
    if (!form.location.trim()) e.location = 'Location is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.post('/products', {
        name: form.name, sku: form.sku, category: form.category,
        unitPrice: parseFloat(form.unitPrice),
        currentStock: parseInt(form.currentStock),
        minStockAlertQty: parseInt(form.minStockAlertQty),
        location: form.location
      });
      showToast('Product created successfully', 'success');
      navigate('/products');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create product', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const set = (field: string, value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Add New Product</h1>
          <p>Register a new product to the catalog with initial stock</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/products')}>← Cancel</button>
      </div>

      <div className="card" style={{ maxWidth: '700px' }}>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Product Name *</label>
              <input className={`form-control ${errors.name ? 'err' : ''}`} placeholder="e.g. Wireless Mouse Pro" value={form.name} onChange={e => set('name', e.target.value)} />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">SKU / Code *</label>
              <input className={`form-control ${errors.sku ? 'err' : ''}`} placeholder="e.g. WRL-MSE-001" value={form.sku} onChange={e => set('sku', e.target.value.toUpperCase())} />
              {errors.sku && <span className="form-error">{errors.sku}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <input className={`form-control ${errors.category ? 'err' : ''}`} placeholder="e.g. Computer Peripherals" value={form.category} onChange={e => set('category', e.target.value)} />
              {errors.category && <span className="form-error">{errors.category}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Unit Price (₹) *</label>
              <input type="number" step="0.01" min="0" className={`form-control ${errors.unitPrice ? 'err' : ''}`} placeholder="e.g. 1500.00" value={form.unitPrice} onChange={e => set('unitPrice', e.target.value)} />
              {errors.unitPrice && <span className="form-error">{errors.unitPrice}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Initial Stock Quantity</label>
              <input type="number" min="0" className={`form-control ${errors.currentStock ? 'err' : ''}`} value={form.currentStock} onChange={e => set('currentStock', e.target.value)} />
              {errors.currentStock && <span className="form-error">{errors.currentStock}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Min Stock Alert Level</label>
              <input type="number" min="0" className="form-control" value={form.minStockAlertQty} onChange={e => set('minStockAlertQty', e.target.value)} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'block' }}>Alert when stock falls below this number</span>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Warehouse Location *</label>
              <input className={`form-control ${errors.location ? 'err' : ''}`} placeholder="e.g. Warehouse A - Shelf 3" value={form.location} onChange={e => set('location', e.target.value)} />
              {errors.location && <span className="form-error">{errors.location}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/products')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Spinner size="sm" /> : 'Create Product'}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .err { border-color: var(--error) !important; }
        @media (max-width: 600px) {
          div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};
export default ProductForm;
