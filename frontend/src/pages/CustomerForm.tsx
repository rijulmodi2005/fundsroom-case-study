import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Customer, CustomerType, CustomerStatus } from '../types';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/Spinner';

const CUSTOMER_TYPES: CustomerType[] = ['RETAIL', 'WHOLESALE', 'DISTRIBUTOR'];
const CUSTOMER_STATUSES: CustomerStatus[] = ['LEAD', 'ACTIVE', 'INACTIVE'];

export const CustomerForm: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    businessName: '',
    gstNumber: '',
    customerType: 'WHOLESALE' as CustomerType,
    status: 'LEAD' as CustomerStatus,
    followUpDate: '',
    notes: '',
  });

  useEffect(() => {
    if (isEdit && id) {
      api.get(`/customers/${id}`)
        .then(res => {
          const c: Customer = res.data.data;
          setForm({
            name: c.name,
            mobile: c.mobile,
            email: c.email,
            businessName: c.businessName,
            gstNumber: c.gstNumber || '',
            customerType: c.customerType,
            status: c.status,
            followUpDate: c.followUpDate ? c.followUpDate.slice(0, 10) : '',
            notes: c.notes || '',
          });
        })
        .catch(() => {
          showToast('Failed to load customer data', 'error');
          navigate('/customers');
        })
        .finally(() => setLoading(false));
    }
  }, [id]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Customer name is required';
    if (!form.mobile.trim() || form.mobile.length < 10) e.mobile = 'Valid mobile number is required';
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Valid email is required';
    if (!form.businessName.trim()) e.businessName = 'Business name is required';
    if (form.gstNumber && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(form.gstNumber)) {
      e.gstNumber = 'Invalid GST format (e.g. 24AAAAB1111A1Z1)';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        gstNumber: form.gstNumber || null,
        followUpDate: form.followUpDate || null,
        notes: form.notes || null,
      };

      if (isEdit) {
        await api.put(`/customers/${id}`, payload);
        showToast('Customer updated successfully', 'success');
        navigate(`/customers/${id}`);
      } else {
        const res = await api.post('/customers', payload);
        showToast('Customer created successfully', 'success');
        navigate(`/customers/${res.data.data.id}`);
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save customer', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>{isEdit ? 'Edit Customer' : 'Add New Customer'}</h1>
          <p>{isEdit ? 'Update customer information' : 'Register a new customer in the CRM'}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(isEdit ? `/customers/${id}` : '/customers')}>← Cancel</button>
      </div>

      <div className="card" style={{ maxWidth: '800px' }}>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Customer Name *</label>
              <input className={`form-control ${errors.name ? 'input-error' : ''}`} placeholder="e.g. ABC Traders" value={form.name} onChange={e => handleChange('name', e.target.value)} />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Business Name *</label>
              <input className={`form-control ${errors.businessName ? 'input-error' : ''}`} placeholder="e.g. ABC Traders Pvt. Ltd." value={form.businessName} onChange={e => handleChange('businessName', e.target.value)} />
              {errors.businessName && <span className="form-error">{errors.businessName}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Number *</label>
              <input className={`form-control ${errors.mobile ? 'input-error' : ''}`} placeholder="e.g. 9876543210" value={form.mobile} onChange={e => handleChange('mobile', e.target.value)} />
              {errors.mobile && <span className="form-error">{errors.mobile}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input type="email" className={`form-control ${errors.email ? 'input-error' : ''}`} placeholder="e.g. contact@abc.com" value={form.email} onChange={e => handleChange('email', e.target.value)} />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">GST Number <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
              <input className={`form-control ${errors.gstNumber ? 'input-error' : ''}`} placeholder="e.g. 24AAAAB1111A1Z1" value={form.gstNumber} onChange={e => handleChange('gstNumber', e.target.value.toUpperCase())} />
              {errors.gstNumber && <span className="form-error">{errors.gstNumber}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Date <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
              <input type="date" className="form-control" value={form.followUpDate} onChange={e => handleChange('followUpDate', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Customer Type *</label>
              <select className="form-control" value={form.customerType} onChange={e => handleChange('customerType', e.target.value)}>
                {CUSTOMER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select className="form-control" value={form.status} onChange={e => handleChange('status', e.target.value)}>
                {CUSTOMER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notes <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
            <textarea className="form-control" rows={3} placeholder="Any additional notes about this customer..." value={form.notes} onChange={e => handleChange('notes', e.target.value)} style={{ resize: 'vertical' }} />
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(isEdit ? `/customers/${id}` : '/customers')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Spinner size="sm" /> : isEdit ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .input-error { border-color: var(--error) !important; }
        @media (max-width: 600px) {
          div[style*="grid-template-columns: 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
export default CustomerForm;
