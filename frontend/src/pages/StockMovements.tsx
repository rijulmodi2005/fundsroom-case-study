import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { StockMovement } from '../types';
import { Spinner } from '../components/Spinner';

export const StockMovements: React.FC = () => {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  const fetchMovements = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params: any = { page, limit };
      if (typeFilter) params.type = typeFilter;
      const res = await api.get('/inventory/movements', { params });
      setMovements(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      setError('Failed to load stock movements.');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter]);

  useEffect(() => { fetchMovements(); }, [fetchMovements]);

  const formatDateTime = (dt: string) =>
    new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Stock Movements Log</h1>
          <p>Immutable audit trail of all inventory changes</p>
        </div>
      </div>

      <div className="filters-panel">
        <div className="filter-item" style={{ maxWidth: '200px' }}>
          <select className="form-control" value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }}>
            <option value="">All Types</option>
            <option value="IN">↑ Stock IN</option>
            <option value="OUT">↓ Stock OUT</option>
          </select>
        </div>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', alignSelf: 'center', marginLeft: '0.5rem' }}>
          {total} movement records
        </span>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
          <button className="btn btn-primary" onClick={fetchMovements}>Retry</button>
        </div>
      ) : movements.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔄</p>
          <h3>No stock movements recorded</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Movements are created automatically when stock is adjusted or challans are confirmed.</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Quantity</th>
                  <th>Reason</th>
                  <th>Performed By</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {movements.map(m => (
                  <tr key={m.id}>
                    <td>
                      <span className={m.type === 'IN' ? 'badge badge-success' : 'badge badge-danger'}>
                        {m.type === 'IN' ? '↑ IN' : '↓ OUT'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{m.product.name}</td>
                    <td><code style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>{m.product.sku}</code></td>
                    <td>
                      <span style={{ fontWeight: 700, fontSize: '1.1rem', color: m.type === 'IN' ? 'var(--success)' : 'var(--error)' }}>
                        {m.type === 'IN' ? '+' : '-'}{m.quantityChanged}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: '250px' }}>{m.reason}</td>
                    <td>
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{m.createdBy.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{m.createdBy.role}</div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{formatDateTime(m.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-container">
            <span className="pagination-summary">Showing {((page-1)*limit)+1}–{Math.min(page*limit,total)} of {total} records</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" onClick={() => setPage(p => p-1)} disabled={page <= 1}>← Prev</button>
              <span style={{ padding: '0.5rem 1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Page {page} / {totalPages}</span>
              <button className="btn btn-secondary" onClick={() => setPage(p => p+1)} disabled={page >= totalPages}>Next →</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
export default StockMovements;
