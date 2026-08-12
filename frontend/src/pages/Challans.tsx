import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';
import { SalesChallan, ChallanStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';

const STATUSES: ChallanStatus[] = ['DRAFT', 'CONFIRMED', 'CANCELLED'];

const getStatusBadge = (status: ChallanStatus) => {
  const map = { DRAFT: 'badge badge-info', CONFIRMED: 'badge badge-success', CANCELLED: 'badge badge-danger' };
  return map[status];
};

export const Challans: React.FC = () => {
  const { hasRole } = useAuth();
  const location = useLocation();

  const [challans, setChallans] = useState<SalesChallan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get('status') || '';
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const fetchChallans = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params: any = { page, limit, search };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/challans', { params });
      setChallans(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      setError('Failed to load challans.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchChallans, 300);
    return () => clearTimeout(t);
  }, [fetchChallans]);

  const formatDate = (dt: string) =>
    new Date(dt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Sales Challans Registry</h1>
          <p>{total} challans in the system</p>
        </div>
        {hasRole(['ADMIN', 'SALES']) && (
          <Link to="/challans/new" className="btn btn-primary">+ Create Challan</Link>
        )}
      </div>

      <div className="filters-panel">
        <div className="filter-item">
          <input type="text" className="form-control" placeholder="🔍 Search by challan number or customer..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="filter-item" style={{ minWidth: '180px', flex: 'unset' }}>
          <select className="form-control" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
          <button className="btn btn-primary" onClick={fetchChallans}>Retry</button>
        </div>
      ) : challans.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>📄</p>
          <h3>No challans found</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            {search || statusFilter ? 'Try adjusting your search filters.' : 'Create your first sales challan to begin.'}
          </p>
          {hasRole(['ADMIN', 'SALES']) && !search && !statusFilter && (
            <Link to="/challans/new" className="btn btn-primary">+ Create Challan</Link>
          )}
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Challan No.</th>
                  <th>Customer</th>
                  <th>Total Qty</th>
                  <th>Status</th>
                  <th>Created By</th>
                  <th>Created Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {challans.map(c => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/challans/${c.id}`} style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none', fontFamily: 'monospace' }}>
                        {c.challanNumber}
                      </Link>
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: 500 }}>{c.customer.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.customer.businessName}</div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{c.totalQuantity} units</td>
                    <td><span className={getStatusBadge(c.status)}>{c.status}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{c.createdBy.name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{formatDate(c.createdAt)}</td>
                    <td>
                      <Link to={`/challans/${c.id}`} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-container">
            <span className="pagination-summary">Showing {((page-1)*limit)+1}–{Math.min(page*limit,total)} of {total} challans</span>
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
export default Challans;
