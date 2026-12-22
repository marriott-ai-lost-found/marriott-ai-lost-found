import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  ClipboardCheck,
  Facebook,
  Globe2,
  Instagram,
  MapPin,
  ScanSearch,
  Search,
  ShieldCheck,
  Twitter,
  UserRoundCheck,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { homeForRole, FullScreenLoader } from '../components/ProtectedRoute';
import PropertyImage from '../components/PropertyImage';
import BrandLogo from '../components/BrandLogo';

const STEPS = [
  { icon: <ClipboardCheck className="h-5 w-5" />, title: 'Lapor barang', text: 'Tamu menuliskan ciri barang, lokasi, dan foto. Housekeeping mencatat barang temuan di propertinya.' },
  { icon: <ScanSearch className="h-5 w-5" />, title: 'Dicocokkan AI', text: 'CLIP membandingkan foto dan model multibahasa memahami deskripsi lintas properti serta lintas bahasa.' },
  { icon: <UserRoundCheck className="h-5 w-5" />, title: 'Verifikasi & kembali', text: 'Petugas menyetujui kandidat, tamu mengajukan klaim, lalu pengembalian dilacak sampai barang diterima.' },
];

const PROPERTIES = [
  { code: 'MAR-BALI', name: 'Bali Nusa Dua Resort & Spa', city: 'Bali', country: 'Indonesia' },
  { code: 'MAR-JKT', name: 'Jakarta Sudirman Grand Hotel', city: 'Jakarta', country: 'Indonesia' },
  { code: 'MAR-SIN', name: 'Singapore Marina Bay Hotel', city: 'Singapore', country: 'Singapore' },
  { code: 'MAR-TYO', name: 'Tokyo Ginza Hotel', city: 'Tokyo', country: 'Japan' },
  { code: 'MAR-SYD', name: 'Sydney Harbour Hotel', city: 'Sydney', country: 'Australia' },
  { code: 'MAR-LON', name: 'London Kensington Hotel', city: 'London', country: 'United Kingdom' },
];

const BENEFITS = ['AI photo matching (CLIP)', 'Multilingual description search', 'Cross-property network', 'Human-verified claims'];
const BRANDS = ['Ritz-Carlton', 'St. Regis', 'JW Marriott', 'W Hotels', 'Westin', 'Sheraton', 'Le Méridien', 'Renaissance', 'Courtyard', 'Fairfield', 'Aloft', 'Moxy'];

