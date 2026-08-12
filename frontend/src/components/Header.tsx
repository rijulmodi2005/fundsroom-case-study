import React from 'react';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  title: string;
}

export const Header: React.FC<HeaderProps> = ({ sidebarOpen, toggleSidebar, title }) => {
  const { user } = useAuth();
  
  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <header className="header-container">
      <div className="header-left">
        <button className="menu-toggle-btn" onClick={toggleSidebar} aria-label="Toggle Menu">
          {sidebarOpen ? '✕' : '☰'}
        </button>
        <h1 className="header-title">{title}</h1>
      </div>
      
      <div className="header-right">
        <span className="header-date">{formatDate()}</span>
        {user && (
          <div className="user-avatar-badge" title={`${user.name} (${user.role})`}>
            {user.name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <style>{`
        .header-container {
          height: 70px;
          background-color: var(--bg-surface);
          border-bottom: 1px solid var(--border-color);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 2rem;
          position: sticky;
          top: 0;
          z-index: 900;
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .menu-toggle-btn {
          display: none;
          background: none;
          border: 1px solid var(--border-color);
          color: var(--text-primary);
          font-size: 1.25rem;
          width: 40px;
          height: 40px;
          border-radius: var(--radius-sm);
          cursor: pointer;
          align-items: center;
          justify-content: center;
          transition: all var(--transition-fast);
        }
        .menu-toggle-btn:hover {
          background-color: rgba(255, 255, 255, 0.05);
        }

        .header-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }

        .header-date {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .user-avatar-badge {
          width: 38px;
          height: 38px;
          background-color: var(--primary);
          color: #ffffff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.95rem;
          border: 2px solid var(--border-color);
          box-shadow: var(--shadow-sm);
        }

        @media (max-width: 991px) {
          .menu-toggle-btn {
            display: flex;
          }
          .header-container {
            padding: 0 1rem;
          }
        }
      `}</style>
    </header>
  );
};
