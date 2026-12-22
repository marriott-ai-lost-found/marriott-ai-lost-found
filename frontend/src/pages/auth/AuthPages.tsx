import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { homeForRole } from '../../components/ProtectedRoute';
import { Button, Field, Input } from '../../components/ui';
import { cn } from '../../lib/format';

const FEATURES = [
  { icon: <Sparkles className="h-5 w-5" />, title: 'AI Photo & Description Matching', text: 'CLIP vision embeddings combined with multilingual sentence transformers.' },
  { icon: <ShieldCheck className="h-5 w-5" />, title: 'Human-in-the-Loop Verification', text: 'AI recommends, hotel staff verify ownership and manage every claim.' },
  { icon: <KeyRound className="h-5 w-5" />, title: 'Role-Based & Cross-Property', text: 'Secure access for guests, housekeeping, property admins and global managers.' },
];

function AuthShell({ children, heading, subheading }: { children: React.ReactNode; heading: string; subheading: string }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white lg:flex xl:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-500/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-navy-500/30 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 font-display text-2xl font-bold text-navy-950">M</div>
            <div>
              <p className="font-display text-xl font-semibold tracking-wide">Marriott</p>
              <p className="text-[11px] uppercase tracking-[0.22em] text-gold-300">Lost &amp; Found AI Matching</p>
            </div>
          </div>
          <h2 className="mt-16 max-w-md font-display text-4xl font-semibold leading-tight xl:text-[42px]">
            Reunite guests with what matters <span className="text-gold-400">most.</span>
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-navy-100">
            An intelligent lost &amp; found workspace for Marriott properties — from the first report to the final handover.
          </p>
        </div>
        <div className="relative space-y-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-gold-400 ring-1 ring-white/10">{f.icon}</div>
              <div>
                <p className="text-sm font-semibold text-white">{f.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-navy-200">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="relative text-[11px] leading-relaxed text-navy-300">
          Academic prototype for UAS AI dalam Bisnis. Independently developed, not an official Marriott International system.
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 font-display text-xl font-bold text-gold-400">M</div>
            <div>
              <p className="font-display text-lg font-semibold text-navy-900">Marriott</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-gold-700">Lost &amp; Found AI Matching</p>
            </div>
          </div>
          <h1 className="font-display text-3xl font-semibold text-navy-900">{heading}</h1>
          <p className="mt-2 text-sm text-slate-500">{subheading}</p>
          <div className="mt-8">{children}</div>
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

  if (!authLoading && user) return <Navigate to={location.state?.from || homeForRole(user.role)} replace />;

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
