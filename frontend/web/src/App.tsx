import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { Navbar } from './components/Navbar.js';
import { LoginPage } from './pages/auth/LoginPage.js';
import { AdminDashboard } from './pages/admin/AdminDashboard.js';
import { AddMedicinePage } from './pages/admin/AddMedicinePage.js';
import { MedicineListPage } from './pages/admin/MedicineListPage.js';
import { UserScannerPage } from './pages/user/UserScannerPage.js';
import { ScanHistoryPage } from './pages/user/ScanHistoryPage.js';
import { MedicineSearchPage } from './pages/user/MedicineSearchPage.js';
import { AuditLogsPage } from './pages/admin/AuditLogsPage.js';

// Route guard for Admin role
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/login?redirect=/admin/dashboard" replace />;
  }
  return <>{children}</>;
};

// Main App Layout
const AppLayout: React.FC = () => {
  const { isAdmin } = useAuth();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Routes>
          {/* Public Authentication */}
          <Route path="/login" element={<LoginPage />} />

          {/* User Scanner Portal (Accessible directly) */}
          <Route path="/scanner" element={<UserScannerPage />} />

          {/* User Scan History Portal */}
          <Route path="/history" element={<ScanHistoryPage />} />

          {/* User Medicine Search (Strictly Read-Only) */}
          <Route path="/medicines" element={<MedicineSearchPage />} />
          <Route path="/medicines/search" element={<MedicineSearchPage />} />
          <Route path="/search" element={<MedicineSearchPage />} />

          {/* Admin Protected Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/medicines"
            element={
              <AdminRoute>
                <MedicineListPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/medicines/new"
            element={
              <AdminRoute>
                <AddMedicinePage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <AdminRoute>
                <AuditLogsPage />
              </AdminRoute>
            }
          />

          {/* Root Redirect based on user authentication */}
          <Route
            path="/"
            element={isAdmin ? <Navigate to="/admin/dashboard" replace /> : <Navigate to="/scanner" replace />}
          />

          {/* 404 Catch All */}
          <Route path="*" element={<Navigate to="/scanner" replace />} />
        </Routes>
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
