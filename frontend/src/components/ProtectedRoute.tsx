import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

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
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-slate-500">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 font-display text-2xl font-bold text-gold-400">M</div>
      <Loader2 className="h-5 w-5 animate-spin text-navy-600" />
      <p className="text-sm">Menyiapkan sesi Anda...</p>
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
