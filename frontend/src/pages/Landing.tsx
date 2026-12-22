import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, BellRing, Camera, CheckCircle2, ClipboardCheck, Globe2, MapPin, ScanSearch, ShieldCheck, Sparkles, UserRoundCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { homeForRole, FullScreenLoader } from '../components/ProtectedRoute';
import PropertyImage from '../components/PropertyImage';

const STEPS = [
  { icon: <ClipboardCheck className="h-5 w-5" />, title: '1. Report it', text: 'Guest menuliskan ciri barang, lokasi, dan mengunggah foto. Housekeeping mencatat barang temuan.' },
  { icon: <ScanSearch className="h-5 w-5" />, title: '2. AI finds candidates', text: 'CLIP membandingkan foto dan model multibahasa memahami deskripsi — lintas properti, lintas bahasa.' },
  { icon: <UserRoundCheck className="h-5 w-5" />, title: '3. Verify & return', text: 'Petugas menyetujui kandidat, tamu mengajukan klaim, lalu barang dikembalikan dan dilacak.' },
];

const PROPERTIES = [
  { code: 'MAR-BALI', name: 'Bali Nusa Dua Resort & Spa', city: 'Bali', country: 'Indonesia' },
  { code: 'MAR-JKT', name: 'Jakarta Sudirman Grand Hotel', city: 'Jakarta', country: 'Indonesia' },
  { code: 'MAR-SIN', name: 'Singapore Marina Bay Hotel', city: 'Singapore', country: 'Singapore' },
  { code: 'MAR-TYO', name: 'Tokyo Ginza Hotel', city: 'Tokyo', country: 'Japan' },
  { code: 'MAR-SYD', name: 'Sydney Harbour Hotel', city: 'Sydney', country: 'Australia' },
  { code: 'MAR-LON', name: 'London Kensington Hotel', city: 'London', country: 'United Kingdom' },
];

