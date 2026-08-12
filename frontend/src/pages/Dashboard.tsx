import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { DashboardStats, SalesChallan, Customer, StockMovement } from '../types';
import { Spinner } from '../components/Spinner';

const StatCard: React.FC<{
  title: string;
  value: number | string;
  icon: string;
  color: string;
  subtitle?: string;
}> = ({ title, value, icon, color, subtitle }) => (
  <div className="stat-card" style={{ borderLeftColor: color }}>
    <div className="stat-card-body">
      <div>
        <p className="stat-title">{title}</p>
        <h3 className="stat-value" style={{ color }}>{value}</h3>
        {subtitle && <p className="stat-subtitle">{subtitle}</p>}
      </div>
      <span className="stat-icon">{icon}</span>
    </div>
  </div>
);

const getBadgeClass = (status: string) => {
  switch (status) {
    case 'CONFIRMED': return 'badge badge-success';
    case 'DRAFT': return 'badge badge-info';
    case 'CANCELLED': return 'badge badge-danger';
    case 'ACTIVE': return 'badge badge-success';
    case 'LEAD': return 'badge badge-warning';
    case 'INACTIVE': return 'badge badge-danger';
    default: return 'badge badge-info';
  }
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
};

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard/stats');
      setStats(res.data.data);
    } catch (err: any) {
      setError('Unable to load dashboard statistics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
      <Spinner size="lg" />
    </div>
  );

  if (error) return (
    <div className="error-state">
      <span style={{ fontSize: '2.5rem' }}>⚠️</span>
      <h3>{error}</h3>
      <button className="btn btn-primary" onClick={fetchStats}>Try Again</button>
    </div>
  );

  if (!stats) return null;

  const { summary, recentChallans, lowStockProductsList, upcomingFollowUps, recentStockMovements } = stats;

  return (
    <div>
      {/* Stats Grid */}
      <div className="grid-cols-4" style={{ marginBottom: '2rem' }}>
        <StatCard title="Total Customers" value={summary.totalCustomers} icon="👥" color="var(--primary)" subtitle={`${summary.activeCustomers} active`} />
        <StatCard title="Total Products" value={summary.totalProducts} icon="📦" color="var(--info)" subtitle={`${summary.lowStockProducts + summary.outOfStockProducts} need attention`} />
        <StatCard title="Stock Units" value={summary.totalStockUnits.toLocaleString()} icon="⚖" color="var(--success)" subtitle="Across all products" />
        <StatCard title="Today's Challans" value={summary.todaysChallans} icon="📄" color="var(--warning)" subtitle={`${summary.draftChallans} draft, ${summary.confirmedChallans} confirmed`} />
      </div>

      {/* Alert Cards Row */}
      <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
        <div className="card alert-card warning-alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '1.5rem' }}>⚠️</span>
            <h3 style={{ color: 'var(--warning)' }}>{summary.lowStockProducts}</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Low Stock Products</p>
          <Link to="/inventory" className="alert-link" style={{ color: 'var(--warning)' }}>View Inventory →</Link>
        </div>
        <div className="card alert-card danger-alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '1.5rem' }}>🚫</span>
            <h3 style={{ color: 'var(--error)' }}>{summary.outOfStockProducts}</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Out of Stock Products</p>
          <Link to="/inventory" className="alert-link" style={{ color: 'var(--error)' }}>Restock Now →</Link>
        </div>
        <div className="card alert-card info-alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '1.5rem' }}>📋</span>
            <h3 style={{ color: 'var(--info)' }}>{summary.draftChallans}</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Draft Challans Pending</p>
          <Link to="/challans?status=DRAFT" className="alert-link" style={{ color: 'var(--info)' }}>Review Drafts →</Link>
        </div>
      </div>

      {/* Main Grid: Panels */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Recent Challans */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem' }}>Recent Challans</h3>
            <Link to="/challans" style={{ fontSize: '0.8rem', color: 'var(--primary)', textDecoration: 'none' }}>View All →</Link>
          </div>
          {recentChallans.length === 0 ? (
            <div className="empty-panel">No challans yet.</div>
          ) : (
            <div>
              {recentChallans.map((c: SalesChallan) => (
                <Link key={c.id} to={`/challans/${c.id}`} className="panel-row">
                  <div>
                    <p className="panel-row-title">{c.challanNumber}</p>
                    <p className="panel-row-sub">{c.customer.name}</p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
                    <span className={getBadgeClass(c.status)}>{c.status}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(c.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Products */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem' }}>🔴 Low Stock Alerts</h3>
            <Link to="/inventory" style={{ fontSize: '0.8rem', color: 'var(--primary)', textDecoration: 'none' }}>Manage Stock →</Link>
          </div>
          {lowStockProductsList.length === 0 ? (
            <div className="empty-panel">✅ All products are well stocked!</div>
          ) : (
            <div>
              {lowStockProductsList.map((p: any) => (
                <div key={p.id} className="panel-row" style={{ cursor: 'default' }}>
                  <div>
                    <p className="panel-row-title">{p.name}</p>
                    <p className="panel-row-sub">SKU: {p.sku}</p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
                    <span className={p.stockStatus === 'OUT OF STOCK' ? 'badge badge-danger' : 'badge badge-warning'}>
                      {p.stockStatus === 'OUT OF STOCK' ? '🚫 OUT' : '⚠ LOW'}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.currentStock} units</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Follow-ups */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem' }}>📅 Upcoming Follow-ups</h3>
            <Link to="/customers" style={{ fontSize: '0.8rem', color: 'var(--primary)', textDecoration: 'none' }}>View Customers →</Link>
          </div>
          {upcomingFollowUps.length === 0 ? (
            <div className="empty-panel">No upcoming follow-ups scheduled.</div>
          ) : (
            <div>
              {upcomingFollowUps.map((c: Customer) => (
                <Link key={c.id} to={`/customers/${c.id}`} className="panel-row">
                  <div>
                    <p className="panel-row-title">{c.name}</p>
                    <p className="panel-row-sub">{c.businessName}</p>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--warning)', fontWeight: 600 }}>
                    {c.followUpDate ? formatDate(c.followUpDate) : '—'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Stock Movements */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem' }}>🔄 Recent Stock Movements</h3>
            <Link to="/inventory/movements" style={{ fontSize: '0.8rem', color: 'var(--primary)', textDecoration: 'none' }}>View All →</Link>
          </div>
          {recentStockMovements.length === 0 ? (
            <div className="empty-panel">No stock movements recorded yet.</div>
          ) : (
            <div>
              {recentStockMovements.map((m: StockMovement) => (
                <div key={m.id} className="panel-row" style={{ cursor: 'default' }}>
                  <div>
                    <p className="panel-row-title">{m.product.name}</p>
                    <p className="panel-row-sub">{m.reason}</p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
                    <span className={m.type === 'IN' ? 'badge badge-success' : 'badge badge-danger'}>
                      {m.type === 'IN' ? '↑ IN' : '↓ OUT'} {m.quantityChanged}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(m.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .stat-card {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-color);
          border-left: 4px solid transparent;
          border-radius: var(--radius-md);
          padding: 1.5rem;
          transition: all var(--transition-fast);
        }
        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }
        .stat-card-body {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
        }
        .stat-title {
          font-size: 0.8rem;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.06em;
          font-weight: 500;
          margin-bottom: 0.5rem;
        }
        .stat-value {
          font-size: 2rem;
          font-weight: 700;
          letter-spacing: -0.04em;
          line-height: 1;
        }
        .stat-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 0.35rem;
        }
        .stat-icon {
          font-size: 2rem;
          opacity: 0.6;
        }
        .alert-card {
          border-left: 4px solid transparent;
        }
        .warning-alert { border-left-color: var(--warning); }
        .danger-alert { border-left-color: var(--error); }
        .info-alert { border-left-color: var(--info); }
        .alert-link {
          display: inline-block;
          font-size: 0.8rem;
          font-weight: 600;
          margin-top: 0.75rem;
          text-decoration: none;
        }
        .alert-link:hover { text-decoration: underline; }
        .panel-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.875rem 1.5rem;
          border-bottom: 1px solid var(--border-color);
          text-decoration: none;
          color: var(--text-primary);
          transition: background-color var(--transition-fast);
        }
        .panel-row:last-child { border-bottom: none; }
        .panel-row:hover { background-color: rgba(255,255,255,0.02); }
        .panel-row-title {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-primary);
        }
        .panel-row-sub {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 0.15rem;
        }
        .empty-panel {
          padding: 2rem 1.5rem;
          text-align: center;
          color: var(--text-muted);
          font-size: 0.875rem;
        }
        .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          min-height: 400px;
          text-align: center;
        }

        @media (max-width: 900px) {
          div[style*="grid-template-columns: 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
export default Dashboard;
