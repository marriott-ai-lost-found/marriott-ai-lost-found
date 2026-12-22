import { useEffect, useState } from 'react';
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
  Sparkles,
  Twitter,
  UserRoundCheck,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { homeForRole, FullScreenLoader } from '../components/ProtectedRoute';
import PropertyImage from '../components/PropertyImage';
import BrandLogo from '../components/BrandLogo';
import ScoreRing from '../components/ScoreRing';
import { Marquee, Reveal, ScrollProgress } from '../components/motion';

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
const TRUST = [
  { icon: <ScanSearch className="h-4 w-4" />, label: 'CLIP + multilingual MiniLM' },
  { icon: <Globe2 className="h-4 w-4" />, label: 'Lintas properti · 6 hotel · 4 negara' },
  { icon: <ShieldCheck className="h-4 w-4" />, label: 'RLS & private storage' },
  { icon: <BellRing className="h-4 w-4" />, label: 'Notifikasi status real-time' },
];

function FooterCol({ title, links }: { title: string; links: { label: string; to?: string; href?: string }[] }) {
  return (
    <div>
      <p className="text-[12px] font-bold uppercase tracking-[1.296px] text-white/90">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[14px]">
        {links.map((l) => (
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
  );
}

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [keyword, setKeyword] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Katalog barang temuan memerlukan login; pengguna diarahkan ke halaman masuk lalu ke katalog.
    navigate('/login', { state: { from: '/guest/search' } });
  };

  return (
    <div className="min-h-screen bg-white text-ink">
      <ScrollProgress />

      {/* ANNOUNCEMENT TICKER */}
      <div className="relative z-40 bg-[#101010] text-white">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <Marquee duration={32} ariaHidden>
            <span className="flex h-9 items-center gap-8 pr-8 text-[11px] font-bold uppercase tracking-[1.4px] text-white/75">
              <span className="inline-flex items-center gap-2"><span className="relative flex h-1.5 w-1.5"><span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FF8D6B]" /></span> AI Matching Engine · Online</span>
              <span className="text-white/25">/</span>
              <span>Cross-property Lost &amp; Found</span>
              <span className="text-white/25">/</span>
              <span>CLIP Vision + Multilingual MiniLM</span>
              <span className="text-white/25">/</span>
              <span>Human-in-the-loop verification</span>
              <span className="text-white/25">/</span>
            </span>
          </Marquee>
        </div>
      </div>

      {/* HEADER */}
      <header
        className={`sticky top-0 z-40 border-b bg-white/85 backdrop-blur-xl transition-all duration-500 ${
          scrolled ? 'h-[64px] border-[#E5E5E5] shadow-[0_18px_50px_-36px_rgba(28,28,28,0.55)]' : 'h-[76px] border-transparent'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="group flex shrink-0 items-center" aria-label="Marriott Bonvoy — Lost & Found AI, ke beranda">
            <BrandLogo variant="dark" size="md" tagline="Lost & Found AI" />
          </Link>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
            {[
              ['Cara Kerja', '#how-it-works'],
              ['Properti', '#properties'],
              ['Keanggotaan', '#member'],
              ['Merek Kami', '#brands'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="group relative py-1 text-[14px] font-medium text-ink/75 transition-colors hover:text-ink"
              >
                {label}
                <span className="absolute -bottom-0.5 left-0 h-[2px] w-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8] transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="inline-flex h-10 items-center rounded-full px-3 text-sm font-bold text-ink transition-colors hover:bg-[#F5F5F5] sm:px-4">
              Sign in
            </Link>
            <Link
              to="/register"
              className="btn-sheen group hidden h-11 items-center gap-1.5 rounded-full bg-[#1C1C1C] px-5 text-sm font-bold text-white transition-all duration-300 hover:shadow-[0_14px_34px_-14px_rgba(255,141,107,0.65)] sm:inline-flex"
            >
              Report a lost item <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#101010] text-white">
        <img
          src="/images/hero-resort.jpg"
          alt=""
          aria-hidden
          className="kenburns absolute inset-0 -z-20 h-full w-full object-cover"
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
        />
        <div className="absolute inset-0 -z-10 bg-[rgba(16,16,16,0.50)]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
        <div className="aurora-coral -z-10 right-[-10%] top-[-12%] h-[420px] w-[420px] opacity-70" />
        <div className="aurora-champagne -z-10 bottom-[-18%] left-[-8%] h-[380px] w-[380px] opacity-50" />

        <div className="relative mx-auto grid min-h-[600px] max-w-[1280px] items-end gap-10 px-5 pb-36 pt-20 sm:min-h-[660px] sm:px-8 sm:pb-40 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="animate-[fade-slide-up_0.8s_cubic-bezier(0.22,0.61,0.36,1)_both] inline-flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[1.5px] text-white/85">
              <span className="relative flex h-2 w-2">
                <span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF8D6B]" />
              </span>
              Marriott Bonvoy · Lost &amp; Found Matching
            </p>
            <h1 className="mt-4 max-w-3xl text-[40px] font-bold leading-[1.04] tracking-[-0.025em] sm:text-[58px]">
              <span className="block animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.1s_both]">Every lost item</span>
              <span className="block animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.22s_both]">
                has a <span className="shimmer-text">way home.</span>
              </span>
            </h1>
            <p className="mt-5 max-w-xl animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.34s_both] text-[15px] leading-relaxed text-white/85 sm:text-base">
              Lapor barang hilang atau temuan, lalu biarkan AI mencocokkan foto dan deskripsi Anda dengan barang temuan di seluruh properti. Petugas hotel memverifikasi setiap klaim.
            </p>
            <div className="mt-8 flex animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.46s_both] flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="btn-sheen group inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-[15px] font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.85)]"
              >
                Report a lost item <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/login"
                className="btn-sheen btn-sheen-outline inline-flex h-[52px] items-center gap-2 rounded-full border border-white/60 bg-white/5 px-7 text-[15px] font-bold text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
            <div className="mt-8 flex animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.58s_both] flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium text-white/80">
              {['AI photo matching', 'Multilingual description', 'Cross-property', 'Human-verified claim'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#FFB59F]" /> {t}</span>
              ))}
            </div>
          </div>

          {/* Kartu AI match mengambang (ilustrasi) */}
          <div className="hidden justify-end pb-1 lg:flex">
            <div className="glass-ink float-slow relative w-[332px] animate-[fade-slide-up_1s_cubic-bezier(0.22,0.61,0.36,1)_0.5s_both] rounded-[22px] p-4">
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#FFB59F]/80 to-transparent" />
              <div className="flex items-center gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-white/10">
                  <img src="/images/city-bali.jpg" alt="" aria-hidden className="h-full w-full object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[1.3px] text-[#FFB59F]">
                    <Sparkles className="h-3 w-3" /> AI Match Found
                  </p>
                  <p className="mt-0.5 truncate text-[15px] font-bold text-white">Silver wristwatch</p>
                  <p className="text-[11px] text-white/60">Bali · Cross-property</p>
                </div>
                <ScoreRing value={79.8} label="79.8%" size={54} stroke={5} color="#FF8D6B" centerBg="#141414" textColor="#FFFFFF" textSize={9} trackColor="rgba(255,255,255,0.16)" />
              </div>
              <div className="mt-4 space-y-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]"><span className="text-white/55">Visual · CLIP</span><span className="font-bold tabular-nums text-white">73.4%</span></div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[73.4%] rounded-full bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8] transition-all duration-700" /></div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]"><span className="text-white/55">Text · MiniLM</span><span className="font-bold tabular-nums text-white">89.4%</span></div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[89.4%] rounded-full bg-gradient-to-r from-[#FFD2B8] to-white transition-all duration-700" /></div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] font-bold uppercase tracking-[1.2px] text-white/45">
                <span>Medium match</span>
                <span className="text-[#FFB59F]">Human verified</span>
              </div>
            </div>
          </div>
        </div>
        <div className="lux-line absolute inset-x-0 bottom-0 opacity-70" />
      </section>

      {/* SEARCH BAND */}
      <div className="relative z-10 mx-auto -mt-16 max-w-[1120px] px-5 sm:px-8">
        <form onSubmit={submitSearch} className="lux-border glass-lux grid gap-4 rounded-[22px] p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.15fr_0.9fr_1.15fr_auto] lg:items-end">
          <div>
            <label htmlFor="hero-destination" className="label-base">Destinasi</label>
            <div className="group relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070] transition-colors group-focus-within:text-[#C95A3A]" />
              <input id="hero-destination" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Bali, Jakarta, Tokyo…" className="input-base bg-white/90 pl-10 transition-shadow focus:shadow-[0_0_0_4px_rgba(255,141,107,0.14)]" autoComplete="off" />
            </div>
          </div>
          <div>
            <label htmlFor="hero-date" className="label-base">Tanggal</label>
            <div className="group relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070] transition-colors group-focus-within:text-[#C95A3A]" />
              <input id="hero-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-base bg-white/90 pl-10 transition-shadow focus:shadow-[0_0_0_4px_rgba(255,141,107,0.14)]" />
            </div>
          </div>
          <div>
            <label htmlFor="hero-keyword" className="label-base">Kata kunci barang</label>
            <div className="group relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070] transition-colors group-focus-within:text-[#C95A3A]" />
              <input id="hero-keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Jam tangan, tas, kamera…" className="input-base bg-white/90 pl-10 transition-shadow focus:shadow-[0_0_0_4px_rgba(255,141,107,0.14)]" autoComplete="off" />
            </div>
          </div>
          <button type="submit" className="btn-sheen group inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-all duration-300 hover:shadow-[0_16px_36px_-14px_rgba(255,141,107,0.7)]">
            <Search className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" /> Cari Barang
          </button>
        </form>
      </div>

      {/* TRUST MARQUEE */}
      <section className="mx-auto max-w-[1280px] px-5 pt-8 sm:px-8">
        <div className="border-b border-[#EEEEEE] pb-6">
          <Marquee duration={30} ariaHidden>
            {TRUST.map((t) => (
              <span key={t.label} className="mx-7 inline-flex items-center gap-2 whitespace-nowrap text-[12px] font-medium text-[#707070]">
                <span className="text-[#C95A3A]">{t.icon}</span> {t.label}
                <span className="ml-6 h-1 w-1 rounded-full bg-[#FF8D6B]/70" />
              </span>
            ))}
          </Marquee>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">
                  <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Cara Kerja
                </p>
                <h2 className="mt-3 text-[28px] font-bold leading-[1.18] tracking-[-0.015em] sm:text-[36px]">Lapor. Dicocokkan AI. Diambil kembali.</h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#555]">Tiga langkah sederhana dari laporan pertama hingga barang kembali ke tangan tamu.</p>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <Reveal key={s.title} delay={idx * 110} className="h-full">
                <article className="lux-card group relative h-full overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white p-6">
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF8D6B]/70 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="flex items-center justify-between">
                    <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F5F5] text-ink transition-all duration-500 group-hover:bg-[#1C1C1C] group-hover:text-[#FFB59F]">
                      {s.icon}
                    </span>
                    <span className="text-[12px] font-bold uppercase tracking-[1.296px] text-[#FF8D6B]">Langkah 0{idx + 1}</span>
                  </div>
                  <h3 className="mt-5 text-[20px] font-bold leading-snug">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#555]">{s.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROPERTIES */}
      <section id="properties" className="relative overflow-hidden border-y border-[#EEEEEE] bg-[#FAFAFA] py-16 sm:py-24">
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,141,107,0.10),transparent_65%)] blur-2xl" />
        <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">
                  <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Cakupan Prototipe
                </p>
                <h2 className="mt-3 text-[28px] font-bold leading-[1.18] tracking-[-0.015em] sm:text-[36px]">Enam properti. Empat negara.</h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#555]">Barang yang hilang di satu properti dapat ditemukan di properti lain dalam jaringan; data tamu tetap terlindungi.</p>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {PROPERTIES.map((p, idx) => (
              <Reveal key={p.code} delay={(idx % 3) * 100}>
                <article className="group">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#EEEEEE]">
                    <PropertyImage code={p.code} city={p.city} country={p.country} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]" />
                    <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[420%]" />
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    <span className="absolute bottom-3 left-3 inline-flex translate-y-2 items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[1.2px] text-ink opacity-0 backdrop-blur transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                      <MapPin className="h-3 w-3 text-[#C95A3A]" /> {p.city}
                    </span>
                  </div>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1.2px] text-[#707070]">
                    <MapPin className="h-3.5 w-3.5" /> {p.city}, {p.country}
                  </p>
                  <h3 className="mt-1 text-[19px] font-bold leading-snug transition-colors duration-300 group-hover:text-[#B84A2B]">{p.name}</h3>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* MEMBER BAND — dark luxury section */}
      <section id="member" className="relative isolate overflow-hidden bg-[#0F0F0F] py-20 text-white sm:py-28">
        <div className="aurora-coral -z-10 left-[-10%] top-[-30%] h-[420px] w-[420px] opacity-60" />
        <div className="aurora-champagne -z-10 bottom-[-35%] right-[-6%] h-[380px] w-[380px] opacity-40" />
        <div className="lux-line absolute inset-x-0 top-0 opacity-60" />
        <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <Reveal>
            <div className="group relative">
              <div className="absolute -inset-2 rounded-[26px] bg-gradient-to-br from-[#FF8D6B]/35 via-transparent to-[#FFD2B8]/20 opacity-60 blur-xl transition-opacity duration-700 group-hover:opacity-90" />
              <div className="relative overflow-hidden rounded-[22px] border border-white/15">
                <img
                  src="/images/hero-suite.jpg"
                  alt="Kamar suite hotel Marriott Bonvoy"
                  loading="lazy"
                  className="aspect-[4/3] h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="glass-ink absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-[14px] px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#FFB59F]">Bonvoy member experience</p>
                    <p className="text-[13px] font-bold text-white">Satu akun untuk seluruh perjalanan</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"><ShieldCheck className="h-4 w-4" /></span>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div>
              <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-white/60">
                <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Keanggotaan
              </p>
              <h2 className="mt-3 text-[30px] font-bold leading-[1.16] tracking-[-0.015em] sm:text-[38px]">
                Lebih dari sekadar <span className="shimmer-text">mencari barang.</span>
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/75">
                Satu akun tamu untuk melapor, mencari katalog barang temuan, mengajukan klaim, dan melacak pengembalian di seluruh properti.
              </p>
              <ul className="mt-7 grid gap-3.5 sm:grid-cols-2">
                {BENEFITS.map((b) => (
                  <li key={b} className="group flex items-start gap-2.5 text-[14px] font-medium text-white/90 transition-transform duration-300 hover:translate-x-1">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF8D6B]/20 text-[#FFB59F] transition-colors duration-300 group-hover:bg-[#FF8D6B] group-hover:text-ink"><Check className="h-3 w-3" /></span>
                    {b}
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/register" className="btn-sheen group inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.8)]">
                  Create guest account <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link to="/login" className="btn-sheen btn-sheen-outline inline-flex h-[52px] items-center rounded-full border border-white/50 px-7 text-sm font-bold text-white transition-all duration-300 hover:border-white hover:bg-white hover:text-ink">
                  Sign in
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* BRAND MARQUEE */}
      <section id="brands" className="border-b border-[#EEEEEE] bg-white py-12">
        <div className="mx-auto max-w-[1280px] px-5 text-center sm:px-8">
          <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Mitra setiap perjalanan Anda, seumur hidup</p>
        </div>
        <div className="mt-7">
          <Marquee duration={42}>
            {BRANDS.map((b) => (
              <span key={b} className="mx-8 whitespace-nowrap text-[17px] font-bold tracking-[0.01em] text-[#1C1C1C]/30 transition-colors duration-300 hover:text-[#1C1C1C]">{b}</span>
            ))}
          </Marquee>
        </div>
        <p className="mx-auto mt-6 max-w-[1280px] px-5 text-center text-[11px] text-[#8A8A8A] sm:px-8">
          Nama merek hanya ilustrasi portofolio; prototipe akademik ini bukan sistem resmi Marriott International.
        </p>
      </section>

      {/* CTA */}
      <section className="relative isolate overflow-hidden bg-[#101010] py-20 text-center text-white sm:py-28">
        <img
          src="/images/hero-hotel-night.jpg"
          alt=""
          aria-hidden
          loading="lazy"
          className="kenburns absolute inset-0 -z-10 h-full w-full object-cover"
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
        />
        <div className="absolute inset-0 -z-10 bg-[rgba(16,16,16,0.62)]" />
        <div className="aurora-coral -z-10 left-[10%] top-[-20%] h-72 w-72 opacity-60" />
        <Reveal className="relative mx-auto max-w-3xl px-5">
          <p className="text-[12px] font-bold uppercase tracking-[1.5px] text-white/75">Marriott Bonvoy · Lost &amp; Found</p>
          <h2 className="mt-3 text-[30px] font-bold leading-[1.15] tracking-[-0.015em] sm:text-[40px]">
            Kehilangan sesuatu? <span className="shimmer-text">Mari bantu kembalikan.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/80">
            Buat akun guest untuk melapor, atau masuk dengan akun demo untuk melihat alur lengkapnya.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-sheen group inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.8)]">
              Create guest account <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link to="/login" className="btn-sheen btn-sheen-outline inline-flex h-[52px] items-center rounded-full border border-white/60 px-7 text-sm font-bold text-white transition-all duration-300 hover:border-white hover:bg-white/10">
              Sign in
            </Link>
          </div>
        </Reveal>
      </section>

      {/* FOOTER */}
      <footer className="relative overflow-hidden bg-[#0F0F0F] text-white">
        <div className="lux-line absolute inset-x-0 top-0 opacity-50" />
        <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <BrandLogo variant="light" size="md" />
              <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-white/60">
                Academic prototype untuk UAS AI dalam Bisnis. Dikembangkan secara independen dan bukan sistem resmi Marriott International. Seluruh data adalah simulasi.
              </p>
              <div className="mt-5 flex items-center gap-3 text-white/55">
                {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
                  <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 transition-all duration-300 hover:border-[#FF8D6B] hover:bg-[#FF8D6B]/10 hover:text-[#FFB59F]">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                ))}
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
