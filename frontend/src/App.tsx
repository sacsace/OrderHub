import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from './store';

// Layout Components
import Layout from './components/Layout/Layout';
import AuthLayout from './components/Layout/AuthLayout';

// Pages
import HomePage from './pages/Home/HomePage';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import CatalogPage from './pages/Catalog/CatalogPage';
import ProductDetailPage from './pages/Product/ProductDetailPage';
import CartPage from './pages/Cart/CartPage';
import OrderPage from './pages/Order/OrderPage';
import OrderHistoryPage from './pages/Order/OrderHistoryPage';
import DashboardPage from './pages/Dashboard/DashboardPage';

// Admin Pages
import AdminLayout from './components/Layout/AdminLayout';
import AdminDashboard from './pages/Admin/AdminDashboard';
import ProductManagement from './pages/Admin/ProductManagement';
import OrderManagement from './pages/Admin/OrderManagement';
import CustomerManagement from './pages/Admin/CustomerManagement';
import UserApprovalPage from './pages/Admin/UserApprovalPage';

// Protected Route Component
import ProtectedRoute from './components/Auth/ProtectedRoute';

function App() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  return (
    <div className="App">
      <Routes>
        {/* Public Routes */}
        <Route 
          path="/login" 
          element={
            <AuthLayout>
              <LoginPage />
            </AuthLayout>
          } 
        />
        
        <Route 
          path="/register" 
          element={
            <AuthLayout>
              <RegisterPage />
            </AuthLayout>
          } 
        />

        {/* Customer Routes */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Layout>
                <HomePage />
              </Layout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/catalog" 
          element={
            <ProtectedRoute>
              <Layout>
                <CatalogPage />
              </Layout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/product/:id" 
          element={
            <ProtectedRoute>
              <Layout>
                <ProductDetailPage />
              </Layout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/cart" 
          element={
            <ProtectedRoute>
              <Layout>
                <CartPage />
              </Layout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/order" 
          element={
            <ProtectedRoute>
              <Layout>
                <OrderPage />
              </Layout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/orders" 
          element={
            <ProtectedRoute>
              <Layout>
                <OrderHistoryPage />
              </Layout>
            </ProtectedRoute>
          } 
        />

        {/* Internal Staff Routes */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute roles={['staff', 'admin']}>
              <Layout>
                <DashboardPage />
              </Layout>
            </ProtectedRoute>
          } 
        />

        {/* Admin Routes */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout>
                <AdminDashboard />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/admin/products" 
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout>
                <ProductManagement />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/admin/orders" 
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout>
                <OrderManagement />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/admin/customers" 
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout>
                <CustomerManagement />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/admin/user-approval" 
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout>
                <UserApprovalPage />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />

        {/* 404 Route */}
        <Route 
          path="*" 
          element={
            <Layout>
              <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                  <h1 className="text-4xl font-bold text-gray-900">404</h1>
                  <p className="mt-2 text-gray-600">페이지를 찾을 수 없습니다.</p>
                </div>
              </div>
            </Layout>
          } 
        />
      </Routes>
    </div>
  );
}

export default App;
