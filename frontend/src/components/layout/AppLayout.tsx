import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileSearch,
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
import BrandLogo from '../BrandLogo';
import { ScrollProgress } from '../motion';
import { homeForRole } from '../ProtectedRoute';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const iconClass = 'h-[17px] w-[17px] shrink-0';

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
        className="hover-wiggle relative rounded-full p-2.5 text-ink transition-colors hover:bg-[#F5F5F5]"
        aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-[#FF8D6B] to-[#FFB59F] px-1 text-[10px] font-bold text-ink shadow-[0_0_12px_rgba(255,141,107,0.65)]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white shadow-[0_12px_36px_rgba(28,28,28,0.14)] animate-fade-in">
          <div className="flex items-center justify-between border-b border-[#EEEEEE] px-4 py-3">
            <p className="text-sm font-bold text-ink">Notifications</p>
            <button onClick={markAll} disabled={unread === 0} className="text-xs font-semibold text-ink hover:underline disabled:opacity-40">
              Mark all as read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading && <p className="px-4 py-6 text-center text-sm text-[#707070]">Memuat...</p>}
            {!loading && items.length === 0 && <p className="px-4 py-8 text-center text-sm text-[#707070]">Belum ada notifikasi.</p>}
            {!loading &&
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => markRead(n)}
                  className={cn('flex w-full gap-3 border-b border-[#F2F2F2] px-4 py-3 text-left transition-colors hover:bg-[#FAFAFA]', !n.is_read && 'bg-[#FFF6F2]')}
                >
                  <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-[#D4D4D4]' : 'bg-[#FF8D6B]')} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{n.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-[#707070]">{n.message}</span>
                    <span className="mt-1 block text-[11px] text-[#9A9A9A]">{timeAgo(n.created_at)}</span>
                  </span>
                </button>
              ))}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-[#EEEEEE] px-4 py-2.5 text-center text-xs font-bold text-ink hover:bg-[#FAFAFA]">
            Lihat semua notifikasi
          </Link>
        </div>
      )}
    </div>
  );
}

function DrawerNav({ items, onNavigate }: { items: NavItem[]; onNavigate: () => void }) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition-colors',
              isActive && !item.to.includes('?') ? 'bg-[#F2F2F2] font-bold text-ink' : 'text-[#555] hover:bg-[#FAFAFA] hover:text-ink',
            )
          }
        >
          {item.icon}
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  if (!user) return null;
  const items = navForRole(user.role);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollProgress />
      {/* HEADER ala marriott.com: putih kaca, logo kiri, navigasi horizontal dengan garis bawah animasi */}
      <header
        className={cn(
          'sticky top-0 z-30 border-b bg-white/80 backdrop-blur-xl transition-all duration-500',
          scrolled ? 'border-[#E5E5E5] shadow-[0_18px_50px_-38px_rgba(28,28,28,0.6)]' : 'border-[#EEEEEE]',
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="-ml-1 rounded-full p-2 text-ink transition-colors hover:bg-[#F2F2F2] lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to={homeForRole(user.role)} className="flex shrink-0 items-center" aria-label="Marriott Bonvoy — ke halaman utama">
            <BrandLogo variant="dark" size="sm" />
          </Link>

          <nav className="hidden h-16 flex-1 items-stretch gap-0.5 lg:flex" aria-label="Main navigation">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative inline-flex items-center whitespace-nowrap px-3 text-[14px] transition-colors duration-300 after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:origin-left after:rounded-full after:bg-gradient-to-r after:from-[#FF8D6B] after:to-[#FFD2B8] after:transition-transform after:duration-300 hover:after:scale-x-100',
                    isActive && !item.to.includes('?')
                      ? 'font-bold text-ink after:scale-x-100 after:from-[#1C1C1C] after:to-[#1C1C1C]'
                      : 'font-medium text-[#555] after:scale-x-0 hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#E3E3E3] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[1.1px] text-[#707070] xl:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-ink" /> Secure session
            </span>
            <NotificationBell />
            <div className="flex items-center gap-2.5 border-l border-[#E5E5E5] pl-2 sm:pl-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FF8D6B] via-[#FFD2B8] to-[#1C1C1C] p-[1.5px]">
                <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-xs font-bold text-ink">{initials(user.full_name)}</span>
              </span>
              <div className="hidden leading-tight xl:block">
                <p className="max-w-[150px] truncate text-[13px] font-bold text-ink">{user.full_name}</p>
                <p className="text-[11px] text-[#707070]">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="btn-sheen btn-sheen-outline inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCDCDC] px-3 text-xs font-bold text-ink transition-all duration-300 hover:border-[#1C1C1C] hover:bg-[#FAFAFA]"
            >
              <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* DRAWER MOBILE */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col bg-white shadow-[0_12px_36px_rgba(28,28,28,0.2)] animate-fade-in">
            <div className="flex items-center justify-between border-b border-[#EEEEEE] px-4 py-3.5">
              <BrandLogo variant="dark" size="sm" tagline="Lost & Found AI" />
              <button onClick={() => setMobileOpen(false)} className="rounded-full p-2 text-ink hover:bg-[#F2F2F2]" aria-label="Tutup menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-4 mt-4 flex items-center gap-3 rounded-[14px] border border-[#E3E3E3] px-3 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F2F2F2] text-[11px] font-bold text-ink">{initials(user.full_name)}</div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{user.full_name}</p>
                <p className="truncate text-[11px] text-[#707070]">{ROLE_LABELS[user.role]}{user.property_code ? ` · ${user.property_code}` : ''}</p>
              </div>
            </div>
            <DrawerNav items={items} onNavigate={() => setMobileOpen(false)} />
            <div className="border-t border-[#EEEEEE] p-3">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-ink transition-colors hover:bg-[#FAFAFA]"
              >
                <LogOut className={iconClass} /> Sign out
              </button>
              <p className="mt-2 px-3 text-[10px] leading-relaxed text-[#8A8A8A]">Academic prototype · UAS AI dalam Bisnis. Not affiliated with Marriott International.</p>
            </div>
          </aside>
        </div>
      )}

      <main className="relative isolate mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(640px_220px_at_88%_0%,rgba(255,141,107,0.09),transparent_70%)]" />
        {/* animate-fade-in (tanpa fill-mode) agar tidak meninggalkan transform pada wrapper —
            transform yang menetap akan menjadi containing block bagi modal position:fixed. */}
        <div key={location.pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>

      <footer className="relative border-t border-[#EEEEEE] bg-white px-6 py-5 text-center text-xs text-[#8A8A8A]">
        <span className="lux-line absolute inset-x-0 top-0 opacity-50" aria-hidden />
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-1.5 sm:flex-row">
          <p>Marriott Bonvoy · AI Lost &amp; Found Matching System · Academic prototype · Data simulasi</p>
          <p>Bukan sistem resmi Marriott International.</p>
        </div>
      </footer>
    </div>
  );
}
