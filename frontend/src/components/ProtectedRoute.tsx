import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';
import BrandLogo from './BrandLogo';

export function homeForRole(role: Role): string {
  switch (role) {
    case 'guest': return '/guest';
    case 'housekeeping': return '/hk';
    case 'admin': return '/admin';
    case 'global_manager': return '/gm';
    default: return '/login';
  }
}

export function FullScreenLoader() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-5 bg-white text-[#707070]">
      <BrandLogo variant="dark" size="lg" tagline="Lost & Found AI" className="items-center [&>span]:self-center [&>img]:self-center" />
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1.3px] text-[#707070]">
        <Loader2 className="h-4 w-4 animate-spin text-ink" />
        Menyiapkan sesi Anda
      </div>
    </div>
  );
}

export default function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: Role[] }) {
  const { session, user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!session || !user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;
  return <>{children}</>;
}

export function RoleHome() {
  const { user, loading } = useAuth();
  if (loading || !user) return <FullScreenLoader />;
  return <Navigate to={homeForRole(user.role)} replace />;
}
