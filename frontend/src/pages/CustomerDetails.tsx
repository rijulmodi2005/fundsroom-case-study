import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { CustomerWithFollowUps, CustomerFollowUp } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';

const getStatusBadge = (status: string) => {
  const map: Record<string, string> = { ACTIVE: 'badge badge-success', LEAD: 'badge badge-warning', INACTIVE: 'badge badge-danger' };
  return map[status] || 'badge badge-info';
};

export const CustomerDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { hasRole } = useAuth();

  const [customer, setCustomer] = useState<CustomerWithFollowUps | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [followUpNote, setFollowUpNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [noteError, setNoteError] = useState('');

  useEffect(() => {
    fetchCustomer();
  }, [id]);

  const fetchCustomer = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/customers/${id}`);
      setCustomer(res.data.data);
    } catch (err: any) {
      setError(err.response?.status === 404 ? 'Customer not found.' : 'Failed to load customer details.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpNote.trim() || followUpNote.trim().length < 5) {
      setNoteError('Note must be at least 5 characters.');
      return;
    }
    try {
      setAddingNote(true);
      await api.post(`/customers/${id}/follow-ups`, { note: followUpNote.trim() });
      showToast('Follow-up note added successfully', 'success');
      setFollowUpNote('');
      setNoteError('');
      fetchCustomer();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to add follow-up', 'error');
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>;
  if (error) return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      <p style={{ color: 'var(--error)', marginBottom: '1rem' }}>⚠️ {error}</p>
      <button className="btn btn-secondary" onClick={() => navigate('/customers')}>← Back to Customers</button>
    </div>
  );
  if (!customer) return null;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.25rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/customers')} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>← Back</button>
            <h1 style={{ marginBottom: 0 }}>{customer.name}</h1>
            <span className={getStatusBadge(customer.status)}>{customer.status}</span>
          </div>
          <p>{customer.businessName} · {customer.customerType}</p>
        </div>
        {hasRole(['ADMIN', 'SALES']) && (
          <div className="page-header-actions">
            <Link to={`/customers/${id}/edit`} className="btn btn-secondary">Edit Customer</Link>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Contact Details */}
        <div className="card">
          <h3 style={{ marginBottom: '1.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Mobile</span><span className="detail-value">{customer.mobile}</span></div>
            <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{customer.email}</span></div>
            <div className="detail-item"><span className="detail-label">Business</span><span className="detail-value">{customer.businessName}</span></div>
            <div className="detail-item"><span className="detail-label">Type</span><span className="detail-value">{customer.customerType}</span></div>
            {customer.gstNumber && <div className="detail-item"><span className="detail-label">GST No.</span><span className="detail-value" style={{ fontFamily: 'monospace' }}>{customer.gstNumber}</span></div>}
          </div>
        </div>

        {/* CRM Status */}
        <div className="card">
          <h3 style={{ marginBottom: '1.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>CRM Status</h3>
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Status</span><span className={getStatusBadge(customer.status)}>{customer.status}</span></div>
            <div className="detail-item">
              <span className="detail-label">Next Follow-up</span>
              <span className="detail-value" style={{ color: customer.followUpDate ? 'var(--warning)' : 'var(--text-muted)' }}>
                {customer.followUpDate ? new Date(customer.followUpDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'Not scheduled'}
              </span>
            </div>
            <div className="detail-item"><span className="detail-label">Added On</span><span className="detail-value">{new Date(customer.createdAt).toLocaleDateString('en-IN')}</span></div>
          </div>
          {customer.notes && (
            <div style={{ marginTop: '1rem', padding: '0.875rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Notes</p>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{customer.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Follow-up History */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <h3>Follow-up History</h3>
        </div>

        {hasRole(['ADMIN', 'SALES']) && (
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
            <form onSubmit={handleAddFollowUp}>
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label className="form-label">Add Follow-up Note</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Enter follow-up note (e.g. 'Called client. Confirmed order for 50 units by Friday.')"
                  value={followUpNote}
                  onChange={e => { setFollowUpNote(e.target.value); setNoteError(''); }}
                  style={{ resize: 'vertical', minHeight: '80px' }}
                />
                {noteError && <span className="form-error">{noteError}</span>}
              </div>
              <button type="submit" className="btn btn-primary" disabled={addingNote}>
                {addingNote ? <Spinner size="sm" /> : '+ Add Note'}
              </button>
            </form>
          </div>
        )}

        {customer.followUps.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📝</p>
            <p>No follow-up notes yet.</p>
          </div>
        ) : (
          <div>
            {customer.followUps.map((fu: CustomerFollowUp) => (
              <div key={fu.id} className="followup-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>{fu.createdBy.name}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(fu.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: '1.6' }}>{fu.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .detail-grid { display: flex; flex-direction: column; gap: 0.875rem; }
        .detail-item { display: flex; flex-direction: column; gap: 0.2rem; }
        .detail-label { font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
        .detail-value { font-size: 0.9rem; color: var(--text-primary); font-weight: 500; }
        .followup-row {
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid var(--border-color);
        }
        .followup-row:last-child { border-bottom: none; }

        @media (max-width: 768px) {
          div[style*="grid-template-columns: 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
export default CustomerDetails;
