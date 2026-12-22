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
    <div className="page-aurora relative flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden text-slate-500">
      <div className="pointer-events-none absolute inset-0 hud-grid opacity-60" aria-hidden />
      <div className="relative flex h-28 w-28 items-center justify-center">
        <div className="orbit-ring absolute inset-0" />
        <div className="orbit-ring reverse absolute inset-3" />
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 px-2 shadow-[0_0_40px_-8px_rgba(185,151,91,0.8)]">
          <img src="/images/marriott-wordmark-navy.svg" alt="Marriott Bonvoy" className="h-3.5 w-auto" />
        </div>
      </div>
      <div className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-navy-700">
        <Loader2 className="h-4 w-4 animate-spin text-cyan-600" />
        Menyiapkan sesi Anda
        <span className="flex gap-1">
          <span className="h-1 w-1 animate-bounce rounded-full bg-gold-500 [animation-delay:0ms]" />
          <span className="h-1 w-1 animate-bounce rounded-full bg-gold-500 [animation-delay:150ms]" />
          <span className="h-1 w-1 animate-bounce rounded-full bg-gold-500 [animation-delay:300ms]" />
        </span>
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
