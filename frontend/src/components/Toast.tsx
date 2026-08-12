import React, { useEffect } from 'react';

export type ToastType = 'success' | 'warning' | 'error' | 'info';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type, onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const typeConfig = {
    success: { icon: '✓', border: 'var(--success)', bg: 'var(--success-bg)' },
    warning: { icon: '⚠', border: 'var(--warning)', bg: 'var(--warning-bg)' },
    error: { icon: '✕', border: 'var(--error)', bg: 'var(--error-bg)' },
    info: { icon: 'ℹ', border: 'var(--info)', bg: 'var(--info-bg)' }
  };

  const current = typeConfig[type];

  return (
    <div className="toast-item">
      <span className="toast-icon" style={{ color: current.border }}>{current.icon}</span>
      <span className="toast-message">{message}</span>
      <button className="toast-close" onClick={onClose}>✕</button>

      <style>{`
        .toast-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.25rem;
          background-color: var(--bg-surface);
          border-left: 4px solid ${current.border};
          border-radius: var(--radius-sm);
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
          color: var(--text-primary);
          font-size: 0.875rem;
          min-width: 320px;
          max-width: 450px;
          animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          pointer-events: auto;
          border-top: 1px solid rgba(255,255,255,0.03);
          border-right: 1px solid rgba(255,255,255,0.03);
          border-bottom: 1px solid rgba(255,255,255,0.03);
        }
        .toast-icon {
          font-weight: bold;
          font-size: 1.1rem;
        }
        .toast-message {
          flex: 1;
        }
        .toast-close {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          font-size: 0.8rem;
          padding: 0.25rem;
          transition: color var(--transition-fast);
        }
        .toast-close:hover {
          color: var(--text-primary);
        }
        @keyframes slideIn {
          from {
            transform: translateX(100%) translateY(0);
            opacity: 0;
          }
          to {
            transform: translateX(0) translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};
