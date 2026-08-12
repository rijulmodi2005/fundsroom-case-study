import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { User, UserRole } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

const ROLES: UserRole[] = ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'];

const getRoleBadge = (role: UserRole) => {
  const map = { ADMIN: 'badge badge-danger', SALES: 'badge badge-success', WAREHOUSE: 'badge badge-info', ACCOUNTS: 'badge badge-warning' };
  return map[role] || 'badge badge-info';
};

export const Users: React.FC = () => {
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);

  // Create form
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'SALES' as UserRole });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSubmitting, setFormSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/users');
      setUsers(res.data.data);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const validateForm = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Valid email is required';
    if (!editUser && (!form.password || form.password.length < 6)) e.password = 'Password must be at least 6 characters';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setFormSubmitting(true);
    try {
      if (editUser) {
        await api.put(`/users/${editUser.id}`, { name: form.name, email: form.email, role: form.role });
        showToast('User updated successfully', 'success');
        setEditUser(null);
      } else {
        await api.post('/users', form);
        showToast('User created successfully', 'success');
        setCreateModal(false);
      }
      resetForm();
      fetchUsers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save user', 'error');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/users/${deleteId}`);
      showToast('User deleted', 'success');
      fetchUsers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Cannot delete user', 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const resetForm = () => {
    setForm({ name: '', email: '', password: '', role: 'SALES' });
    setFormErrors({});
  };

  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, password: '', role: u.role });
    setFormErrors({});
  };

  const set = (field: string, value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    if (formErrors[field]) setFormErrors(p => ({ ...p, [field]: '' }));
  };

  const formatDate = (dt: string) =>
    new Date(dt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const UserForm = () => (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="form-group">
          <label className="form-label">Full Name *</label>
          <input className="form-control" placeholder="e.g. Priya Sharma" value={form.name} onChange={e => set('name', e.target.value)} />
          {formErrors.name && <span className="form-error">{formErrors.name}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Email Address *</label>
          <input type="email" className="form-control" placeholder="e.g. priya@company.com" value={form.email} onChange={e => set('email', e.target.value)} />
          {formErrors.email && <span className="form-error">{formErrors.email}</span>}
        </div>
        {!editUser && (
          <div className="form-group">
            <label className="form-label">Password *</label>
            <input type="password" className="form-control" placeholder="Min. 6 characters" value={form.password} onChange={e => set('password', e.target.value)} />
            {formErrors.password && <span className="form-error">{formErrors.password}</span>}
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Role *</label>
          <select className="form-control" value={form.role} onChange={e => set('role', e.target.value)}>
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'block' }}>
            ADMIN: Full access | SALES: CRM & Challans | WAREHOUSE: Inventory | ACCOUNTS: View-only
          </span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => { setCreateModal(false); setEditUser(null); resetForm(); }}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
            {formSubmitting ? <Spinner size="sm" /> : editUser ? 'Save Changes' : 'Create User'}
          </button>
        </div>
      </div>
    </form>
  );

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>User Management</h1>
          <p>Manage system users and their access roles</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setCreateModal(true); }}>+ Invite User</button>
      </div>

      {/* Role Legend */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', fontSize: '0.8rem' }}>
          <div><span className="badge badge-danger" style={{ marginRight: '0.5rem' }}>ADMIN</span>Full system access</div>
          <div><span className="badge badge-success" style={{ marginRight: '0.5rem' }}>SALES</span>CRM, Customers & Challans</div>
          <div><span className="badge badge-info" style={{ marginRight: '0.5rem' }}>WAREHOUSE</span>Products & Inventory</div>
          <div><span className="badge badge-warning" style={{ marginRight: '0.5rem' }}>ACCOUNTS</span>Read-only + Reports</div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size="lg" /></div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
          <button className="btn btn-primary" onClick={fetchUsers}>Retry</button>
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ background: u.id === currentUser?.id ? 'rgba(99,102,241,0.04)' : '' }}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: '36px', height: '36px', borderRadius: '50%',
                        background: `hsl(${(u.name.charCodeAt(0) * 11) % 360}, 60%, 40%)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.875rem', fontWeight: 700, color: '#fff', flexShrink: 0
                      }}>
                        {u.name[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{u.name}</div>
                        {u.id === currentUser?.id && <div style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 600 }}>← You</div>}
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{u.email}</td>
                  <td><span className={getRoleBadge(u.role)}>{u.role}</span></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{formatDate(u.createdAt)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }} onClick={() => openEdit(u)}>Edit</button>
                      {u.id !== currentUser?.id && (
                        <button className="btn btn-danger" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }} onClick={() => setDeleteId(u.id)}>Delete</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={createModal} onClose={() => { setCreateModal(false); resetForm(); }} title="Invite New User">
        <UserForm />
      </Modal>

      <Modal isOpen={!!editUser} onClose={() => { setEditUser(null); resetForm(); }} title={`Edit User: ${editUser?.name}`}>
        <UserForm />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete User"
        message="Delete this user account? They will lose all access immediately. Their records (challans, notes) will be preserved."
        confirmText="Delete User"
        isDanger
      />
    </div>
  );
};
export default Users;
