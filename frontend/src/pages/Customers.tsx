import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Customer, CustomerType, CustomerStatus } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CUSTOMER_TYPES: CustomerType[] = ['RETAIL', 'WHOLESALE', 'DISTRIBUTOR'];
const CUSTOMER_STATUSES: CustomerStatus[] = ['LEAD', 'ACTIVE', 'INACTIVE'];

const getStatusBadge = (status: CustomerStatus) => {
  const map = {
    ACTIVE: 'badge badge-success',
    LEAD: 'badge badge-warning',
    INACTIVE: 'badge badge-danger',
  };
  return map[status] || 'badge badge-info';
};

const getTypeBadge = () => 'badge badge-info';

export const Customers: React.FC = () => {
  const { showToast } = useToast();
  const { hasRole } = useAuth();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const limit = 10;

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params: any = { page, limit, search };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      const res = await api.get('/customers', { params });
      setCustomers(res.data.data);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      setError('Failed to load customers. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter]);

  useEffect(() => {
    const t = setTimeout(fetchCustomers, 300);
    return () => clearTimeout(t);
  }, [fetchCustomers]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/customers/${deleteId}`);
      showToast('Customer deleted successfully', 'success');
      fetchCustomers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete customer', 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Customer Management</h1>
          <p>{total} customers in the system</p>
        </div>
        {hasRole(['ADMIN', 'SALES']) && (
          <div className="page-header-actions">
            <Link to="/customers/new" className="btn btn-primary">+ Add Customer</Link>
          </div>
        )}
      </div>

      <div className="filters-panel">
        <div className="filter-item">
          <input
            type="text"
            className="form-control"
            placeholder="🔍 Search by name, business, email, mobile..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-item" style={{ minWidth: '160px', flex: 'unset' }}>
          <select className="form-control" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            {CUSTOMER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-item" style={{ minWidth: '160px', flex: 'unset' }}>
          <select className="form-control" value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }}>
            <option value="">All Types</option>
            {CUSTOMER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', display: 'flex', justifyContent: 'center' }}><Spinner size="lg" /></div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
          <button className="btn btn-primary" onClick={fetchCustomers}>Retry</button>
        </div>
      ) : customers.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</p>
          <h3 style={{ marginBottom: '0.5rem' }}>No customers found</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            {search || statusFilter || typeFilter ? 'Try adjusting your search filters.' : 'Add your first customer to get started.'}
          </p>
          {hasRole(['ADMIN', 'SALES']) && !search && (
            <Link to="/customers/new" className="btn btn-primary">+ Add Customer</Link>
          )}
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Business</th>
                  <th>Mobile</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Follow-up Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id}>
                    <td>
                      <div>
                        <div style={{ fontWeight: 500 }}>{c.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.email}</div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{c.businessName}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{c.mobile}</td>
                    <td><span className={getTypeBadge()}>{c.customerType}</span></td>
                    <td><span className={getStatusBadge(c.status)}>{c.status}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {c.followUpDate ? new Date(c.followUpDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link to={`/customers/${c.id}`} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>View</Link>
                        {hasRole(['ADMIN', 'SALES']) && (
                          <Link to={`/customers/${c.id}/edit`} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>Edit</Link>
                        )}
                        {hasRole(['ADMIN']) && (
                          <button className="btn btn-danger" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={() => setDeleteId(c.id)}>Del</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-container">
            <span className="pagination-summary">Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total} customers</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" onClick={() => setPage(p => p - 1)} disabled={page <= 1}>← Prev</button>
              <span style={{ padding: '0.5rem 1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                Page {page} / {totalPages}
              </span>
              <button className="btn btn-secondary" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>Next →</button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message="Are you sure you want to delete this customer? This will also remove all follow-up history and cannot be undone."
        confirmText="Delete Customer"
        isDanger
      />
    </div>
  );
};
export default Customers;
