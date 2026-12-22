import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  Languages,
  MapPin,
  PackageCheck,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { homeForRole, FullScreenLoader } from '../components/ProtectedRoute';
import PropertyImage from '../components/PropertyImage';

const FEATURES = [
  {
    image: '/images/hero-lobby.jpg',
    icon: <Camera className="h-5 w-5" />,
    title: 'AI that sees the item — in any language',
    text: 'CLIP vision embeddings compare photos while multilingual Sentence Transformers understand Indonesian, English, and more. One weighted score, ranked candidates.',
    tag: 'Computer Vision + NLP',
  },
  {
    image: '/images/hero-suite.jpg',
    icon: <Globe2 className="h-5 w-5" />,
    title: 'One network. Every property.',
    text: 'An item lost in Bali can be matched with something found in Jakarta, Singapore, Tokyo, Sydney, or London — without exposing guest data across properties.',
    tag: 'Cross-property matching',
  },
  {
    image: '/images/hero-dining.jpg',
    icon: <ShieldCheck className="h-5 w-5" />,
    title: 'Human verification, tracked to handover',
    text: 'AI only recommends. Property admins verify candidates and claims, then guide the return from preparation to collection, shipping, and closure.',
    tag: 'Human-in-the-loop',
  },
];

const STEPS = [
  { icon: <ClipboardCheck className="h-5 w-5" />, title: 'Guest reports', text: 'Describe the item, add where and when it was lost, and upload a photo.' },
  { icon: <ScanSearch className="h-5 w-5" />, title: 'AI matches', text: 'Visual and text similarity are combined and ranked against found items across the network.' },
  { icon: <UserRoundCheck className="h-5 w-5" />, title: 'Staff review', text: 'A property admin approves or rejects each candidate before any claim can be made.' },
  { icon: <PackageCheck className="h-5 w-5" />, title: 'Claim & return', text: 'The guest submits proof of ownership; the team prepares pickup or shipping.' },
  { icon: <BellRing className="h-5 w-5" />, title: 'Tracked to closed', text: 'Every status change is notifiable and recorded in the audit trail.' },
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
        <img src="/images/hero-resort.jpg" alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover animate-kenburns" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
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
          <nav className="hidden items-center gap-7 text-sm text-navy-100 md:flex">
            <a href="#how" className="transition hover:text-gold-300">How it works</a>
            <a href="#features" className="transition hover:text-gold-300">AI matching</a>
            <a href="#properties" className="transition hover:text-gold-300">Properties</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/20">Sign in</Link>
            <Link to="/register" className="hidden rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 shadow-lg shadow-gold-500/30 transition hover:from-gold-300 hover:to-gold-400 sm:inline-flex">Get started</Link>
          </div>
        </header>

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-20 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:pb-28">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Marriott International · AI Lost &amp; Found
            </p>
            <h1 className="mt-5 font-display text-[42px] font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[68px]">
              Every lost item has a <span className="text-gradient-gold italic">way home.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-navy-100 sm:text-lg">
              A luxury-hospitality lost &amp; found workspace that pairs CLIP vision and multilingual AI matching with human verification — from the first report to the final handover.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-6 py-3.5 text-sm font-semibold text-navy-950 shadow-xl shadow-gold-500/30 transition hover:from-gold-300 hover:to-gold-400">
                Report a lost item <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">
                Staff &amp; guest sign in
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-xs text-navy-100/90">
              {['CLIP visual similarity', 'Multilingual text matching', 'Cross-property search', 'Human-verified claims'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-gold-400" /> {t}</span>
              ))}
            </div>
          </div>

          {/* Floating match preview */}
          <div className="relative hidden lg:block">
            <div className="absolute -left-10 -top-8 h-40 w-40 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="glass-card relative ml-auto w-[380px] overflow-hidden p-5 text-navy-900 animate-float-slow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-700">Illustrative AI match</p>
                  <p className="mt-0.5 text-sm font-semibold text-navy-900">Backpack · Bali → Jakarta</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">Medium match</span>
              </div>
              <div className="mt-4 flex gap-3">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-navy-100">
                  <img src="/images/hero-suite.jpg" alt="" className="h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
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
              <p className="mt-4 rounded-xl bg-navy-50 px-3 py-2 text-[11px] leading-relaxed text-navy-700">
                AI recommends candidates — a property admin confirms ownership before any claim is approved.
              </p>
            </div>
            <div className="glass absolute -bottom-6 left-2 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-white animate-float">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500 text-navy-950"><Languages className="h-4 w-4" /></span>
              <span><span className="block text-xs font-semibold">Bahasa ↔ English</span><span className="block text-[10px] text-navy-100">Semantic, not keyword</span></span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="relative bg-canvas py-20 text-ink sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-700">Why it feels effortless</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-navy-900 sm:text-4xl">Hospitality-grade lost &amp; found, powered by AI</h2>
            <div className="gold-rule mx-auto mt-4" />
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="card-base group overflow-hidden lift">
                <div className="relative h-44 overflow-hidden">
                  <img src={f.image} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = 'hidden')} />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent" />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-navy-950/60 px-3 py-1 text-[11px] font-medium text-gold-200 backdrop-blur">{f.icon} {f.tag}</span>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-xl font-semibold text-navy-900">{f.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{f.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative isolate overflow-hidden bg-navy-950 py-20 sm:py-24">
        <img src="/images/hero-lobby.jpg" alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy-950 via-navy-950/85 to-navy-950" />
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">From report to reunion</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">One clear journey, five guided steps</h2>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <div key={s.title} className="glass relative rounded-2xl p-5 transition hover:bg-white/15">
                <span className="absolute -top-3 right-4 font-display text-4xl font-bold text-gold-400/30">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950">{s.icon}</span>
                <h3 className="mt-4 font-semibold text-white">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-navy-100/85">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROPERTIES */}
      <section id="properties" className="bg-canvas py-20 text-ink sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-700">Prototype coverage</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-navy-900 sm:text-4xl">Six properties. Four countries. One network.</h2>
            </div>
            <p className="max-w-md text-sm text-slate-500">Simulated Marriott properties across Asia, Australia and Europe demonstrate cross-property matching with property-scoped access.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROPERTIES.map((p) => (
              <article key={p.code} className="group relative h-56 overflow-hidden rounded-2xl bg-navy-900 shadow-card transition duration-500 hover:shadow-lifted">
                <PropertyImage code={p.code} city={p.city} country={p.country} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-200 backdrop-blur"><MapPin className="h-3 w-3" /> {p.city}, {p.country}</span>
                  <h3 className="mt-2 font-display text-xl font-semibold">{p.name}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-navy-100/80">{p.code}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-14 grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:grid-cols-3 sm:p-8">
            {[
              { icon: <Building2 className="h-5 w-5" />, title: 'Guest', text: 'Report lost items, view AI candidates, claim and track returns.' },
              { icon: <Sparkles className="h-5 w-5" />, title: 'Housekeeping & Admin', text: 'Record found items, review matches, verify claims and manage returns.' },
              { icon: <Globe2 className="h-5 w-5" />, title: 'Global Manager', text: 'Cross-property analytics, reports, property and role management.' },
            ].map((r) => (
              <div key={r.title} className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-300">{r.icon}</span>
                <div>
                  <p className="font-semibold text-navy-900">{r.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative isolate overflow-hidden bg-navy-950 py-20 text-center text-white sm:py-24">
        <img src="/images/hero-hotel-night.jpg" alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 via-navy-950/80 to-navy-950/60" />
        <div className="mx-auto max-w-3xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">Ready when you are</p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-5xl">Lost something? Let AI help bring it back.</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-navy-100 sm:text-base">Create a guest account in seconds, or sign in with a demo role to explore the full workflow.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-7 py-3.5 text-sm font-semibold text-navy-950 shadow-xl shadow-gold-500/30 transition hover:from-gold-300 hover:to-gold-400">
              Create guest account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-semibold backdrop-blur transition hover:bg-white/20">Explore demo roles</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-navy-950 py-8 text-center text-xs text-navy-300">
        <p className="mx-auto max-w-3xl px-5 leading-relaxed">
          Marriott International – AI Lost &amp; Found Matching System · Academic prototype for UAS AI dalam Bisnis. Independently developed; not an official Marriott International system. All property, guest, and item data are simulated.
        </p>
      </footer>
    </div>
  );
}
