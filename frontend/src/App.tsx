import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ChallanDetails } from './pages/ChallanDetails';
import { Challans } from './pages/Challans';
import { CreateChallan } from './pages/CreateChallan';
import { CustomerDetails } from './pages/CustomerDetails';
import { CustomerForm } from './pages/CustomerForm';
import { Customers } from './pages/Customers';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { Login } from './pages/Login';
import { NotFound } from './pages/NotFound';
import { ProductForm } from './pages/ProductForm';
import { Products } from './pages/Products';
import { StockMovements } from './pages/StockMovements';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/new" element={<CustomerForm />} />
            <Route path="/customers/:id" element={<CustomerDetails />} />
            <Route path="/customers/:id/edit" element={<CustomerForm />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/new" element={<ProductForm />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/inventory/movements" element={<StockMovements />} />
            <Route path="/challans" element={<Challans />} />
            <Route path="/challans/new" element={<CreateChallan />} />
            <Route path="/challans/:id" element={<ChallanDetails />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
