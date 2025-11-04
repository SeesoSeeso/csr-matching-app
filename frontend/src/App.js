import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from "./components/Navbar";
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AdminDashboard from "./pages/AdminDashboard";
import HistoryPage from "./pages/HistoryPage"; //  Import HistoryPage

//  Simple PrivateRoute wrapper to protect routes
function PrivateRoute({ children, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    // Not logged in → redirect to login
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Logged in but role not allowed → redirect to dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

//  AppLayout shows Navbar when logged in
function AppLayout({ children }) {
  const { user } = useAuth();
  return (
    <div>
      {user && <Navbar />}
      <div style={{ paddingTop: user ? "4rem" : "0" }}>
        {children}
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayout>
          <Routes>
            {/* Public Route */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute allowedRoles={["PIN", "CSR_REP", "ADMIN"]}>
                  <DashboardPage />
                </PrivateRoute>
              }
            />

            <Route
              path="/admin-dashboard"
              element={
                <PrivateRoute allowedRoles={["ADMIN"]}>
                  <AdminDashboard />
                </PrivateRoute>
              }
            />

            {/*  PIN-Only: History Page */}
            <Route
              path="/history"
              element={
                <PrivateRoute allowedRoles={["PIN"]}>
                  <HistoryPage />
                </PrivateRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AppLayout>
      </Router>
    </AuthProvider>
  );
}

export default App;
