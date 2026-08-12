import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/Spinner';

export const Login: React.FC = () => {
  const { login, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  // Check if session expired redirect
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === 'true') {
      showToast('Session expired. Please log in again.', 'warning');
    }
  }, [location, showToast]);

  const validate = () => {
    const tempErrors: typeof errors = {};
    if (!email) {
      tempErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      tempErrors.email = 'Invalid email format';
    }
    if (!password) {
      tempErrors.password = 'Password is required';
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Welcome back! Login successful.', 'success');
      navigate(from, { replace: true });
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Login failed. Please check credentials.';
      showToast(errMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // UX enhancer: Quick credential selection
  const fillCredentials = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Admin@123');
    setErrors({});
  };

  return (
    <div className="login-backdrop">
      <div className="glow-circle glow-1"></div>
      <div className="glow-circle glow-2"></div>
      
      <div className="login-card">
        <div className="login-header">
          <span className="login-logo-icon">🏢</span>
          <h1>PortalERP</h1>
          <p>Mini ERP + CRM Operations Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className={`form-control ${errors.email ? 'input-error' : ''}`}
              placeholder="e.g. admin@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              disabled={submitting}
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className={`form-control ${errors.password ? 'input-error' : ''}`}
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              disabled={submitting}
            />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary login-btn" disabled={submitting}>
            {submitting ? <Spinner size="sm" /> : 'Sign In'}
          </button>
        </form>

        <div className="demo-credentials-box">
          <h3>⚡ Demo Accounts Fast-Fill</h3>
          <div className="demo-grid">
            <button className="demo-tag admin-tag" onClick={() => fillCredentials('admin@example.com')}>
              <strong>ADMIN</strong>
              <span>admin@example.com</span>
            </button>
            <button className="demo-tag sales-tag" onClick={() => fillCredentials('sales@example.com')}>
              <strong>SALES</strong>
              <span>sales@example.com</span>
            </button>
            <button className="demo-tag warehouse-tag" onClick={() => fillCredentials('warehouse@example.com')}>
              <strong>WAREHOUSE</strong>
              <span>warehouse@example.com</span>
            </button>
            <button className="demo-tag accounts-tag" onClick={() => fillCredentials('accounts@example.com')}>
              <strong>ACCOUNTS</strong>
              <span>accounts@example.com</span>
            </button>
          </div>
          <span className="demo-password-hint">Default Password: <code>Admin@123</code></span>
        </div>
      </div>

      <style>{`
        .login-backdrop {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background-color: var(--bg-main);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem;
          z-index: 10000;
          overflow-y: auto;
        }

        .glow-circle {
          position: absolute;
          border-radius: 50%;
          filter: blur(120px);
          opacity: 0.15;
          z-index: 1;
        }
        .glow-1 {
          top: 10%;
          left: 15%;
          width: 350px;
          height: 350px;
          background-color: var(--primary);
        }
        .glow-2 {
          bottom: 10%;
          right: 15%;
          width: 400px;
          height: 400px;
          background-color: var(--info);
        }

        .login-card {
          position: relative;
          background-color: rgba(21, 27, 44, 0.75);
          backdrop-filter: blur(20px);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 2.5rem;
          max-width: 480px;
          width: 100%;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
          z-index: 2;
        }

        .login-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .login-logo-icon {
          font-size: 3rem;
          display: inline-block;
          margin-bottom: 0.5rem;
        }
        .login-header h1 {
          font-size: 2rem;
          font-weight: 700;
          letter-spacing: -0.03em;
        }
        .login-header p {
          color: var(--text-secondary);
          font-size: 0.9rem;
          margin-top: 0.25rem;
        }

        .login-form {
          margin-bottom: 2rem;
        }
        .input-error {
          border-color: var(--error) !important;
        }
        .login-btn {
          width: 100%;
          height: 44px;
          margin-top: 0.5rem;
          font-size: 1rem;
        }

        .demo-credentials-box {
          background-color: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          padding: 1.25rem;
        }
        .demo-credentials-box h3 {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 0.75rem;
          letter-spacing: 0.02em;
        }
        .demo-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 0.5rem;
          margin-bottom: 0.75rem;
        }
        .demo-tag {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: 0.5rem 0.75rem;
          background-color: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all var(--transition-fast);
          text-align: left;
        }
        .demo-tag:hover {
          border-color: var(--primary);
          background-color: rgba(99, 102, 241, 0.05);
          transform: translateY(-1px);
        }
        .demo-tag strong {
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          color: var(--primary);
        }
        .demo-tag span {
          font-size: 0.7rem;
          color: var(--text-secondary);
          margin-top: 0.15rem;
          word-break: break-all;
        }
        .demo-password-hint {
          display: block;
          text-align: center;
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .demo-password-hint code {
          color: var(--text-primary);
          background-color: rgba(255,255,255,0.06);
          padding: 0.1rem 0.3rem;
          border-radius: 4px;
        }

        @media (max-width: 575px) {
          .login-card {
            padding: 1.5rem;
          }
          .demo-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
export default Login;
