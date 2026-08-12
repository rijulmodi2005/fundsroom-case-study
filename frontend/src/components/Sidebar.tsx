import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, toggleSidebar }) => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: '📊 Dashboard', roles: ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'] as Role[] },
    
    // CRM Section
    { 
      label: 'CRM',
      header: true,
      roles: ['ADMIN', 'SALES', 'ACCOUNTS'] as Role[]
    },
    { to: '/customers', label: '👥 Customers', roles: ['ADMIN', 'SALES', 'ACCOUNTS'] as Role[] },
    
    // Inventory Section
    { 
      label: 'INVENTORY',
      header: true,
      roles: ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'] as Role[]
    },
    { to: '/products', label: '📦 Products Catalog', roles: ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'] as Role[] },
    { to: '/inventory', label: '⚖ Stock Levels', roles: ['ADMIN', 'WAREHOUSE', 'ACCOUNTS'] as Role[] },
    { to: '/inventory/movements', label: '🔄 Stock Movements', roles: ['ADMIN', 'WAREHOUSE'] as Role[] },
    
    // Sales Section
    { 
      label: 'SALES & LOGISTICS',
      header: true,
      roles: ['ADMIN', 'SALES', 'ACCOUNTS'] as Role[]
    },
    { to: '/challans', label: '📄 Sales Challans', roles: ['ADMIN', 'SALES', 'ACCOUNTS'] as Role[] }
  ];

  const filteredItems = navItems.filter(item => hasRole(item.roles));

  return (
    <aside className={`sidebar-container ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <span className="logo-icon">🏢</span>
        <div className="logo-text">
          <h2>PortalERP</h2>
          <span>Mini ERP + CRM</span>
        </div>
      </div>

      <nav className="sidebar-menu">
        {filteredItems.map((item, idx) => {
          if (item.header) {
            return (
              <div key={idx} className="sidebar-header">
                {item.label}
              </div>
            );
          }

          return (
            <NavLink
              key={idx}
              to={item.to!}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => {
                if (window.innerWidth <= 991) {
                  toggleSidebar();
                }
              }}
            >
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {user && (
        <div className="sidebar-profile">
          <div className="profile-info">
            <span className="profile-name">{user.name}</span>
            <span className={`profile-role badge badge-info`}>{user.role}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Log out">
            🚪 Logout
          </button>
        </div>
      )}

      <style>{`
        .sidebar-container {
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          width: 260px;
          background-color: var(--bg-surface);
          border-right: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          z-index: 1000;
          transition: transform var(--transition-normal);
        }
        
        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1.5rem 1.25rem;
          border-bottom: 1px solid var(--border-color);
        }
        .logo-icon {
          font-size: 1.85rem;
        }
        .logo-text h2 {
          font-size: 1.15rem;
          font-weight: 700;
          line-height: 1.2;
        }
        .logo-text span {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .sidebar-menu {
          flex: 1;
          overflow-y: auto;
          padding: 1.25rem 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .sidebar-header {
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--text-muted);
          padding: 1.25rem 0.5rem 0.5rem 0.5rem;
          letter-spacing: 0.08em;
        }

        .sidebar-link {
          display: flex;
          align-items: center;
          padding: 0.65rem 0.75rem;
          color: var(--text-secondary);
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 500;
          border-radius: var(--radius-sm);
          transition: all var(--transition-fast);
        }
        .sidebar-link:hover {
          background-color: rgba(255, 255, 255, 0.02);
          color: var(--text-primary);
        }
        .sidebar-link.active {
          background-color: var(--primary-glow);
          color: var(--primary);
          font-weight: 600;
        }

        .sidebar-profile {
          padding: 1rem;
          border-top: 1px solid var(--border-color);
          display: flex;
          align-items: center;
          justify-content: space-between;
          background-color: rgba(255,255,255,0.01);
          gap: 0.5rem;
        }
        .profile-info {
          display: flex;
          flex-direction: column;
          max-width: 140px;
          overflow: hidden;
        }
        .profile-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }
        .profile-role {
          font-size: 0.6rem;
          align-self: flex-start;
          margin-top: 0.15rem;
        }
        .logout-btn {
          background: none;
          border: 1px solid var(--border-color);
          color: var(--text-secondary);
          font-family: var(--font-sans);
          font-size: 0.75rem;
          padding: 0.4rem 0.65rem;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        .logout-btn:hover {
          background-color: var(--error-bg);
          border-color: var(--error);
          color: var(--error);
        }

        @media (max-width: 991px) {
          .sidebar-container {
            transform: translateX(-100%);
          }
          .sidebar-container.open {
            transform: translateX(0);
          }
        }
      `}</style>
    </aside>
  );
};
