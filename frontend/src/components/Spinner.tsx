import React from 'react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  fullPage?: boolean;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', fullPage = false }) => {
  const spinnerElement = (
    <div className="spinner-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem' }}>
      <div className={`loader-ring ${size}`} />
      <style>{`
        .loader-ring {
          border: 3px solid rgba(255, 255, 255, 0.05);
          border-top: 3px solid var(--primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        .loader-ring.sm { width: 1.25rem; height: 1.25rem; border-width: 2px; }
        .loader-ring.md { width: 2.5rem; height: 2.5rem; }
        .loader-ring.lg { width: 4rem; height: 4rem; border-width: 4px; }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );

  if (fullPage) {
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(11, 15, 25, 0.85)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 9999
      }}>
        {spinnerElement}
      </div>
    );
  }

  return spinnerElement;
};