function FooterCol({ title, links }: { title: string; links: { label: string; to?: string; href?: string }[] }) {
  return (
    <div>
      <p className="text-[12px] font-bold uppercase tracking-[1.296px] text-white/90">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[14px]">
        {links.map((l) => (
          <li key={l.label}>
            {l.to ? (
              <Link to={l.to} className="text-white/65 transition-colors hover:text-white hover:underline underline-offset-4">
                {l.label}
              </Link>
            ) : (
              <a href={l.href} className="text-white/65 transition-colors hover:text-white hover:underline underline-offset-4">
                {l.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [keyword, setKeyword] = useState('');

  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Katalog barang temuan memerlukan login; pengguna diarahkan ke halaman masuk lalu ke katalog.
    navigate('/login', { state: { from: '/guest/search' } });
  };

  return (
    <div className="min-h-screen bg-white text-ink">
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#EEEEEE] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex shrink-0 items-center" aria-label="Marriott Bonvoy — Lost & Found AI, ke beranda">
            <BrandLogo variant="dark" size="md" tagline="Lost & Found AI" />
          </Link>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
            <a href="#how-it-works" className="text-[14px] font-medium text-ink/80 transition-colors hover:text-ink hover:underline underline-offset-[6px]">Cara Kerja</a>
            <a href="#properties" className="text-[14px] font-medium text-ink/80 transition-colors hover:text-ink hover:underline underline-offset-[6px]">Properti</a>
            <a href="#member" className="text-[14px] font-medium text-ink/80 transition-colors hover:text-ink hover:underline underline-offset-[6px]">Keanggotaan</a>
            <a href="#brands" className="text-[14px] font-medium text-ink/80 transition-colors hover:text-ink hover:underline underline-offset-[6px]">Merek Kami</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to="/login" className="inline-flex h-10 items-center rounded-full px-3 text-sm font-bold text-ink transition-colors hover:bg-[#F5F5F5] sm:px-4">
              Sign in
            </Link>
            <Link
              to="/register"
              className="hidden h-11 items-center rounded-full bg-[#1C1C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-black/85 sm:inline-flex"
            >
              Report a lost item
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#1C1C1C] text-white">
        <img
          src="/images/hero-resort.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
        />
        <div className="absolute inset-0 -z-10 bg-[rgba(28,28,28,0.52)]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/65 via-black/5 to-black/20" />
        <div className="relative mx-auto flex min-h-[540px] max-w-[1280px] flex-col justify-end px-5 pb-32 pt-20 sm:min-h-[600px] sm:px-8 sm:pb-36">
          <p className="text-[12px] font-bold uppercase tracking-[1.5px] text-white/85">Marriott Bonvoy · Lost &amp; Found Matching</p>
          <h1 className="mt-4 max-w-3xl text-[38px] font-bold leading-[1.06] tracking-[-0.02em] sm:text-[54px]">
            Every lost item has a way home.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/85 sm:text-base">
            Lapor barang hilang atau temuan, lalu biarkan AI mencocokkan foto dan deskripsi Anda dengan barang temuan di seluruh properti. Petugas hotel memverifikasi setiap klaim.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/register" className="inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-[15px] font-bold text-ink transition-colors hover:bg-white/90">
              Report a lost item <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="inline-flex h-[52px] items-center gap-2 rounded-full border border-white/70 px-7 text-[15px] font-bold text-white transition-colors hover:bg-white/10">
              Sign in
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium text-white/80">
            {['AI photo matching', 'Multilingual description', 'Cross-property', 'Human-verified claim'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#FFB59F]" /> {t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* SEARCH BAND (gaya widget pencarian Marriott) */}
      <div className="relative z-10 mx-auto -mt-16 max-w-[1120px] px-5 sm:px-8">
        <form onSubmit={submitSearch} className="grid gap-4 rounded-2xl border border-[#E3E3E3] bg-white p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.15fr_0.9fr_1.15fr_auto] lg:items-end">
          <div>
            <label htmlFor="hero-destination" className="label-base">Destinasi</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070]" />
              <input id="hero-destination" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Bali, Jakarta, Tokyo…" className="input-base pl-10" autoComplete="off" />
            </div>
          </div>
          <div>
            <label htmlFor="hero-date" className="label-base">Tanggal</label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070]" />
              <input id="hero-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-base pl-10" />
            </div>
          </div>
          <div>
            <label htmlFor="hero-keyword" className="label-base">Kata kunci barang</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070]" />
              <input id="hero-keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Jam tangan, tas, kamera…" className="input-base pl-10" autoComplete="off" />
            </div>
          </div>
          <button type="submit" className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-black/85">
            <Search className="h-4 w-4" /> Cari Barang
          </button>
        </form>
      </div>

      {/* TRUST STRIP */}
      <section className="mx-auto max-w-[1280px] px-5 pt-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 border-b border-[#EEEEEE] pb-6 text-[12px] font-medium text-[#707070]">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-ink" /> RLS &amp; private storage</span>
          <span className="inline-flex items-center gap-2"><Globe2 className="h-4 w-4 text-ink" /> Lintas properti</span>
          <span className="inline-flex items-center gap-2"><BellRing className="h-4 w-4 text-ink" /> Notifikasi status</span>
          <span className="inline-flex items-center gap-2"><ScanSearch className="h-4 w-4 text-ink" /> CLIP + multilingual MiniLM</span>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Cara Kerja</p>
              <h2 className="mt-2 text-[28px] font-bold leading-[1.2] tracking-[-0.01em] sm:text-[34px]">Lapor. Dicocokkan AI. Diambil kembali.</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#555]">Tiga langkah sederhana dari laporan pertama hingga barang kembali ke tangan tamu.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <article key={s.title} className="rounded-2xl border border-[#E3E3E3] bg-white p-6 transition-colors hover:border-[#C4C4C4]">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F2F2F2] text-ink">{s.icon}</span>
                  <span className="text-[12px] font-bold uppercase tracking-[1.296px] text-[#FF8D6B]">Langkah 0{idx + 1}</span>
                </div>
                <h3 className="mt-5 text-[20px] font-bold leading-snug">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PROPERTIES */}
      <section id="properties" className="border-y border-[#EEEEEE] bg-[#FAFAFA] py-16 sm:py-20">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Cakupan Prototipe</p>
              <h2 className="mt-2 text-[28px] font-bold leading-[1.2] tracking-[-0.01em] sm:text-[34px]">Enam properti. Empat negara.</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#555]">Barang yang hilang di satu properti dapat ditemukan di properti lain dalam jaringan; data tamu tetap terlindungi.</p>
          </div>
          <div className="mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {PROPERTIES.map((p) => (
              <article key={p.code} className="group">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#EEEEEE]">
                  <PropertyImage code={p.code} city={p.city} country={p.country} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                </div>
                <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1.2px] text-[#707070]">
                  <MapPin className="h-3.5 w-3.5" /> {p.city}, {p.country}
                </p>
                <h3 className="mt-1 text-[19px] font-bold leading-snug">{p.name}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* MEMBER BAND */}
      <section id="member" className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="overflow-hidden rounded-2xl bg-[#EEEEEE]">
            <img
              src="/images/hero-suite.jpg"
              alt="Kamar suite hotel Marriott Bonvoy"
              loading="lazy"
              className="aspect-[4/3] h-full w-full object-cover"
              onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
            />
          </div>
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Keanggotaan</p>
            <h2 className="mt-2 text-[28px] font-bold leading-[1.18] tracking-[-0.01em] sm:text-[34px]">Lebih dari sekadar mencari barang.</h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#555]">
              Satu akun tamu untuk melapor, mencari katalog barang temuan, mengajukan klaim, dan melacak pengembalian di seluruh properti.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-[14px] font-medium text-ink">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8D6B]" /> {b}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex h-[52px] items-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-black/85">
                Create guest account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="inline-flex h-[52px] items-center rounded-full border border-[#1C1C1C] px-7 text-sm font-bold text-ink transition-colors hover:bg-[#1C1C1C] hover:text-white">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND STRIP */}
      <section id="brands" className="border-t border-[#EEEEEE] bg-white py-10">
        <div className="mx-auto max-w-[1280px] px-5 text-center sm:px-8">
          <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Mitra setiap perjalanan Anda, seumur hidup</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {BRANDS.map((b) => (
              <span key={b} className="text-[15px] font-bold tracking-[0.02em] text-[#9A9A9A]">{b}</span>
            ))}
          </div>
          <p className="mt-5 text-[11px] text-[#8A8A8A]">Nama merek hanya ilustrasi portofolio; prototipe akademik ini bukan sistem resmi Marriott International.</p>
        </div>
      </section>

      {/* CTA */}
      <section className="relative isolate overflow-hidden bg-[#1C1C1C] py-20 text-center text-white sm:py-24">
        <img
          src="/images/hero-hotel-night.jpg"
          alt=""
          aria-hidden
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
        />
        <div className="absolute inset-0 -z-10 bg-[rgba(28,28,28,0.62)]" />
        <div className="mx-auto max-w-3xl px-5">
          <p className="text-[12px] font-bold uppercase tracking-[1.5px] text-white/80">Marriott Bonvoy · Lost &amp; Found</p>
          <h2 className="mt-3 text-[30px] font-bold leading-[1.15] tracking-[-0.01em] sm:text-[38px]">Kehilangan sesuatu? Mari bantu kembalikan.</h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/85">
            Buat akun guest untuk melapor, atau masuk dengan akun demo untuk melihat alur lengkapnya.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-ink transition-colors hover:bg-white/90">
              Create guest account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="inline-flex h-[52px] items-center rounded-full border border-white/70 px-7 text-sm font-bold text-white transition-colors hover:bg-white/10">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#1C1C1C] text-white">
        <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <BrandLogo variant="light" size="md" />
              <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-white/60">
                Academic prototype untuk UAS AI dalam Bisnis. Dikembangkan secara independen dan bukan sistem resmi Marriott International. Seluruh data adalah simulasi.
              </p>
              <div className="mt-5 flex items-center gap-4 text-white/60">
                <Facebook className="h-4 w-4" aria-hidden />
                <Instagram className="h-4 w-4" aria-hidden />
                <Twitter className="h-4 w-4" aria-hidden />
                <Youtube className="h-4 w-4" aria-hidden />
              </div>
            </div>
            <FooterCol
              title="Untuk Tamu"
              links={[
                { label: 'Sign in', to: '/login' },
                { label: 'Create guest account', to: '/register' },
                { label: 'Report a lost item', to: '/register' },
                { label: 'Search Found Items', to: '/login' },
              ]}
            />
            <FooterCol
              title="Jelajahi"
              links={[
                { label: 'Cara Kerja', href: '#how-it-works' },
                { label: 'Properti', href: '#properties' },
                { label: 'Keanggotaan', href: '#member' },
                { label: 'Merek Kami', href: '#brands' },
              ]}
            />
            <FooterCol
              title="Akademik"
              links={[
                { label: 'Source code (GitHub)', href: 'https://github.com/marriott-ai-lost-found/marriott-ai-lost-found' },
                { label: 'Laporan proyek (PDF)', href: 'https://github.com/marriott-ai-lost-found/marriott-ai-lost-found/blob/main/docs/LAPORAN_UAS.pdf' },
                { label: 'Panduan pengguna (PDF)', href: 'https://github.com/marriott-ai-lost-found/marriott-ai-lost-found/blob/main/docs/GUIDEBOOK.pdf' },
              ]}
            />
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-[12px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
            <p>© 1996 – 2026 Marriott International, Inc. · Academic prototype, data simulasi.</p>
            <p>Bukan sistem resmi Marriott International.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
