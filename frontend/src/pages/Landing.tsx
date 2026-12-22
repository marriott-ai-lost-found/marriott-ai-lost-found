import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Check,
  ClipboardCheck,
  Globe2,
  MapPin,
  ScanSearch,
  Search,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from 'lucide-react';
import PropertyImage from '../components/PropertyImage';
import ScoreRing from '../components/ScoreRing';
import { Marquee, Reveal } from '../components/motion';
import { api, ApiError } from '../lib/api';

const STEPS = [
  { icon: <ClipboardCheck className="h-5 w-5" />, title: 'Lapor barang', text: 'Tamu menuliskan ciri barang, lokasi, dan foto — tanpa perlu membuat akun. Housekeeping mencatat barang temuan di propertinya.' },
  { icon: <ScanSearch className="h-5 w-5" />, title: 'Dicocokkan AI', text: 'CLIP membandingkan foto dan model multibahasa memahami deskripsi lintas properti serta lintas bahasa.' },
  { icon: <UserRoundCheck className="h-5 w-5" />, title: 'Verifikasi & klaim', text: 'Petugas menyetujui kandidat, tamu mengajukan klaim lewat tautan pelacakan, lalu pengembalian dilacak sampai diterima.' },
];

const PROPERTIES = [
  { code: 'MAR-BALI', name: 'Bali Nusa Dua Resort & Spa', city: 'Bali', country: 'Indonesia' },
  { code: 'MAR-JKT', name: 'Jakarta Sudirman Grand Hotel', city: 'Jakarta', country: 'Indonesia' },
  { code: 'MAR-SIN', name: 'Singapore Marina Bay Hotel', city: 'Singapore', country: 'Singapore' },
  { code: 'MAR-TYO', name: 'Tokyo Ginza Hotel', city: 'Tokyo', country: 'Japan' },
  { code: 'MAR-SYD', name: 'Sydney Harbour Hotel', city: 'Sydney', country: 'Australia' },
  { code: 'MAR-LON', name: 'London Kensington Hotel', city: 'London', country: 'United Kingdom' },
];