export default function Landing() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  return (
    <div className="min-h-screen bg-navy-950 text-white">
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-20 bg-navy-950" />
        <img src="/images/hero-resort.jpg" alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div className="absolute inset-0 -z-10 hero-shade" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950 via-navy-950/20 to-navy-950/60" />
        <div className="absolute -right-24 top-24 -z-10 h-96 w-96 rounded-full bg-gold-500/20 blur-3xl" />

        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 font-display text-2xl font-bold text-navy-950 shadow-lg shadow-gold-500/30">M</span>
            <span>
              <span className="block font-display text-xl font-semibold tracking-wide">Marriott</span>
              <span className="block text-[10px] uppercase tracking-[0.24em] text-gold-300">Lost &amp; Found AI</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/login" className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/20">Sign in</Link>
            <Link to="/register" className="hidden rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 shadow-lg shadow-gold-500/30 transition hover:from-gold-300 hover:to-gold-400 sm:inline-flex">Report a lost item</Link>
          </div>
        </header>

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[1.15fr_0.85fr] lg:pb-20">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> AI Lost &amp; Found · Cari barang hilang Anda
            </p>
            <h1 className="mt-5 font-display text-[40px] font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[64px]">
              Every lost item has a <span className="text-gradient-gold italic">way home.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-100">
              Lapor barang hilang atau temuan, lalu biarkan AI mencocokkan foto dan deskripsi Anda dengan barang temuan di seluruh properti. Petugas hotel memverifikasi setiap klaim.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-6 py-3.5 text-sm font-semibold text-navy-950 shadow-xl shadow-gold-500/30 transition hover:from-gold-300 hover:to-gold-400">
                Report a lost item <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">
                Sign in
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-navy-100/90">
              {['CLIP photo matching', 'Multilingual description', 'Cross-property', 'Human-verified claim'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-gold-400" /> {t}</span>
              ))}
            </div>
          </div>

          {/* Contoh kartu hasil AI (ilustratif) */}
          <div className="relative hidden lg:block">
            <div className="glass-card relative ml-auto w-[370px] overflow-hidden p-5 text-navy-900 animate-float-slow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-700">Illustrative AI match</p>
                  <p className="mt-0.5 text-sm font-semibold text-navy-900">Backpack · Bali → Jakarta</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">Medium match</span>
              </div>
              <div className="mt-4 flex gap-3">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-navy-100">
                  <img src="/images/hero-suite.jpg" alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
                </div>
                <div className="min-w-0 flex-1 space-y-2.5">
                  {[
                    ['Visual similarity (CLIP)', 72, 'bg-navy-800'],
                    ['Text similarity (multilingual)', 88, 'bg-gold-500'],
                    ['Combined score', 78, 'bg-emerald-500'],
                  ].map(([label, val, bar]) => (
                    <div key={label as string}>
                      <div className="flex justify-between text-[11px] text-slate-500"><span>{label}</span><span className="font-semibold text-navy-900">{val}%</span></div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${bar as string}`} style={{ width: `${val}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-navy-50 px-3 py-2 text-[11px] leading-relaxed text-navy-700">AI hanya merekomendasikan kandidat — petugas hotel memverifikasi kepemilikan sebelum klaim disetujui.</p>
            </div>
            <div className="glass absolute -bottom-5 left-2 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-white animate-float">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500 text-navy-950"><Camera className="h-4 w-4" /></span>
              <span><span className="block text-xs font-semibold">Foto + deskripsi</span><span className="block text-[10px] text-navy-100">Satu skor gabungan</span></span>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — hanya 3 langkah inti */}
      <section className="relative isolate overflow-hidden bg-navy-950 py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-500/50 to-transparent" />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">Sesederhana itu</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">Lapor. Dicocokkan AI. Diambil kembali.</h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.title} className="glass rounded-2xl p-5 transition hover:bg-white/15">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950">{s.icon}</span>
                <h3 className="mt-4 font-semibold text-white">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-navy-100/85">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-wide text-navy-200">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-gold-400" /> RLS &amp; private storage</span>
            <span className="inline-flex items-center gap-1.5"><Globe2 className="h-4 w-4 text-gold-400" /> Lintas properti</span>
            <span className="inline-flex items-center gap-1.5"><BellRing className="h-4 w-4 text-gold-400" /> Notifikasi status</span>
          </div>
        </div>
      </section>

      {/* PROPERTIES */}
      <section className="bg-canvas py-16 text-ink sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-700">Cakupan prototipe</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-navy-900 sm:text-4xl">Enam properti. Empat negara.</h2>
            </div>
            <p className="max-w-md text-sm text-slate-500">Barang yang hilang di satu properti dapat ditemukan di properti lain dalam jaringan — data tamu tetap terlindungi.</p>
          </div>
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROPERTIES.map((p) => (
              <article key={p.code} className="group relative h-52 overflow-hidden rounded-2xl bg-navy-900 shadow-card transition duration-500 hover:shadow-lifted">
                <PropertyImage code={p.code} city={p.city} country={p.country} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-200 backdrop-blur"><MapPin className="h-3 w-3" /> {p.city}, {p.country}</span>
                  <h3 className="mt-2 font-display text-xl font-semibold">{p.name}</h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative isolate overflow-hidden bg-navy-950 py-16 text-center text-white sm:py-20">
        <img src="/images/hero-hotel-night.jpg" alt="" aria-hidden loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 via-navy-950/80 to-navy-950/60" />
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">Kehilangan sesuatu? Mari bantu kembalikan.</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-navy-100">Buat akun guest untuk melapor, atau masuk dengan akun demo untuk melihat alur lengkapnya.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-7 py-3.5 text-sm font-semibold text-navy-950 shadow-xl shadow-gold-500/30 transition hover:from-gold-300 hover:to-gold-400">
              Create guest account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-semibold backdrop-blur transition hover:bg-white/20">Sign in</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-navy-950 py-7 text-center text-xs text-navy-300">
        <p className="mx-auto max-w-3xl px-5 leading-relaxed">
          Marriott International – AI Lost &amp; Found Matching System · Academic prototype for UAS AI dalam Bisnis. Independently developed; not an official Marriott International system. All data are simulated.
        </p>
      </footer>
    </div>
  );
}
