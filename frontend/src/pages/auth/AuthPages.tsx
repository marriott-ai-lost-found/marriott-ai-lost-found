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
  User as UserIcon,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { homeForRole } from '../../components/ProtectedRoute';
import { Button, Field, Input } from '../../components/ui';
import BrandLogo from '../../components/BrandLogo';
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
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <header className="sticky top-0 z-30 border-b border-[#EEEEEE] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center" aria-label="Marriott Bonvoy — ke beranda">
            <BrandLogo variant="dark" size="md" tagline="Lost & Found AI" />
          </Link>
          <Link to="/" className="btn-sheen btn-sheen-outline inline-flex h-10 items-center gap-1.5 rounded-full border border-[#1C1C1C] px-4 text-xs font-bold text-ink transition-all duration-300 hover:bg-[#1C1C1C] hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1280px] flex-1 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-[#101010] text-white lg:block">
          <img
            src="/images/hero-lobby.jpg"
            alt=""
            aria-hidden
            className="kenburns absolute inset-0 h-full w-full object-cover"
            onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
          />
          <div className="absolute inset-0 bg-[rgba(16,16,16,0.56)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-black/25" />
          <div className="aurora-coral right-[-15%] top-[-10%] h-[360px] w-[360px] opacity-60" />
          <div className="aurora-champagne bottom-[-18%] left-[-10%] h-[320px] w-[320px] opacity-40" />
          <div className="relative flex h-full flex-col justify-end p-12 xl:p-16">
            <p className="flex animate-[fade-slide-up_0.8s_cubic-bezier(0.22,0.61,0.36,1)_both] items-center gap-2.5 text-[12px] font-bold uppercase tracking-[1.5px] text-white/85">
              <span className="relative flex h-2 w-2">
                <span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF8D6B]" />
              </span>
              Luxury hospitality · AI matching
            </p>
            <h2 className="mt-4 max-w-xl animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.12s_both] text-[40px] font-bold leading-[1.06] tracking-[-0.025em] xl:text-[48px]">
              Reunite guests with what <span className="shimmer-text">matters most.</span>
            </h2>
            <p className="mt-4 max-w-lg animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_0.24s_both] text-[15px] leading-relaxed text-white/80">
              An intelligent lost &amp; found workspace for Marriott properties, from the first report to the final handover.
            </p>
            <ul className="mt-9 max-w-md space-y-4">
              {FEATURES.map((f, i) => (
                <li key={f.title} className="group flex animate-[fade-slide-up_0.9s_cubic-bezier(0.22,0.61,0.36,1)_both] items-start gap-3.5" style={{ animationDelay: `${0.34 + i * 0.1}s` }}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#FFB59F] transition-all duration-500 group-hover:border-[#FF8D6B]/70 group-hover:bg-[#FF8D6B]/15">{f.icon}</span>
                  <div>
                    <p className="text-sm font-bold text-white">{f.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/70">{f.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="lux-line absolute inset-x-0 bottom-0 opacity-60" />
        </section>

        <section className="relative flex items-center justify-center overflow-hidden px-5 py-10 sm:px-10 lg:py-16">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,141,107,0.13),transparent_65%)] blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,214,170,0.16),transparent_65%)] blur-2xl" />
          <div className="relative w-full max-w-[420px] animate-[fade-slide-up_0.7s_cubic-bezier(0.22,0.61,0.36,1)_both]">
            <h1 className="text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-ink sm:text-[36px]">{heading}</h1>
            <div className="lux-line mt-4 w-16" />
            <p className="mt-3 text-sm leading-relaxed text-[#707070]">{subheading}</p>
            <div className="mt-8">{children}</div>
            <p className="mt-6 text-center text-[11px] leading-relaxed text-[#8A8A8A]">
              Academic prototype for UAS AI dalam Bisnis. Independently developed, not an official Marriott International system.
            </p>
          </div>
        </section>
      </main>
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
          <Link to="/forgot-password" className="text-sm font-semibold text-ink hover:underline underline-offset-4">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" loading={submitting} className="w-full" icon={!submitting ? <ArrowRight className="h-4 w-4" /> : undefined}>
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
        <p className="text-center text-sm text-slate-500">
          New guest?{' '}
          <Link to="/register" className="font-semibold text-ink hover:underline underline-offset-4">
            Create an account
          </Link>
        </p>

        <div className="pt-1">
          <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[1.2px] text-[#8A8A8A]">
            <span className="h-px flex-1 bg-[#E5E5E5]" /> Demo accounts · one click <span className="h-px flex-1 bg-[#E5E5E5]" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => demoLogin(d.email)}
                disabled={submitting || demoBusy !== null}
                className="group flex items-center gap-2.5 rounded-[14px] border border-[#DCDCDC] bg-white px-3 py-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF8D6B] hover:shadow-[0_14px_30px_-18px_rgba(28,28,28,0.4)] disabled:opacity-60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2F2F2] text-ink transition-colors duration-300 group-hover:bg-[#1C1C1C] group-hover:text-[#FFB59F]">
                  {demoBusy === d.email ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-ink border-t-transparent" /> : d.icon}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-bold text-ink">{d.label}</span>
                  <span className="block truncate text-[10px] font-normal text-[#707070]">password: Marriott#2026</span>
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
        <div className="rounded-2xl border border-[#BFE3CD] bg-[#EAF6EF] p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#1F8A55]" />
          <p className="mt-3 text-sm leading-relaxed text-[#174A30]">{done}</p>
          <Link to="/login" className="mt-5 inline-flex">
            <Button variant="primary">Back to sign in</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {errors.form && (
            <div className="rounded-[14px] border border-[#F5C2C7] bg-[#FDF2F2] px-4 py-3 text-sm text-[#A0101F]" role="alert">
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
            <Link to="/login" className="font-semibold text-ink hover:underline underline-offset-4">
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
        <div className="rounded-2xl border border-[#BFE3CD] bg-[#EAF6EF] p-6 text-sm leading-relaxed text-[#174A30]">
          Jika email <span className="font-semibold">{email}</span> terdaftar, tautan reset password telah dikirim. Buka tautan tersebut untuk membuat password baru.
          <div className="mt-4">
            <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline underline-offset-4">
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          {error && (
            <div className="rounded-[14px] border border-[#F5C2C7] bg-[#FDF2F2] px-4 py-3 text-sm text-[#A0101F]" role="alert">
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
            <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline underline-offset-4">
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
        <div className="rounded-2xl border border-[#BFE3CD] bg-[#EAF6EF] p-6 text-center text-sm text-[#174A30]">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#1F8A55]" />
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
            <div className="rounded-[14px] border border-[#F5C2C7] bg-[#FDF2F2] px-4 py-3 text-sm text-[#A0101F]" role="alert">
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
