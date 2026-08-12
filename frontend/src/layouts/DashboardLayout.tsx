import React, { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { Spinner } from '../components/Spinner';

export const DashboardLayout: React.FC = () => {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Auth guard: If loading auth state, show spinner
  if (loading) {
    return <Spinner fullPage />;
  }

  // Auth guard: If not logged in, redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Get active page title based on path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return 'Dashboard Overview';
    if (path.startsWith('/customers/new')) return 'Register Customer';
    if (path.includes('/edit') && path.startsWith('/customers')) return 'Edit Customer';
    if (path.startsWith('/customers/')) return 'Customer CRM Profile';
    if (path.startsWith('/customers')) return 'Customer Management';
    if (path.startsWith('/products')) return 'Products Catalog';
    if (path.startsWith('/inventory/movements')) return 'Stock Movements Log';
    if (path.startsWith('/inventory')) return 'Stock Operations & Alert Inventory';
    if (path.startsWith('/challans/new')) return 'Create Sales Challan';
    if (path.startsWith('/challans/')) return 'Sales Challan Invoice';
    if (path.startsWith('/challans')) return 'Sales Challans Registry';
    return 'Portal ERP';
  };

  return (
    <div className="app-container">
      {/* Backdrop for mobile layout */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay-backdrop" 
          onClick={toggleSidebar}
        />
      )}

      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      
      <div className="main-content">
        <Header 
          sidebarOpen={sidebarOpen} 
          toggleSidebar={toggleSidebar} 
          title={getPageTitle()} 
        />
        
        <main className="content-body">
          <Outlet />
        </main>
      </div>

      <style>{`
        .sidebar-overlay-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0, 0, 0, 0.5);
          z-index: 950;
        }
      `}</style>
    </div>
  );
};
export default DashboardLayout;
