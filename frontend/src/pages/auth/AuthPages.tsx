import { useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { homeForRole } from '../../components/ProtectedRoute';
import { Button, Field, Input } from '../../components/ui';
import { Particles } from '../../components/Futuristic';
import { cn } from '../../lib/format';

const FEATURES = [
  { icon: <Camera className="h-5 w-5" />, title: 'AI photo & description matching', text: 'CLIP vision embeddings combined with multilingual sentence transformers.' },
  { icon: <ShieldCheck className="h-5 w-5" />, title: 'Human-in-the-loop verification', text: 'AI recommends; hotel staff verify ownership and manage every claim.' },
  { icon: <Globe2 className="h-5 w-5" />, title: 'Role-based & cross-property', text: 'Secure access for guests, housekeeping, property admins and global managers.' },
];

const DEMO_ACCOUNTS = [
  { label: 'Global Manager', email: 'manager@marriott-demo.test', icon: <Globe2 className="h-4 w-4" /> },
  { label: 'Property Admin', email: 'admin.bali@marriott-demo.test', icon: <Building2 className="h-4 w-4" /> },
  { label: 'Housekeeping', email: 'hk.bali@marriott-demo.test', icon: <Users className="h-4 w-4" /> },
  { label: 'Guest', email: 'guest.ayu@marriott-demo.test', icon: <UserRound className="h-4 w-4" /> },
];

function AuthShell({ children, heading, subheading }: { children: React.ReactNode; heading: string; subheading: string }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-navy-950 text-white">
      <img src="/images/hero-lobby.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover animate-kenburns" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
      <div className="absolute inset-0 hero-shade" />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/25 to-navy-950/70" />
      <div className="pointer-events-none absolute inset-0 hud-grid-dark opacity-45" />
      <div className="aurora-blob aurora-gold -right-24 -top-24 h-96 w-96 opacity-60" />
      <div className="aurora-blob aurora-cyan -bottom-32 -left-24 h-96 w-96 opacity-45" style={{ animationDelay: '-7s' }} />
      <div className="orbit-ring right-[6%] top-[14%] hidden h-64 w-64 lg:block" />
      <div className="orbit-ring reverse right-[10%] top-[20%] hidden h-40 w-40 lg:block" />
      <div className="pointer-events-none absolute inset-0 sweep-host opacity-40" />
      <Particles count={12} />

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-5 sm:px-8 sm:py-6">
        <header className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 font-display text-2xl font-bold text-navy-950 shadow-lg shadow-gold-500/30">M</span>
            <span>
              <span className="block font-display text-xl font-semibold tracking-wide">Marriott</span>
              <span className="block text-[10px] uppercase tracking-[0.24em] text-gold-300">Lost &amp; Found AI Matching</span>
            </span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur transition hover:bg-white/20">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-10">
          <div className="hidden lg:block">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Luxury hospitality · AI matching
            </p>
            <h2 className="mt-6 max-w-xl font-display text-5xl font-semibold leading-[1.08] tracking-tight xl:text-[54px]">
              Reunite guests with what matters <span className="gradient-anim-text italic text-glow-gold">most.</span>
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-navy-100">
              An intelligent lost &amp; found workspace for Marriott properties — from the first report to the final handover.
            </p>
            <div className="mt-9 space-y-4">
              {FEATURES.map((f) => (
                <div key={f.title} className="flex max-w-md items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-md">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950">{f.icon}</div>
                  <div>
                    <p className="text-sm font-semibold text-white">{f.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-navy-100/85">{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 flex gap-3">
              {['/images/hero-resort.jpg', '/images/hero-suite.jpg', '/images/hero-hotel-night.jpg', '/images/hero-lobby.jpg'].map((src, i) => (
                <div key={src} className={cn('h-20 w-20 overflow-hidden rounded-2xl border-2 border-white/20 shadow-lifted', i === 1 && 'h-24 w-24 -translate-y-2')}>
                  <img src={src} alt="" className="h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).parentElement!.style.display = 'none')} />
                </div>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="pointer-events-none absolute -inset-3 -z-10 rounded-[32px] bg-gradient-to-br from-gold-400/25 via-cyan-400/15 to-transparent blur-2xl" />
            <div className="glass-card holo-frame relative p-6 text-ink sm:p-8">
              <div className="mb-6 flex items-center gap-2.5 lg:hidden">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 font-display text-lg font-bold text-gold-400">M</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-700">Marriott · Lost &amp; Found AI</span>
              </div>
              <h1 className="font-display text-3xl font-semibold text-navy-900 sm:text-[34px]">{heading}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{subheading}</p>
              <div className="mt-7">{children}</div>
            </div>
            <p className="mt-4 text-center text-[11px] leading-relaxed text-navy-200/80">
              Academic prototype for UAS AI dalam Bisnis. Independently developed, not an official Marriott International system.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ value, onChange, id, placeholder, invalid, autoComplete }: { value: string; onChange: (v: string) => void; id: string; placeholder?: string; invalid?: boolean; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? '••••••••'}
        invalid={invalid}
        autoComplete={autoComplete}
        className="pr-11"
      />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-navy-700" aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function passwordIssues(pw: string): string[] {
  const issues: string[] = [];
  if (pw.length < 8) issues.push('Minimal 8 karakter');
  if (!/[A-Z]/.test(pw)) issues.push('Mengandung huruf besar');
  if (!/[a-z]/.test(pw)) issues.push('Mengandung huruf kecil');
  if (!/[0-9]/.test(pw)) issues.push('Mengandung angka');
  return issues;
}

export function LoginPage() {
  const { signIn, user, loading: authLoading } = useAuth();
  const location = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);

  if (!authLoading && user) return <Navigate to={location.state?.from || homeForRole(user.role)} replace />;

  const demoLogin = async (demoEmail: string) => {
    setErrors({});
    setDemoBusy(demoEmail);
    try {
      await signIn(demoEmail, 'Marriott#2026');
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Gagal masuk dengan akun demo' });
    } finally {
      setDemoBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) errs.email = 'Masukkan email yang valid';
    if (!password) errs.password = 'Password wajib diisi';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      // Redirect ditangani oleh <Navigate> di atas begitu `user` terisi.
      // Jangan memanggil navigate() manual di sini: bisa balapan dengan Navigate dan
      // mengembalikan pengguna ke dashboard setelah ia berpindah halaman.
      await signIn(email, password);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Gagal masuk' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell heading="Welcome back" subheading="Sign in to access your Lost & Found workspace.">
      <form onSubmit={submit} noValidate className="space-y-5">
        {errors.form && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {errors.form}
          </div>
        )}
        <Field label="Email address" htmlFor="login-email" error={errors.email} required>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" className="pl-10" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!errors.email} />
          </div>
        </Field>
        <Field label="Password" htmlFor="login-password" error={errors.password} required>
          <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" invalid={!!errors.password} />
        </Field>
        <div className="flex items-center justify-between">
          <span />
          <Link to="/forgot-password" className="text-sm font-medium text-navy-700 hover:text-gold-700 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" loading={submitting} className="w-full" icon={!submitting ? <ArrowRight className="h-4 w-4" /> : undefined}>
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
        <p className="text-center text-sm text-slate-500">
          New guest?{' '}
          <Link to="/register" className="font-semibold text-navy-800 hover:text-gold-700 hover:underline">
            Create an account
          </Link>
        </p>

        <div className="pt-1">
          <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> Demo accounts · one click <span className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => demoLogin(d.email)}
                disabled={submitting || demoBusy !== null}
                className="group flex items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-left text-xs font-medium text-navy-800 transition hover:border-gold-400 hover:bg-gold-50 disabled:opacity-60"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700 transition group-hover:bg-gold-500 group-hover:text-navy-950">
                  {demoBusy === d.email ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-navy-700 border-t-transparent" /> : d.icon}
                </span>
                <span className="min-w-0">
                  <span className="block truncate">{d.label}</span>
                  <span className="block truncate text-[10px] font-normal text-slate-400">password: Marriott#2026</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { signUp, user, loading: authLoading } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  if (!authLoading && user) return <Navigate to={homeForRole(user.role)} replace />;
  const issues = passwordIssues(password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (fullName.trim().length < 2) errs.fullName = 'Nama lengkap minimal 2 karakter';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) errs.email = 'Masukkan email yang valid';
    if (issues.length) errs.password = `Password belum memenuhi syarat: ${issues.join(', ')}`;
    if (confirm !== password) errs.confirm = 'Konfirmasi password tidak cocok';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      const res = await signUp(fullName, email, password);
      setDone(res.message);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Gagal mendaftar' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell heading="Create your guest account" subheading="Register to report lost items and track your claims.">
      {done ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-3 text-sm leading-relaxed text-emerald-900">{done}</p>
          <Link to="/login" className="mt-5 inline-flex">
            <Button variant="primary">Back to sign in</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {errors.form && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {errors.form}
            </div>
          )}
          <Field label="Full name" htmlFor="reg-name" error={errors.fullName} required>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input id="reg-name" placeholder="e.g. Ayu Wijaya" className="pl-10" value={fullName} onChange={(e) => setFullName(e.target.value)} invalid={!!errors.fullName} autoComplete="name" />
            </div>
          </Field>
          <Field label="Email address" htmlFor="reg-email" error={errors.email} required>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input id="reg-email" type="email" placeholder="you@example.com" className="pl-10" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!errors.email} autoComplete="email" />
            </div>
          </Field>
          <Field label="Password" htmlFor="reg-password" error={errors.password} required>
            <PasswordInput id="reg-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!errors.password} />
          </Field>
          {password && (
            <ul className="grid grid-cols-2 gap-1.5 text-xs">
              {['Minimal 8 karakter', 'Mengandung huruf besar', 'Mengandung huruf kecil', 'Mengandung angka'].map((rule) => {
                const ok = !issues.includes(rule);
                return (
                  <li key={rule} className={cn('flex items-center gap-1.5', ok ? 'text-emerald-600' : 'text-slate-400')}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> {rule}
                  </li>
                );
              })}
            </ul>
          )}
          <Field label="Confirm password" htmlFor="reg-confirm" error={errors.confirm} required>
            <PasswordInput id="reg-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" invalid={!!errors.confirm} />
          </Field>
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
          <p className="text-center text-xs text-slate-500">Akun baru selalu terdaftar sebagai Guest. Role staf hanya diberikan oleh Global Manager.</p>
          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-navy-800 hover:text-gold-700 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Masukkan email yang valid');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim email reset');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell heading="Reset your password" subheading="Kami akan mengirim tautan pemulihan ke email Anda.">
      {sent ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm leading-relaxed text-emerald-900">
          Jika email <span className="font-semibold">{email}</span> terdaftar, tautan reset password telah dikirim. Buka tautan tersebut untuk membuat password baru.
          <div className="mt-4">
            <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-navy-800 hover:underline">
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}
          <Field label="Email address" htmlFor="fp-email" required>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input id="fp-email" type="email" className="pl-10" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
          </Field>
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Send reset link
          </Button>
          <p className="text-center text-sm">
            <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-navy-700 hover:underline">
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { updatePassword, session, loading } = useAuth();
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const issues = passwordIssues(password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (issues.length) return setError(`Password belum memenuhi syarat: ${issues.join(', ')}`);
    if (password !== confirm) return setError('Konfirmasi password tidak cocok');
    setError(null);
    setSubmitting(true);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui password');
    } finally {
      setSubmitting(false);
    }
  };

  const linkError = params.get('error_description');
  return (
    <AuthShell heading="Choose a new password" subheading="Masukkan password baru untuk akun Anda.">
      {done ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm text-emerald-900">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-600" />
          Password berhasil diperbarui.
          <div className="mt-4">
            <Link to="/login">
              <Button>Sign in</Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {(error || linkError) && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error || 'Tautan reset tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.'}
            </div>
          )}
          {!session && !loading && !linkError && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Sesi pemulihan tidak ditemukan. Buka halaman ini melalui tautan dari email reset password.</p>
          )}
          <Field label="New password" htmlFor="rp-password" required>
            <PasswordInput id="rp-password" value={password} onChange={setPassword} autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password" htmlFor="rp-confirm" required>
            <PasswordInput id="rp-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </Field>
          <Button type="submit" size="lg" loading={submitting} className="w-full" icon={<Lock className="h-4 w-4" />}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
