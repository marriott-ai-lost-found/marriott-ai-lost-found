import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, BellRing, LockKeyhole, Menu, X } from 'lucide-react';
import BrandLogo from '../BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { homeForRole } from '../ProtectedRoute';
import { cn } from '../../lib/format';

const NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/report', label: 'Lapor Barang' },
  { to: '/found', label: 'Cari Barang Temuan' },
  { to: '/track', label: 'Lacak Laporan' },
];

export default function PublicHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const staffTarget = user ? homeForRole(user.role) : '/login';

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
      <header className="sticky top-0 z-40 border-b border-[#E5E5E5] bg-white">
        <div className="mx-auto flex h-[84px] max-w-[1280px] items-stretch px-5 sm:px-8">
          <Link to="/" className="flex shrink-0 items-center py-2" aria-label="Marriott Bonvoy — beranda">
            <BrandLogo variant="dark" size="md" />
          </Link>

          {/* Header dua baris ala marriott.com: baris utilitas + navigasi utama */}
          <div className="ml-6 hidden flex-1 flex-col justify-center gap-2 lg:flex">
            <div className="flex items-center justify-end gap-6 text-[12px] font-medium text-[#3D3D3D]">
              <Link to="/track" className="inline-flex items-center gap-1.5 transition-colors hover:text-black hover:underline underline-offset-4">
                <BellRing className="h-3.5 w-3.5" /> Status Laporan
              </Link>
              <Link to={staffTarget} className="inline-flex items-center gap-1.5 transition-colors hover:text-black hover:underline underline-offset-4">
                <LockKeyhole className="h-3.5 w-3.5" /> Portal Staf
              </Link>
            </div>
            <nav className="flex items-center gap-7" aria-label="Navigasi utama">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'relative py-0.5 text-[14px] font-semibold transition-colors',
                      isActive ? 'text-ink' : 'text-[#3D3D3D] hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {item.label}
                      {isActive && <span className="absolute -bottom-1 left-0 h-[2px] w-full rounded-full bg-[#1C1C1C]" />}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="ml-auto flex items-center lg:hidden">
            <button
              onClick={() => setOpen(true)}
              className="rounded-full p-2 text-ink transition-colors hover:bg-[#F2F2F2]"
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
              <BrandLogo variant="dark" size="sm" />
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
                      isActive ? 'bg-[#F2F2F2] font-bold text-ink' : 'font-medium text-[#3D3D3D] hover:bg-[#FAFAFA] hover:text-ink',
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
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-black/85"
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
