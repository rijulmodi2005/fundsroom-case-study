import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Customer, Product } from '../types';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/Spinner';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ChallanItem { productId: string; product: Product; quantity: number; }

export const CreateChallan: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [items, setItems] = useState<ChallanItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Product search for adding
  const [productSearch, setProductSearch] = useState('');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/customers', { params: { limit: 100 } }),
      api.get('/products', { params: { limit: 100 } })
    ]).then(([custRes, prodRes]) => {
      setCustomers(custRes.data.data);
      setProducts(prodRes.data.data);
    }).catch(() => {
      showToast('Failed to load required data', 'error');
    }).finally(() => setLoadingData(false));
  }, []);

  useEffect(() => {
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      setFilteredProducts(products.filter(p =>
        (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
        !items.find(i => i.productId === p.id)
      ));
    } else {
      setFilteredProducts([]);
    }
  }, [productSearch, products, items]);

  const addProduct = (product: Product) => {
    setItems(prev => [...prev, { productId: product.id, product, quantity: 1 }]);
    setProductSearch('');
    setShowProductDropdown(false);
  };

  const removeItem = (productId: string) => {
    setItems(prev => prev.filter(i => i.productId !== productId));
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty < 1) return;
    setItems(prev => prev.map(i => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const totalQty = items.reduce((acc, i) => acc + i.quantity, 0);
  const totalAmount = items.reduce((acc, i) => acc + (Number(i.product.unitPrice) * i.quantity), 0);

  const validate = () => {
    if (!selectedCustomerId) { showToast('Please select a customer', 'error'); return false; }
    if (items.length === 0) { showToast('Please add at least one product', 'error'); return false; }
    return true;
  };

  const handleAction = (status: 'DRAFT' | 'CONFIRMED') => {
    if (!validate()) return;
    if (status === 'CONFIRMED') {
      setConfirmOpen(true);
    } else {
      submitChallan('DRAFT');
    }
  };

  const submitChallan = async (status: 'DRAFT' | 'CONFIRMED') => {
    setSubmitting(true);
    try {
      const res = await api.post('/challans', {
        customerId: selectedCustomerId,
        status,
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity }))
      });
      const msg = status === 'DRAFT'
        ? `Draft challan ${res.data.data.challanNumber} saved. Stock NOT deducted.`
        : `Challan ${res.data.data.challanNumber} confirmed! Stock updated.`;
      showToast(msg, 'success');
      navigate(`/challans/${res.data.data.id}`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create challan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Create Sales Challan</h1>
          <p>Select customer and add products to create a sales challan</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/challans')}>← Cancel</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left: Customer + Products */}
        <div>
          {/* Customer Selection */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Step 1: Select Customer</h3>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <select className="form-control" value={selectedCustomerId} onChange={e => setSelectedCustomerId(e.target.value)}>
                <option value="">— Select Customer —</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.businessName})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Product Addition */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Step 2: Add Products</h3>
            <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
              <input
                type="text"
                className="form-control"
                placeholder="🔍 Search by product name or SKU to add..."
                value={productSearch}
                onChange={e => { setProductSearch(e.target.value); setShowProductDropdown(true); }}
                onFocus={() => setShowProductDropdown(true)}
              />
              {showProductDropdown && filteredProducts.length > 0 && (
                <div className="product-dropdown">
                  {filteredProducts.slice(0, 8).map(p => (
                    <div key={p.id} className="product-dropdown-item" onClick={() => addProduct(p)}>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SKU: {p.sku}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.875rem', color: 'var(--success)', fontWeight: 600 }}>₹{Number(p.unitPrice).toFixed(2)}</div>
                        <div style={{ fontSize: '0.75rem', color: p.currentStock === 0 ? 'var(--error)' : p.currentStock <= p.minStockAlertQty ? 'var(--warning)' : 'var(--text-muted)' }}>
                          Stock: {p.currentStock}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                <p style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📦</p>
                <p>No products added yet. Search above to add products.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Available</th>
                      <th>Unit Price</th>
                      <th>Quantity</th>
                      <th>Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(item => (
                      <tr key={item.productId}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{item.product.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.product.sku}</div>
                        </td>
                        <td>
                          <span style={{ color: item.product.currentStock === 0 ? 'var(--error)' : item.product.currentStock <= item.product.minStockAlertQty ? 'var(--warning)' : 'var(--success)', fontWeight: 600 }}>
                            {item.product.currentStock}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>₹{Number(item.product.unitPrice).toFixed(2)}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '1rem', lineHeight: 1 }} onClick={() => updateQty(item.productId, item.quantity - 1)}>−</button>
                            <input
                              type="number" min="1" max={item.product.currentStock}
                              style={{ width: '60px', textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '4px', color: 'var(--text-primary)', padding: '0.35rem', fontFamily: 'var(--font-sans)' }}
                              value={item.quantity}
                              onChange={e => updateQty(item.productId, parseInt(e.target.value) || 1)}
                            />
                            <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '1rem', lineHeight: 1 }} onClick={() => updateQty(item.productId, item.quantity + 1)}>+</button>
                          </div>
                          {item.quantity > item.product.currentStock && (
                            <div style={{ fontSize: '0.7rem', color: 'var(--error)', marginTop: '0.25rem' }}>Exceeds available stock!</div>
                          )}
                        </td>
                        <td style={{ fontWeight: 600 }}>₹{(Number(item.product.unitPrice) * item.quantity).toFixed(2)}</td>
                        <td>
                          <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => removeItem(item.productId)}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Summary */}
        <div className="card" style={{ position: 'sticky', top: '90px' }}>
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem' }}>Order Summary</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Total Products</span>
              <span style={{ fontWeight: 600 }}>{items.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Total Quantity</span>
              <span style={{ fontWeight: 600 }}>{totalQty} units</span>
            </div>
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600 }}>Total Amount</span>
              <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--success)' }}>₹{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <div style={{ background: 'var(--info-bg)', border: '1px solid var(--info-border)', borderRadius: 'var(--radius-sm)', padding: '0.875rem', marginBottom: '1.25rem', fontSize: '0.8rem', color: 'var(--info)' }}>
            <strong>ℹ Draft:</strong> Saves challan without deducting stock. Useful for planning.
          </div>
          <div style={{ background: 'var(--success-bg)', border: '1px solid var(--success-border)', borderRadius: 'var(--radius-sm)', padding: '0.875rem', marginBottom: '1.5rem', fontSize: '0.8rem', color: 'var(--success)' }}>
            <strong>✅ Confirm:</strong> Deducts stock immediately. Cannot be simply undone.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => handleAction('DRAFT')} disabled={submitting}>
              {submitting ? <Spinner size="sm" /> : '💾 Save as Draft'}
            </button>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => handleAction('CONFIRMED')} disabled={submitting}>
              {submitting ? <Spinner size="sm" /> : '✅ Confirm & Deduct Stock'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => submitChallan('CONFIRMED')}
        title="Confirm Sales Challan"
        message={`This will immediately deduct stock for ${items.length} product(s) with a total of ${totalQty} units. This action will update inventory records. Proceed?`}
        confirmText="Confirm & Deduct Stock"
      />

      <style>{`
        .product-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--bg-surface);
          border: 1px solid var(--primary);
          border-radius: var(--radius-sm);
          z-index: 100;
          max-height: 300px;
          overflow-y: auto;
          box-shadow: var(--shadow-lg);
          margin-top: 4px;
        }
        .product-dropdown-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 1rem;
          cursor: pointer;
          border-bottom: 1px solid var(--border-color);
          transition: background var(--transition-fast);
        }
        .product-dropdown-item:last-child { border-bottom: none; }
        .product-dropdown-item:hover { background: rgba(99, 102, 241, 0.08); }

        @media (max-width: 900px) {
          div[style*="grid-template-columns: 1fr 380px"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
export default CreateChallan;
