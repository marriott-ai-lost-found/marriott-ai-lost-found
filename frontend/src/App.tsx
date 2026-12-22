import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Compass } from 'lucide-react';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Landing from './pages/Landing';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/auth/AuthPages';
import GuestDashboard from './pages/guest/GuestDashboard';
import NewReport from './pages/guest/NewReport';
import MyReports from './pages/guest/MyReports';
import ReportDetail from './pages/guest/ReportDetail';
import MyClaims from './pages/guest/MyClaims';
import HkDashboard from './pages/housekeeping/HkDashboard';
import FoundItemsPage from './pages/shared/FoundItems';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminReports from './pages/admin/AdminReports';
import MatchesPage from './pages/admin/Matches';
import ClaimsPage from './pages/admin/Claims';
import ReturnsPage from './pages/admin/Returns';
import GlobalDashboard from './pages/gm/GlobalDashboard';
import AnalyticsReports from './pages/gm/AnalyticsReports';
import PropertiesPage from './pages/gm/Properties';
import UsersPage from './pages/gm/Users';
import AuditLogs from './pages/gm/AuditLogs';
import NotificationsPage from './pages/shared/Notifications';
import { Button } from './components/ui';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="page-aurora flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400 shadow-lifted"><Compass className="h-7 w-7" /></div>
      <p className="mt-6 font-display text-5xl font-semibold text-navy-900">404</p>
      <h1 className="mt-2 text-lg font-semibold text-navy-900">Halaman tidak ditemukan</h1>
      <p className="mt-1 max-w-sm text-sm text-slate-500">Halaman yang Anda cari tidak tersedia atau Anda tidak memiliki akses ke alamat tersebut.</p>
      <Link to="/" className="mt-6"><Button>Back to dashboard</Button></Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          {/* Guest */}
          <Route path="/guest" element={<ProtectedRoute roles={['guest']}><GuestDashboard /></ProtectedRoute>} />
          <Route path="/guest/new" element={<ProtectedRoute roles={['guest']}><NewReport /></ProtectedRoute>} />
          <Route path="/guest/reports" element={<ProtectedRoute roles={['guest']}><MyReports /></ProtectedRoute>} />
          <Route path="/guest/claims" element={<ProtectedRoute roles={['guest']}><MyClaims /></ProtectedRoute>} />

          {/* Shared report detail (guest/own, admin & GM property scope) */}
          <Route path="/guest/reports/:id" element={<ProtectedRoute roles={['guest']}><ReportDetail /></ProtectedRoute>} />
          <Route path="/admin/reports/:id" element={<ProtectedRoute roles={['admin', 'global_manager']}><ReportDetail /></ProtectedRoute>} />

          {/* Housekeeping */}
          <Route path="/hk" element={<ProtectedRoute roles={['housekeeping']}><HkDashboard /></ProtectedRoute>} />
          <Route path="/hk/found" element={<ProtectedRoute roles={['housekeeping']}><FoundItemsPage mode="housekeeping" /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={['admin', 'global_manager']}><AdminReports /></ProtectedRoute>} />
          <Route path="/admin/matches" element={<ProtectedRoute roles={['admin', 'global_manager']}><MatchesPage /></ProtectedRoute>} />
          <Route path="/admin/claims" element={<ProtectedRoute roles={['admin', 'global_manager']}><ClaimsPage /></ProtectedRoute>} />
          <Route path="/admin/returns" element={<ProtectedRoute roles={['admin', 'global_manager']}><ReturnsPage /></ProtectedRoute>} />
          <Route path="/admin/found" element={<ProtectedRoute roles={['admin', 'global_manager']}><FoundItemsPage mode="admin" /></ProtectedRoute>} />

          {/* Global Manager */}
          <Route path="/gm" element={<ProtectedRoute roles={['global_manager']}><GlobalDashboard /></ProtectedRoute>} />
          <Route path="/gm/reports" element={<ProtectedRoute roles={['global_manager']}><AnalyticsReports /></ProtectedRoute>} />
          <Route path="/gm/properties" element={<ProtectedRoute roles={['global_manager']}><PropertiesPage /></ProtectedRoute>} />
          <Route path="/gm/users" element={<ProtectedRoute roles={['global_manager']}><UsersPage /></ProtectedRoute>} />
          <Route path="/gm/audit" element={<ProtectedRoute roles={['global_manager']}><AuditLogs /></ProtectedRoute>} />

          {/* Notifications */}
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
