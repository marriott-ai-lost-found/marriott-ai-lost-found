import { Link } from 'react-router-dom';
import BrandLogo from '../BrandLogo';

interface FooterLink {
  label: string;
  to?: string;
  href?: string;
}

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Untuk Tamu',
    links: [
      { label: 'Lapor Barang Hilang', to: '/report' },
      { label: 'Cari Barang Temuan', to: '/found' },
      { label: 'Lacak Laporan', to: '/track' },
      { label: 'Beranda', to: '/' },
    ],
  },
  {
    title: 'Akademik',
    links: [
      { label: 'Source code (GitHub)', href: 'https://github.com/marriott-ai-lost-found/marriott-ai-lost-found' },
      { label: 'Laporan proyek (PDF)', href: 'https://github.com/marriott-ai-lost-found/marriott-ai-lost-found/blob/main/docs/LAPORAN_UAS.pdf' },
      { label: 'Panduan pengguna (PDF)', href: 'https://github.com/marriott-ai-lost-found/marriott-ai-lost-found/blob/main/docs/GUIDEBOOK.pdf' },
      { label: 'Portal Staf', to: '/login' },
    ],
  },
];

export default function PublicFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0F0F0F] text-white">
      <div className="lux-line absolute inset-x-0 top-0 opacity-50" />
      <div className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <BrandLogo variant="light" size="md" />
            <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-white/60">
              Academic prototype untuk UAS AI dalam Bisnis. Dikembangkan secara independen dan bukan sistem resmi Marriott International. Seluruh data adalah simulasi.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[12px] font-bold uppercase tracking-[1.296px] text-white/90">{col.title}</p>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link to={l.to} className="inline-block text-white/65 transition-all duration-300 hover:translate-x-1 hover:text-white">
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} className="inline-block text-white/65 transition-all duration-300 hover:translate-x-1 hover:text-white">
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-[12px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 1996 – 2026 Marriott International, Inc. · Academic prototype, data simulasi.</p>
          <p>Bukan sistem resmi Marriott International.</p>
        </div>
      </div>
    </footer>
  );
}
