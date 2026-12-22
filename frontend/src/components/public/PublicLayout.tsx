import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ScrollProgress } from '../motion';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';

/** Kontainer konten untuk halaman publik non-landing (report, found, track). */
export function PublicContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>;
}

/** Layout publik: header + konten + footer, tanpa autentikasi. */
export default function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const t = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [location.pathname, location.hash]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollProgress />
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
