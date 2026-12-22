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
    <footer className="border-t border-[#E5E5E5] bg-[#F4F4F4] text-[#2B2B2B]">
      <div className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <BrandLogo variant="dark" size="sm" />
            <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-[#6B6B6B]">
              Academic prototype untuk UAS AI dalam Bisnis. Dikembangkan secara independen dan bukan sistem resmi Marriott International. Seluruh data adalah simulasi.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#6B6B6B]">{col.title}</p>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link to={l.to} className="text-[#2B2B2B] underline-offset-4 transition-colors hover:text-black hover:underline">
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} className="text-[#2B2B2B] underline-offset-4 transition-colors hover:text-black hover:underline">
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-[#DDDDDD] pt-6 text-[12px] text-[#6B6B6B] sm:flex-row sm:items-center sm:justify-between">
          <p>© 1996 – 2026 Marriott International, Inc. · Academic prototype, data simulasi.</p>
          <p>Bukan sistem resmi Marriott International.</p>
        </div>
      </div>
    </footer>
  );
}
