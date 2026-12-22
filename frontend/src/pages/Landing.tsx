import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Check,
  ClipboardCheck,
  Clock,
  Languages,
  MapPin,
  PackageSearch,
  ScanSearch,
  Search,
  UserRoundCheck,
} from 'lucide-react';
import { Reveal } from '../components/motion';
import { api, ApiError } from '../lib/api';

const STEPS = [
  { icon: <ClipboardCheck className="h-5 w-5" />, title: 'Lapor barang', text: 'Tamu menuliskan ciri barang, lokasi, dan foto — tanpa perlu membuat akun. Housekeeping mencatat barang temuan di propertinya.' },
  { icon: <ScanSearch className="h-5 w-5" />, title: 'Dicocokkan AI', text: 'CLIP membandingkan foto dan model multibahasa memahami deskripsi lintas properti serta lintas bahasa.' },
  { icon: <UserRoundCheck className="h-5 w-5" />, title: 'Verifikasi & klaim', text: 'Petugas menyetujui kandidat, tamu mengajukan klaim lewat tautan pelacakan, lalu pengembalian dilacak sampai diterima.' },
];

const PROBLEMS = [
  { icon: <MapPin className="h-5 w-5" />, title: 'Tidak yakin barang tertinggal di mana', text: 'Cukup lapor sekali. AI mencocokkan laporan Anda dengan barang temuan di seluruh properti jaringan, bukan hanya hotel tempat Anda menginap.' },
  { icon: <Languages className="h-5 w-5" />, title: 'Deskripsi beda bahasa atau istilah', text: 'CLIP memahami foto barang dan model multibahasa memahami deskripsi Indonesia maupun Inggris, sehingga “jam tangan” tetap cocok dengan “wristwatch”.' },
  { icon: <Clock className="h-5 w-5" />, title: 'Tidak tahu status barang & klaim', text: 'Simpan tautan pelacakan: lihat kandidat AI, ajukan klaim dengan bukti identifikasi, dan pantau pengembalian kapan pun tanpa akun.' },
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
        <div className="absolute inset-0 -z-10 bg-[rgba(16,16,16,0.52)]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/10 to-black/25" />
        <div className="aurora-coral -z-10 right-[-10%] top-[-12%] h-[380px] w-[380px] opacity-60" />
        <div className="aurora-champagne -z-10 bottom-[-18%] left-[-8%] h-[340px] w-[340px] opacity-40" />

        <div className="relative mx-auto flex min-h-[400px] max-w-[1280px] flex-col justify-end px-5 pb-28 pt-10 sm:min-h-[450px] sm:px-8 sm:pb-32 sm:pt-16 lg:min-h-[480px]">
          <p className="animate-[fade-slide-up_0.8s_cubic-bezier(0.22,0.61,0.36,1)_both] inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[1.5px] text-white/85 sm:text-[12px]">
            <span className="relative flex h-2 w-2">
              <span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF8D6B]" />
            </span>
            Marriott Bonvoy · Lost &amp; Found Matching
          </p>
          <h1 className="mt-3 max-w-3xl text-[34px] font-bold leading-[1.05] tracking-[-0.025em] sm:mt-4 sm:text-[50px] lg:text-[56px]">
            <span className="block animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.1s_both]">Every lost item</span>
            <span className="block animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.22s_both]">
              has a <span className="shimmer-text">way home.</span>
            </span>
          </h1>
          <p className="mt-4 max-w-2xl animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.34s_both] text-sm leading-relaxed text-white/85 sm:text-base">
            Lapor barang hilang tanpa membuat akun, cari katalog barang temuan, dan lacak status klaim kapan saja. AI mencocokkan foto dan deskripsi Anda di seluruh properti; petugas hotel memverifikasi setiap klaim.
          </p>
          <div className="mt-6 flex animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.46s_both] flex-wrap items-center gap-3 sm:mt-7">
            <Link
              to="/report"
              className="btn-sheen group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.85)] sm:h-[50px] sm:px-7 sm:text-[15px]"
            >
              Laporkan Barang Hilang <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link
              to="/found"
              className="btn-sheen btn-sheen-outline inline-flex h-12 items-center gap-2 rounded-full border border-white/60 bg-white/5 px-6 text-sm font-bold text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white/10 sm:h-[50px] sm:px-7 sm:text-[15px]"
            >
              Cari Barang Temuan
            </Link>
          </div>
          <div className="mt-7 hidden animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.58s_both] flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium text-white/80 sm:flex">
            {['Tanpa akun', 'AI photo matching', 'Multilingual description', 'Cross-property', 'Human-verified claim'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#FFB59F]" /> {t}</span>
            ))}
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

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative scroll-mt-24 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">
                <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Cara Kerja
              </p>
              <h2 className="mt-3 text-[26px] font-bold leading-[1.2] tracking-[-0.015em] sm:text-[34px]">Lapor. Dicocokkan AI. Diambil kembali.</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#555]">Tiga langkah sederhana dari laporan pertama hingga barang kembali ke tangan Anda — tanpa akun dan tanpa antre di telepon.</p>
            </div>
          </Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <Reveal key={s.title} delay={idx * 100} className="h-full">
                <article className="lux-card group relative h-full overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white p-6">
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF8D6B]/70 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="flex items-center justify-between">
                    <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F5F5] text-ink transition-all duration-500 group-hover:bg-[#1C1C1C] group-hover:text-[#FFB59F]">
                      {s.icon}
                    </span>
                    <span className="text-[12px] font-bold uppercase tracking-[1.296px] text-[#FF8D6B]">Langkah 0{idx + 1}</span>
                  </div>
                  <h3 className="mt-5 text-[19px] font-bold leading-snug">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#555]">{s.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROBLEM FOCUS */}
      <section className="border-y border-[#EEEEEE] bg-[#FAFAFA] py-14 sm:py-20">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">
                <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Masalah yang Kami Bantu Selesaikan
              </p>
              <h2 className="mt-3 text-[26px] font-bold leading-[1.2] tracking-[-0.015em] sm:text-[34px]">Barang tertinggal di hotel? Ini yang sering terjadi.</h2>
            </div>
          </Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PROBLEMS.map((p, idx) => (
              <Reveal key={p.title} delay={idx * 100} className="h-full">
                <article className="h-full rounded-2xl border border-[#E3E3E3] bg-white p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF1EC] text-[#C95A3A]">{p.icon}</span>
                  <h3 className="mt-4 text-[17px] font-bold leading-snug">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#555]">{p.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-8 flex flex-wrap gap-3">
            <Link to="/report" className="btn-sheen group inline-flex h-12 items-center gap-2 rounded-full bg-[#1C1C1C] px-6 text-sm font-bold text-white transition-all duration-300 hover:shadow-[0_16px_36px_-14px_rgba(255,141,107,0.6)]">
              Laporkan Barang Hilang <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link to="/found" className="btn-sheen btn-sheen-outline inline-flex h-12 items-center gap-2 rounded-full border border-[#1C1C1C] px-6 text-sm font-bold text-ink transition-all duration-300 hover:bg-[#1C1C1C] hover:text-white">
              <PackageSearch className="h-4 w-4" /> Cari Barang Temuan
            </Link>
          </Reveal>
        </div>
      </section>

      {/* SIMPLE CTA */}
      <section className="relative overflow-hidden bg-[#0F0F0F] py-14 text-center text-white sm:py-16">
        <div className="aurora-coral left-[10%] top-[-40%] h-64 w-64 opacity-50" />
        <div className="lux-line absolute inset-x-0 top-0 opacity-60" />
        <div className="relative mx-auto max-w-2xl px-5">
          <h2 className="text-[24px] font-bold leading-[1.2] tracking-[-0.015em] sm:text-[30px]">Kehilangan sesuatu? <span className="shimmer-text">Mari bantu kembalikan.</span></h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/75">Tidak perlu membuat akun. Laporkan sekarang, dapatkan kode laporan dan tautan pelacakan dalam hitungan detik.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/report" className="btn-sheen group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-ink transition-all duration-300 hover:shadow-[0_18px_44px_-16px_rgba(255,141,107,0.8)]">
              Laporkan Barang Hilang <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link to="/track" className="btn-sheen btn-sheen-outline inline-flex h-12 items-center rounded-full border border-white/60 px-6 text-sm font-bold text-white transition-all duration-300 hover:border-white hover:bg-white/10">
              Lacak Laporan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
