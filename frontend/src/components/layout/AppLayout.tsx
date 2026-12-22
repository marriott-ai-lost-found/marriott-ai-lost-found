import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileSearch,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  PackageSearch,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { cn, initials, ROLE_LABELS, timeAgo } from '../../lib/format';
import type { NotificationItem, Paged, Role } from '../../types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const iconClass = 'h-[18px] w-[18px] shrink-0';

function navForRole(role: Role): NavItem[] {
  const notifications: NavItem = { to: '/notifications', label: 'Notifications', icon: <Bell className={iconClass} /> };
  switch (role) {
    case 'guest':
      return [
        { to: '/guest/reports', label: 'My Reports', icon: <ClipboardList className={iconClass} /> },
        { to: '/guest/search', label: 'Search Found Items', icon: <FileSearch className={iconClass} /> },
        { to: '/guest/new', label: 'Report Lost Item', icon: <PlusCircle className={iconClass} /> },
        { to: '/guest/claims', label: 'Claims & Returns', icon: <PackageSearch className={iconClass} /> },
        notifications,
      ];
    case 'housekeeping':
      return [
        { to: '/hk/found', label: 'Found Items', icon: <PackageSearch className={iconClass} />, end: true },
        { to: '/hk/found?new=1', label: 'Record Found Item', icon: <PackagePlus className={iconClass} /> },
        notifications,
      ];
    case 'admin':
      return [
        { to: '/admin/matches', label: 'AI Matches', icon: <Sparkles className={iconClass} /> },
        { to: '/admin/claims', label: 'Claims', icon: <ClipboardCheck className={iconClass} /> },
        { to: '/admin/returns', label: 'Returns', icon: <Package className={iconClass} /> },
        { to: '/admin/reports', label: 'Lost Reports', icon: <ClipboardList className={iconClass} /> },
        { to: '/admin/found', label: 'Found Items', icon: <PackageSearch className={iconClass} /> },
        notifications,
      ];
    case 'global_manager':
      return [
        { to: '/gm/properties', label: 'Properties', icon: <Building2 className={iconClass} /> },
        { to: '/gm/users', label: 'Users & Roles', icon: <UserCog className={iconClass} /> },
        { to: '/admin/matches', label: 'AI Matches', icon: <Sparkles className={iconClass} /> },
        { to: '/admin/claims', label: 'Claims', icon: <ClipboardCheck className={iconClass} /> },
        notifications,
      ];
    default:
      return [notifications];
  }
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const loadUnread = useCallback(async () => {
    try {
      const data = await api.get<Paged<NotificationItem>>('/notifications', { per_page: 1, unread: 1 });
      setUnread(data.unread ?? data.total);
    } catch {
      /* diamkan polling error */
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<Paged<NotificationItem>>('/notifications', { per_page: 8 });
      setItems(data.items);
      setUnread(data.unread ?? data.total);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadUnread();
    const t = window.setInterval(loadUnread, 30000);
    return () => window.clearInterval(t);
  }, [user, loadUnread]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void loadList();
  };

  const markRead = async (n: NotificationItem) => {
    if (!n.is_read) {
      try {
        await api.patch(`/notifications/${n.id}/read`);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
        setUnread((u) => Math.max(0, u - 1));
      } catch {
        /* ignore */
      }
    }
    setOpen(false);
    if (n.related_report_id && user?.role === 'guest') navigate('/guest/reports');
    else navigate('/notifications');
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
      setUnread(0);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        onClick={toggle}
        className="group relative rounded-xl p-2 text-navy-700 transition hover:bg-navy-50"
        aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`}
        aria-expanded={open}
      >
        {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 animate-ping rounded-full bg-cyan-400/70" aria-hidden />}
        <Bell className={cn('h-5 w-5', unread > 0 && 'group-hover:animate-[wiggle_0.6s_ease-in-out_infinite]')} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-br from-gold-400 to-gold-600 px-1 text-[10px] font-bold text-navy-950 shadow-[0_0_10px_rgba(185,151,91,0.8)]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lifted animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-navy-900">Notifications</p>
            <button onClick={markAll} disabled={unread === 0} className="text-xs font-medium text-navy-600 hover:underline disabled:opacity-40">
              Mark all as read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading && <p className="px-4 py-6 text-center text-sm text-slate-500">Memuat...</p>}
            {!loading && items.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">Belum ada notifikasi.</p>}
            {!loading &&
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => markRead(n)}
                  className={cn('flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50', !n.is_read && 'bg-gold-50/50')}
                >
                  <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-slate-200' : 'bg-gold-500')} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-navy-900">{n.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-slate-600">{n.message}</span>
                    <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(n.created_at)}</span>
                  </span>
                </button>
              ))}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-4 py-2.5 text-center text-xs font-semibold text-navy-700 hover:bg-slate-50">
            Lihat semua notifikasi
          </Link>
        </div>
      )}
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  const items = navForRole(user.role);
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-navy-950 text-white">
      <div className="pointer-events-none absolute inset-0 hud-grid-dark opacity-40" aria-hidden />
      <div className="pointer-events-none absolute -left-16 top-1/3 h-56 w-56 rounded-full bg-cyan-500/15 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-16 bottom-24 h-56 w-56 rounded-full bg-gold-500/15 blur-3xl" aria-hidden />
      <div className="relative overflow-hidden px-5 pb-6 pt-6">
        <img src="/images/hero-hotel-night.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-40" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/50 via-navy-950/80 to-navy-950" />
        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gold-500/25 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 font-display text-2xl font-bold text-navy-950 shadow-lg shadow-gold-500/30">M</div>
          <div className="min-w-0">
            <p className="font-display text-xl font-semibold leading-tight tracking-wide">Marriott</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold-300">Lost &amp; Found AI</p>
          </div>
        </div>
      </div>
      <div className="mx-4 mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-3 py-2.5 backdrop-blur">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-600 to-navy-800 text-[11px] font-semibold text-gold-300 ring-1 ring-white/10">{initials(user.full_name)}</div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{user.full_name}</p>
          <p className="truncate text-[11px] text-gold-300">{ROLE_LABELS[user.role]}{user.property_code ? ` · ${user.property_code}` : ''}</p>
          {user.property_name && <p className="truncate text-[10px] text-navy-200">{user.property_name}</p>}
        </div>
      </div>
      <div className="mx-4 mb-3 h-px bg-gradient-to-r from-transparent via-gold-500/40 to-transparent" />
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive && !item.to.includes('?')
                  ? 'bg-gradient-to-r from-white/15 to-white/[0.04] text-white shadow-inner ring-1 ring-white/10'
                  : 'text-navy-100 hover:translate-x-0.5 hover:bg-white/5 hover:text-white',
                isActive && item.to.includes('?') && 'bg-white/10 text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={cn('transition', isActive ? 'text-gold-300 drop-shadow-[0_0_6px_rgba(213,187,133,0.8)]' : 'text-navy-200 group-hover:text-cyan-300')}>{item.icon}</span>
                {item.label}
                {isActive && !item.to.includes('?') && (
                  <>
                    <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-gold-300 to-cyan-300 shadow-[0_0_10px_rgba(213,187,133,0.9)]" />
                    <span className="absolute right-2 h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
                  </>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          onClick={async () => {
            await signOut();
            navigate('/login');
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-navy-100 transition hover:bg-white/5 hover:text-white"
        >
          <LogOut className={iconClass} /> Sign out
        </button>
        <p className="mt-2 px-3 text-[10px] leading-relaxed text-navy-300">Academic prototype · UAS AI dalam Bisnis. Not affiliated with Marriott International.</p>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="page-aurora min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] shadow-lifted animate-fade-in">
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-white/80 hover:bg-white/10" aria-label="Tutup menu">
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/75 px-4 shadow-[0_1px_0_rgba(15,23,42,0.03)] backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-400/60 to-cyan-400/50" />
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-xl p-2 text-navy-800 hover:bg-navy-50 lg:hidden" aria-label="Buka menu navigasi">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="hidden h-8 w-8 items-center justify-center rounded-xl bg-navy-900 text-gold-300 sm:flex"><FileText className="h-4 w-4" /></span>
              <span className="hidden sm:inline">Lost &amp; Found Management</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="font-semibold text-navy-900">{ROLE_LABELS[user?.role ?? 'guest']} Portal</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure session
            </span>
            <NotificationBell />
            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-2 sm:pl-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-gold-300">{initials(user?.full_name)}</div>
              <div className="hidden leading-tight sm:block">
                <p className="max-w-[150px] truncate text-sm font-medium text-navy-900">{user?.full_name}</p>
                <p className="text-[11px] text-slate-500">{ROLE_LABELS[user?.role ?? 'guest']}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="relative mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="pointer-events-none absolute inset-0 -z-10 hud-grid opacity-60" aria-hidden />
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
        <footer className="border-t border-slate-200/70 px-6 py-4 text-center text-xs text-slate-400">
          Marriott International – AI Lost &amp; Found Matching System · Academic Prototype · Data simulasi
        </footer>
      </div>
    </div>
  );
}
