import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SocialIntegrationsPage from './pages/SocialIntegrationsPage';
import ContentAnalyticsPage from './pages/ContentAnalyticsPage';
import AudienceInsightsPage from './pages/AudienceInsightsPage';
import GrowthTrendsPage from './pages/GrowthTrendsPage';
import RevenuePage from './pages/RevenuePage';
import NotificationsPage from './pages/NotificationsPage';
import ReportsPage from './pages/ReportsPage';
import AgencyRosterPage from './pages/AgencyRosterPage';
import AdminSystemPage from './pages/AdminSystemPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-white via-[#F0F9FF] to-[#E0F2FE] text-slate-700">
        <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/80 backdrop-blur-xl border border-sky-200 shadow-lg shadow-sky-100/60">
          <div className="w-5 h-5 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold text-slate-800">Validating credentials...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes inside AppShell */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="integrations" element={<SocialIntegrationsPage />} />
            <Route path="content-analytics" element={<ContentAnalyticsPage />} />
            <Route path="content" element={<ContentAnalyticsPage />} />
            <Route path="audience" element={<AudienceInsightsPage />} />
            <Route path="growth-trends" element={<GrowthTrendsPage />} />
            <Route path="revenue" element={<RevenuePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="agency" element={<AgencyRosterPage />} />
            <Route path="admin" element={<AdminSystemPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
