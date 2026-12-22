import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Menu, X } from 'lucide-react';
import BrandLogo from '../BrandLogo';
import { Marquee } from '../motion';
import { useAuth } from '../../context/AuthContext';
import { homeForRole } from '../ProtectedRoute';
import { cn } from '../../lib/format';

const NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/report', label: 'Lapor Barang' },
  { to: '/found', label: 'Cari Barang Temuan' },
  { to: '/track', label: 'Lacak Laporan' },
];

function Ticker() {
  return (
    <div className="relative z-40 bg-[#101010] text-white">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <Marquee duration={32} ariaHidden>
          <span className="flex h-9 items-center gap-8 pr-8 text-[11px] font-bold uppercase tracking-[1.4px] text-white/75">
            <span className="inline-flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5">
                <span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FF8D6B]" />
              </span>
              AI Matching Engine · Online
            </span>
            <span className="text-white/25">/</span>
            <span>Lapor tanpa akun</span>
            <span className="text-white/25">/</span>
            <span>CLIP Vision + Multilingual MiniLM</span>
            <span className="text-white/25">/</span>
            <span>Cross-property Lost &amp; Found</span>
            <span className="text-white/25">/</span>
          </span>
        </Marquee>
      </div>
    </div>
  );
}

export default function PublicHeader() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const staffTarget = user ? homeForRole(user.role) : '/login';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <Ticker />
      <header
        className={cn(
          'sticky top-0 z-40 border-b bg-white/85 backdrop-blur-xl transition-all duration-500',
          scrolled ? 'h-[64px] border-[#E5E5E5] shadow-[0_18px_50px_-36px_rgba(28,28,28,0.55)]' : 'h-[74px] border-transparent',
        )}
      >
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-5 sm:px-8">
          <Link to="/" className="flex shrink-0 items-center" aria-label="Marriott Bonvoy — Lost & Found, ke beranda">
            <BrandLogo variant="dark" size="md" tagline="Lost & Found AI" />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group relative py-1 text-[14px] transition-colors',
                    isActive ? 'font-bold text-ink' : 'font-medium text-ink/75 hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    <span
                      className={cn(
                        'absolute -bottom-0.5 left-0 h-[2px] w-full origin-left rounded-full bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8] transition-transform duration-300',
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      )}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to={staffTarget}
              className="hidden items-center gap-1.5 rounded-full px-2 py-2 text-xs font-semibold text-[#707070] transition-colors hover:text-ink lg:inline-flex"
            >
              <LockKeyhole className="h-3.5 w-3.5" /> Portal Staf
            </Link>
            <Link
              to="/report"
              className="btn-sheen group inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1C1C] px-4 text-xs font-bold text-white transition-all duration-300 hover:shadow-[0_14px_34px_-14px_rgba(255,141,107,0.65)] sm:h-11 sm:px-5 sm:text-sm"
            >
              <span className="sm:hidden">Lapor</span>
              <span className="hidden sm:inline">Lapor Barang Hilang</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-4 sm:w-4" />
            </Link>
            <button
              onClick={() => setOpen(true)}
              className="rounded-full p-2 text-ink transition-colors hover:bg-[#F2F2F2] lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col bg-white shadow-[-24px_0_60px_-30px_rgba(28,28,28,0.45)] animate-fade-in">
            <div className="flex items-center justify-between border-b border-[#EEEEEE] px-4 py-3.5">
              <BrandLogo variant="dark" size="sm" tagline="Lost & Found AI" />
              <button onClick={() => setOpen(false)} className="rounded-full p-2 text-ink hover:bg-[#F2F2F2]" aria-label="Tutup menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi utama mobile">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between rounded-xl px-4 py-3.5 text-[15px] transition-colors',
                      isActive ? 'bg-[#F2F2F2] font-bold text-ink' : 'font-medium text-[#555] hover:bg-[#FAFAFA] hover:text-ink',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-[#EEEEEE] p-4">
              <Link
                to="/report"
                onClick={() => setOpen(false)}
                className="btn-sheen flex h-12 items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-5 text-sm font-bold text-white"
              >
                Lapor Barang Hilang <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={staffTarget}
                onClick={() => setOpen(false)}
                className="mt-3 flex items-center justify-center gap-1.5 py-1 text-xs font-semibold text-[#707070] hover:text-ink"
              >
                <LockKeyhole className="h-3.5 w-3.5" /> Portal Staf
              </Link>
              <p className="mt-2 text-center text-[10px] leading-relaxed text-[#8A8A8A]">Academic prototype · bukan sistem resmi Marriott International.</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