const BENEFITS = ['Tanpa akun & tanpa aplikasi', 'AI photo matching (CLIP)', 'Multilingual description search', 'Cross-property network', 'Human-verified claims', 'Lacak status kapan saja'];
const BRANDS = ['Ritz-Carlton', 'St. Regis', 'JW Marriott', 'W Hotels', 'Westin', 'Sheraton', 'Le Méridien', 'Renaissance', 'Courtyard', 'Fairfield', 'Aloft', 'Moxy'];
const TRUST = [
  { icon: <ScanSearch className="h-4 w-4" />, label: 'CLIP + multilingual MiniLM' },
  { icon: <Globe2 className="h-4 w-4" />, label: 'Lintas properti · 6 hotel · 4 negara' },
  { icon: <ShieldCheck className="h-4 w-4" />, label: 'RLS & private storage' },
  { icon: <BellRing className="h-4 w-4" />, label: 'Pelacakan status tanpa akun' },
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function Landing() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'search' | 'track'>('search');
  const [query, setQuery] = useState('');
  const [code, setCode] = useState('');
  const [contact, setContact] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/found?search=${encodeURIComponent(q)}` : '/found');
  };

  const goFound = (term: string) => navigate(`/found?search=${encodeURIComponent(term)}`);

  const submitTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const rawCode = code.trim();
    // Boleh menempel tautan pelacakan penuh (…/track/<token>) atau token UUID langsung.
    const urlMatch = rawCode.match(/\/track\/([0-9a-f-]{36})/i);
    const tokenCandidate = urlMatch ? urlMatch[1] : rawCode;
    if (UUID_RE.test(tokenCandidate)) {
      navigate(`/track/${tokenCandidate}`);
      return;
    }
    if (!rawCode || !contact.trim()) {
      setLookupError('Isi kode laporan dan email atau nomor telepon yang Anda pakai saat melapor.');
      return;
    }
    setLookupBusy(true);
    try {
      const res = await api.post<{ tracking_token: string }>('/public/track/lookup', { report_code: rawCode, contact: contact.trim() });
      navigate(`/track/${res.tracking_token}`);
    } catch (err) {
      setLookupError(err instanceof ApiError ? err.message : 'Laporan tidak ditemukan. Periksa kembali kode laporan dan kontak Anda.');
    } finally {
      setLookupBusy(false);
    }
  };

  return (
    <div className="bg-white text-ink">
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

        <div className="relative mx-auto grid min-h-[440px] max-w-[1280px] items-end gap-10 px-5 pb-28 pt-10 sm:min-h-[520px] sm:px-8 sm:pb-36 sm:pt-20 lg:min-h-[590px] lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="animate-[fade-slide-up_0.8s_cubic-bezier(0.22,0.61,0.36,1)_both] inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[1.5px] text-white/85 sm:text-[12px]">
              <span className="relative flex h-2 w-2">
                <span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF8D6B]" />
              </span>
              Marriott Bonvoy · Lost &amp; Found Matching
            </p>
            <h1 className="mt-3 max-w-3xl text-[34px] font-bold leading-[1.05] tracking-[-0.025em] sm:mt-4 sm:text-[52px] lg:text-[58px]">
              <span className="block animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.1s_both]">Every lost item</span>
              <span className="block animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.22s_both]">
                has a <span className="shimmer-text">way home.</span>
              </span>
            </h1>
            <p className="mt-4 max-w-xl animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.34s_both] text-sm leading-relaxed text-white/85 sm:mt-5 sm:text-base">
              Lapor barang hilang tanpa membuat akun, cari katalog barang temuan, dan lacak status klaim kapan saja. AI mencocokkan foto dan deskripsi Anda di seluruh properti; petugas hotel memverifikasi setiap klaim.
            </p>
            <div className="mt-6 flex animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.46s_both] flex-wrap items-center gap-3 sm:mt-8">
              <Link
                to="/report"
                className="btn-sheen group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.85)] sm:h-[52px] sm:px-7 sm:text-[15px]"
              >
                Laporkan Barang Hilang <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/found"
                className="btn-sheen btn-sheen-outline inline-flex h-12 items-center gap-2 rounded-full border border-white/60 bg-white/5 px-6 text-sm font-bold text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white/10 sm:h-[52px] sm:px-7 sm:text-[15px]"
              >
                Cari Barang Temuan
              </Link>
            </div>
            <div className="mt-8 hidden animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.58s_both] flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium text-white/80 sm:flex">
              {['Tanpa akun', 'AI photo matching', 'Multilingual description', 'Cross-property', 'Human-verified claim'].map((t) => (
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
                  <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[73.4%] rounded-full bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /></div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]"><span className="text-white/55">Text · MiniLM</span><span className="font-bold tabular-nums text-white">89.4%</span></div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[89.4%] rounded-full bg-gradient-to-r from-[#FFD2B8] to-white" /></div>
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

      {/* MAIN ACTION BAR: Cari Barang Temuan / Lacak Laporan */}
      <div className="relative z-10 mx-auto -mt-20 max-w-[1120px] px-5 sm:px-8">
        <div className="lux-border glass-lux rounded-[22px] p-4 sm:p-5" role="region" aria-label="Pencarian dan pelacakan laporan">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Menu utama">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'search'}
                onClick={() => setTab('search')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] transition-all duration-300 sm:gap-2 sm:px-4 sm:text-sm ${tab === 'search' ? 'bg-[#1C1C1C] font-bold text-white' : 'font-medium text-[#555] hover:bg-white/70 hover:text-ink'}`}
              >
                <Search className="hidden h-4 w-4 sm:block" /> Cari Barang Temuan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'track'}
                onClick={() => { setTab('track'); setLookupError(null); }}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] transition-all duration-300 sm:gap-2 sm:px-4 sm:text-sm ${tab === 'track' ? 'bg-[#1C1C1C] font-bold text-white' : 'font-medium text-[#555] hover:bg-white/70 hover:text-ink'}`}
              >
                <BellRing className="hidden h-4 w-4 sm:block" /> Lacak Laporan
              </button>
            </div>
            <span className="hidden text-[11px] font-bold uppercase tracking-[1.2px] text-[#707070] sm:inline-flex">Tanpa login · gratis</span>
          </div>

          {tab === 'search' ? (
            <form onSubmit={submitSearch} className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
              <div>
                <label htmlFor="hero-search" className="label-base">Cari barang temuan di seluruh properti</label>
                <div className="group relative">
                  <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070] transition-colors group-focus-within:text-[#C95A3A]" />
                  <input
                    id="hero-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nama barang, warna, merek, atau kota…"
                    className="input-base bg-white/95 pl-12 transition-shadow focus:shadow-[0_0_0_4px_rgba(255,141,107,0.14)]"
                    autoComplete="off"
                  />
                </div>
              </div>
              <button type="submit" className="btn-sheen group inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-all duration-300 hover:shadow-[0_16px_36px_-14px_rgba(255,141,107,0.7)]">
                <Search className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" /> Cari Barang
              </button>
            </form>
          ) : (
            <form onSubmit={submitTrack} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
              <div>
                <label htmlFor="hero-track-code" className="label-base">Kode laporan</label>
                <input
                  id="hero-track-code"
                  value={code}
                  onChange={(e) => { setCode(e.target.value); if (lookupError) setLookupError(null); }}
                  placeholder="mis. LST-2026-0050 atau tempel tautan"
                  className="input-base bg-white/95 transition-shadow focus:shadow-[0_0_0_4px_rgba(255,141,107,0.14)]"
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor="hero-track-contact" className="label-base">Email atau nomor telepon</label>
                <input
                  id="hero-track-contact"
                  value={contact}
                  onChange={(e) => { setContact(e.target.value); if (lookupError) setLookupError(null); }}
                  placeholder="Kontak yang dipakai saat melapor"
                  className="input-base bg-white/95 transition-shadow focus:shadow-[0_0_0_4px_rgba(255,141,107,0.14)]"
                  autoComplete="email"
                />
              </div>
              <button
                type="submit"
                disabled={lookupBusy}
                className="btn-sheen inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-all duration-300 hover:shadow-[0_16px_36px_-14px_rgba(255,141,107,0.7)] disabled:opacity-60"
              >
                {lookupBusy ? 'Mencari…' : 'Lacak Status'}
              </button>
            </form>
          )}
          {tab === 'search' ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#707070]">
              Populer:
              {['wallet', 'tas', 'kamera', 'payung'].map((term) => (
                <button key={term} type="button" onClick={() => goFound(term)} className="font-semibold text-[#C95A3A] underline-offset-4 hover:underline">
                  {term}
                </button>
              ))}
              <span className="text-[#BDBDBD]">·</span>
              <Link to="/found" className="font-semibold text-ink underline-offset-4 hover:underline">Lihat semua barang temuan</Link>
            </p>
          ) : lookupError ? (
            <p role="alert" className="mt-3 rounded-xl bg-[#FDF2F2] px-3 py-2 text-xs font-semibold text-[#A0101F]">{lookupError}</p>
          ) : (
            <p className="mt-3 text-xs text-[#707070]">
              Masukkan kode laporan (mis. <span className="font-mono font-semibold text-ink">LST-2026-0050</span>) dan kontak yang Anda pakai saat melapor, atau tempel tautan pelacakan yang Anda simpan.
            </p>
          )}
        </div>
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
      <section id="how-it-works" className="relative scroll-mt-24 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">
                  <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Cara Kerja
                </p>
                <h2 className="mt-3 text-[28px] font-bold leading-[1.18] tracking-[-0.015em] sm:text-[36px]">Lapor. Dicocokkan AI. Diambil kembali.</h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#555]">Tanpa akun dan tanpa antre di telepon: tiga langkah sederhana dari laporan pertama hingga barang kembali ke tangan Anda.</p>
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
      <section id="properties" className="relative scroll-mt-24 overflow-hidden border-y border-[#EEEEEE] bg-[#FAFAFA] py-16 sm:py-24">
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
          <Reveal className="mt-10 flex justify-center">
            <Link to="/found" className="btn-sheen btn-sheen-outline group inline-flex h-12 items-center gap-2 rounded-full border border-[#1C1C1C] px-6 text-sm font-bold text-ink transition-all duration-300 hover:bg-[#1C1C1C] hover:text-white">
              Cari barang temuan di katalog <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* MEMBER BAND — dark luxury section */}
      <section id="member" className="relative isolate scroll-mt-24 overflow-hidden bg-[#0F0F0F] py-20 text-white sm:py-28">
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
                    <p className="text-[13px] font-bold text-white">Satu laporan untuk seluruh perjalanan</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"><ShieldCheck className="h-4 w-4" /></span>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div>
              <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-white/60">
                <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Pengalaman Tamu
              </p>
              <h2 className="mt-3 text-[30px] font-bold leading-[1.16] tracking-[-0.015em] sm:text-[38px]">
                Tanpa akun, tanpa ribet — <span className="shimmer-text">barang Anda tetap terlacak.</span>
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/75">
                Cukup isi data barang dan kontak Anda, lalu simpan kode laporan serta tautan pelacakan. Lihat kandidat AI, ajukan klaim, dan pantau pengembalian kapan pun tanpa membuat kata sandi.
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
                <Link to="/report" className="btn-sheen group inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.8)]">
                  Laporkan Barang Hilang <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link to="/track" className="btn-sheen btn-sheen-outline inline-flex h-[52px] items-center rounded-full border border-white/50 px-7 text-sm font-bold text-white transition-all duration-300 hover:border-white hover:bg-white hover:text-ink">
                  Lacak Laporan
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* BRAND MARQUEE */}
      <section id="brands" className="scroll-mt-24 border-b border-[#EEEEEE] bg-white py-12">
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
            Tidak perlu membuat akun. Laporkan sekarang, dapatkan kode laporan dan tautan pelacakan dalam hitungan detik.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/report" className="btn-sheen group inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.8)]">
              Laporkan Barang Hilang <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link to="/found" className="btn-sheen btn-sheen-outline inline-flex h-[52px] items-center rounded-full border border-white/60 px-7 text-sm font-bold text-white transition-all duration-300 hover:border-white hover:bg-white/10">
              Cari Barang Temuan
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
