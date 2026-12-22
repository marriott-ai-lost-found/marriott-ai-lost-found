import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Compass } from 'lucide-react';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Landing from './pages/Landing';
import PublicLayout, { PublicContainer } from './components/public/PublicLayout';
import { PublicTrackPage, TrackLookupPage } from './pages/public/TrackPages';
import { ForgotPasswordPage, LoginPage, ResetPasswordPage } from './pages/auth/AuthPages';
import NewReport from './pages/guest/NewReport';
import FoundCatalog from './pages/guest/FoundCatalog';
import MyReports from './pages/guest/MyReports';
import ReportDetail from './pages/guest/ReportDetail';
import MyClaims from './pages/guest/MyClaims';
import FoundItemsPage from './pages/shared/FoundItems';
import AdminReports from './pages/admin/AdminReports';
import MatchesPage from './pages/admin/Matches';
import ClaimsPage from './pages/admin/Claims';
import ReturnsPage from './pages/admin/Returns';
import PropertiesPage from './pages/gm/Properties';
import UsersPage from './pages/gm/Users';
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
    <div className="page-aurora flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1C1C1C] text-white"><Compass className="h-7 w-7" /></div>
      <p className="mt-6 text-5xl font-bold tracking-[-0.02em] text-ink">404</p>
      <h1 className="mt-2 text-lg font-bold text-ink">Halaman tidak ditemukan</h1>
      <p className="mt-1 max-w-sm text-sm text-[#707070]">Halaman yang Anda cari tidak tersedia atau Anda tidak memiliki akses ke alamat tersebut.</p>
      <Link to="/" className="mt-6"><Button>Back to home</Button></Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Publik — tanpa login: beranda, lapor, katalog temuan, lacak laporan */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/report" element={<PublicContainer><NewReport publicMode /></PublicContainer>} />
          <Route path="/found" element={<PublicContainer><FoundCatalog publicMode /></PublicContainer>} />
          <Route path="/track" element={<TrackLookupPage />} />
          <Route path="/track/:token" element={<PublicTrackPage />} />
        </Route>

        {/* Staf hotel — autentikasi hanya untuk area kerja internal */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Navigate to="/report" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Area kerja staf (admin/housekeeping/global manager) + rute guest lama (opsional) */}
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          {/* Guest — fokus: lapor barang hilang, lihat kandidat AI, klaim & lacak pengembalian */}
          <Route path="/guest" element={<Navigate to="/guest/reports" replace />} />
          <Route path="/guest/new" element={<ProtectedRoute roles={['guest']}><NewReport /></ProtectedRoute>} />
          <Route path="/guest/search" element={<ProtectedRoute roles={['guest']}><FoundCatalog /></ProtectedRoute>} />
          <Route path="/guest/reports" element={<ProtectedRoute roles={['guest']}><MyReports /></ProtectedRoute>} />
          <Route path="/guest/reports/:id" element={<ProtectedRoute roles={['guest']}><ReportDetail /></ProtectedRoute>} />
          <Route path="/guest/claims" element={<ProtectedRoute roles={['guest']}><MyClaims /></ProtectedRoute>} />

          {/* Housekeeping — fokus: catat barang temuan */}
          <Route path="/hk" element={<Navigate to="/hk/found" replace />} />
          <Route path="/hk/found" element={<ProtectedRoute roles={['housekeeping']}><FoundItemsPage mode="housekeeping" /></ProtectedRoute>} />

          {/* Admin — fokus: tinjau kandidat AI, verifikasi klaim, proses pengembalian */}
          <Route path="/admin" element={<Navigate to="/admin/matches" replace />} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={['admin', 'global_manager']}><AdminReports /></ProtectedRoute>} />
          <Route path="/admin/reports/:id" element={<ProtectedRoute roles={['admin', 'global_manager']}><ReportDetail /></ProtectedRoute>} />
          <Route path="/admin/matches" element={<ProtectedRoute roles={['admin', 'global_manager']}><MatchesPage /></ProtectedRoute>} />
          <Route path="/admin/claims" element={<ProtectedRoute roles={['admin', 'global_manager']}><ClaimsPage /></ProtectedRoute>} />
          <Route path="/admin/returns" element={<ProtectedRoute roles={['admin', 'global_manager']}><ReturnsPage /></ProtectedRoute>} />
          <Route path="/admin/found" element={<ProtectedRoute roles={['admin', 'global_manager']}><FoundItemsPage mode="admin" /></ProtectedRoute>} />

          {/* Global Manager — fokus: kelola properti & penugasan staf */}
          <Route path="/gm" element={<Navigate to="/gm/properties" replace />} />
          <Route path="/gm/properties" element={<ProtectedRoute roles={['global_manager']}><PropertiesPage /></ProtectedRoute>} />
          <Route path="/gm/users" element={<ProtectedRoute roles={['global_manager']}><UsersPage /></ProtectedRoute>} />

          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
