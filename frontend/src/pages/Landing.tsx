import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  ClipboardCheck,
  Clock,
  Languages,
  MapPin,
  PackageSearch,
  ScanSearch,
  Search,
  UserRoundCheck,
} from 'lucide-react';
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
    <div className="bg-[#F4F4F4] text-[#2B2B2B]">
      {/* HERO — foto full-bleed, teks putih polos, tombol pil putih (gaya marriott.com) */}
      <section className="relative isolate overflow-hidden bg-[#1A1A1A] text-white">
        <img
          src="/images/hero-lobby.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />
        <div className="relative mx-auto flex min-h-[400px] max-w-[1280px] flex-col justify-end px-5 pb-28 pt-16 sm:min-h-[470px] sm:px-8 sm:pb-32 lg:min-h-[500px]">
          <h1 className="max-w-3xl text-[34px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[48px] lg:text-[52px]">
            Every lost item<br />has a way home.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-[16px]">
            Lapor barang hilang tanpa membuat akun, cari katalog barang temuan, dan lacak status klaim kapan saja. AI mencocokkan foto dan deskripsi Anda di seluruh properti; petugas hotel memverifikasi setiap klaim.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/report"
              className="inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-bold text-ink transition-colors hover:bg-white/90"
            >
              Laporkan Barang Hilang
            </Link>
            <Link
              to="/found"
              className="inline-flex h-11 items-center rounded-full border border-white/70 px-6 text-sm font-bold text-white transition-colors hover:bg-white/10"
            >
              Cari Barang Temuan
            </Link>
          </div>
        </div>
      </section>

      {/* MAIN ACTION BAR: Cari Barang Temuan / Lacak Laporan */}
      <div className="relative z-10 mx-auto -mt-16 max-w-[1120px] px-5 sm:px-8">
        <div className="rounded-2xl border border-[#E3E3E3] bg-white p-4 shadow-[0_18px_44px_-30px_rgba(28,28,28,0.35)] sm:p-5" role="region" aria-label="Pencarian dan pelacakan laporan">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Menu utama">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'search'}
                onClick={() => setTab('search')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] transition-colors sm:gap-2 sm:px-4 sm:text-sm ${tab === 'search' ? 'bg-[#1C1C1C] font-bold text-white' : 'font-medium text-[#555] hover:bg-[#F5F5F5] hover:text-ink'}`}
              >
                <Search className="hidden h-4 w-4 sm:block" /> Cari Barang Temuan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'track'}
                onClick={() => { setTab('track'); setLookupError(null); }}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] transition-colors sm:gap-2 sm:px-4 sm:text-sm ${tab === 'track' ? 'bg-[#1C1C1C] font-bold text-white' : 'font-medium text-[#555] hover:bg-[#F5F5F5] hover:text-ink'}`}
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
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070]" />
                  <input
                    id="hero-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nama barang, warna, merek, atau kota…"
                    className="input-base pl-11"
                    autoComplete="off"
                  />
                </div>
              </div>
              <button type="submit" className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-black/85">
                <Search className="h-4 w-4" /> Cari Barang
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
                  className="input-base"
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
                  className="input-base"
                  autoComplete="email"
                />
              </div>
              <button
                type="submit"
                disabled={lookupBusy}
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
              >
                {lookupBusy ? 'Mencari…' : 'Lacak Status'}
              </button>
            </form>
          )}
          {tab === 'search' ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#707070]">
              Populer:
              {['wallet', 'tas', 'kamera', 'payung'].map((term) => (
                <button key={term} type="button" onClick={() => goFound(term)} className="font-semibold text-[#2B2B2B] underline-offset-4 hover:underline">
                  {term}
                </button>
              ))}
              <span className="text-[#BDBDBD]">·</span>
              <Link to="/found" className="font-semibold text-ink underline-offset-4 hover:underline">Lihat semua barang temuan</Link>
            </p>
          ) : lookupError ? (
            <p role="alert" className="mt-3 rounded-lg bg-[#FDF2F2] px-3 py-2 text-xs font-semibold text-[#A0101F]">{lookupError}</p>
          ) : (
            <p className="mt-3 text-xs text-[#707070]">
              Masukkan kode laporan (mis. <span className="font-mono font-semibold text-ink">LST-2026-0050</span>) dan kontak yang Anda pakai saat melapor, atau tempel tautan pelacakan yang Anda simpan.
            </p>
          )}
        </div>
      </div>

      {/* CARA KERJA & MASALAH YANG DISELESAIKAN — latar abu-abu muda, kartu putih */}
      <section id="how-it-works" className="scroll-mt-24 bg-[#F4F4F4] py-14 sm:py-20">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Cara Kerja</p>
            <h2 className="mt-2 text-[26px] font-bold leading-[1.2] tracking-[-0.015em] sm:text-[32px]">Lapor. Dicocokkan AI. Diambil kembali.</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#555]">Tiga langkah sederhana dari laporan pertama hingga barang kembali ke tangan Anda — tanpa akun dan tanpa antre di telepon.</p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <article key={s.title} className="rounded-2xl border border-[#E3E3E3] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F2F2F2] text-ink">{s.icon}</span>
                  <span className="text-[12px] font-bold uppercase tracking-[1.1px] text-[#FF6B4A]">Langkah 0{idx + 1}</span>
                </div>
                <h3 className="mt-5 text-[19px] font-bold leading-snug text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">{s.text}</p>
              </article>
            ))}
          </div>

          <div className="mt-16 max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">Masalah yang Kami Bantu Selesaikan</p>
            <h2 className="mt-2 text-[26px] font-bold leading-[1.2] tracking-[-0.015em] sm:text-[32px]">Barang tertinggal di hotel? Ini yang sering terjadi.</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <article key={p.title} className="rounded-2xl border border-[#E3E3E3] bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F2F2F2] text-ink">{p.icon}</span>
                <h3 className="mt-4 text-[17px] font-bold leading-snug text-ink">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">{p.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/report" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1C1C1C] px-6 text-sm font-bold text-white transition-colors hover:bg-black/85">
              Laporkan Barang Hilang <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/found" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#1C1C1C] px-6 text-sm font-bold text-ink transition-colors hover:bg-[#1C1C1C] hover:text-white">
              <PackageSearch className="h-4 w-4" /> Cari Barang Temuan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
