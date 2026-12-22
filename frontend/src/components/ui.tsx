import { forwardRef, useEffect, useMemo, useRef } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, ImagePlus, Inbox, Loader2, X } from 'lucide-react';
import { cn } from '../lib/format';
import type { BadgeTone } from '../lib/format';

/* ---------------------------------- Button --------------------------------- */
type ButtonVariant = 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' | 'subtle';
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-gradient-to-b from-navy-800 to-navy-900 text-white hover:from-navy-700 hover:to-navy-900 shadow-sm btn-glow-navy disabled:from-navy-300 disabled:to-navy-300 disabled:shadow-none',
  gold: 'bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 bg-[length:200%_100%] bg-left text-navy-950 hover:bg-right shadow-sm btn-glow-gold font-semibold disabled:from-gold-200 disabled:via-gold-200 disabled:to-gold-200 disabled:shadow-none',
  outline: 'border border-slate-300 bg-white text-navy-900 hover:bg-slate-50 hover:border-gold-400',
  ghost: 'text-navy-800 hover:bg-navy-50',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm disabled:bg-red-300',
  subtle: 'bg-navy-50 text-navy-900 hover:bg-navy-100',
};
const buttonSizes = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-sm gap-2' };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-medium transition-all duration-300 focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100',
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

/* ---------------------------------- Form ----------------------------------- */
interface FieldProps {
  label?: string;
  htmlFor?: string;
  error?: string | null;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}
export function Field({ label, htmlFor, error, hint, required, children, className }: FieldProps) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label-base">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600" role="alert">
          <AlertTriangle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return <input ref={ref} className={cn('input-base', invalid && 'border-red-400 focus:border-red-500 focus:ring-red-500/20', className)} {...rest} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...rest }, ref) {
    return (
      <select ref={ref} className={cn('input-base appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9', invalid && 'border-red-400', className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")" }}
        {...rest}>
        {children}
      </select>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, rows = 4, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} className={cn('input-base resize-y', invalid && 'border-red-400', className)} {...rest} />;
  },
);

/* ---------------------------------- Card ----------------------------------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('card-base', className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-shimmer rounded-lg', className)} />;
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="card-base space-y-4 p-5" aria-hidden>
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4', className)}>
      <div>
        <h3 className="text-base font-semibold text-navy-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- Badge ----------------------------------- */
const badgeTones: Record<BadgeTone, string> = {
  navy: 'bg-navy-50 text-navy-800 ring-navy-200',
  gold: 'bg-gold-50 text-gold-800 ring-gold-300',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
};

export function Badge({ tone = 'slate', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', badgeTones[tone], className)}>
      {children}
    </span>
  );
}

/* --------------------------------- Modal ----------------------------------- */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}
const modalSizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  // Simpan onClose terbaru di ref agar effect di bawah hanya berjalan saat `open` berubah.
  // Jika `onClose` (fungsi inline dari parent) masuk dependency, effect jalan ulang setiap
  // render → panelRef.focus() dipanggil terus → input kehilangan fokus tiap satu ketikan.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Pastikan overlay modal selalu mulai dari atas (bila halaman sedang di-scroll saat modal dibuka).
    const overlay = panelRef.current?.parentElement;
    if (overlay) overlay.scrollTop = 0;
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-navy-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cn('max-h-[92vh] w-full overflow-hidden rounded-t-2xl bg-white shadow-lifted outline-none animate-fade-in sm:rounded-2xl', modalSizes[size])}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-navy-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Tutup dialog">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[calc(92vh-9rem)] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------ States & misc ------------------------------ */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-navy-600', className)} />;
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-5" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-12 w-16 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

export function LoadingBlock({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-slate-500">
      <Spinner className="h-6 w-6" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-500">{icon ?? <Inbox className="h-6 w-6" />}</div>
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center" role="alert">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div>
        <h3 className="text-base font-semibold text-navy-900">Terjadi kesalahan</h3>
        <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function Pagination({ page, perPage, total, onChange }: { page: number; perPage: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (total === 0) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
      <span>
        Menampilkan <span className="font-medium text-navy-900">{from}</span>–<span className="font-medium text-navy-900">{to}</span> dari{' '}
        <span className="font-medium text-navy-900">{total}</span> data
      </span>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page <= 1} className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40" aria-label="Halaman sebelumnya">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 text-xs font-medium text-slate-600">
          {page} / {pages}
        </span>
        <button onClick={() => onChange(page + 1)} disabled={page >= pages} className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40" aria-label="Halaman berikutnya">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function StatCard({ label, value, icon, hint, tone = 'navy' }: { label: string; value: ReactNode; icon?: ReactNode; hint?: string; tone?: 'navy' | 'gold' | 'green' | 'amber' | 'red' }) {
  const tones: Record<string, string> = {
    navy: 'from-navy-800 to-navy-600 text-white shadow-navy-900/20',
    gold: 'from-gold-500 to-gold-300 text-navy-950 shadow-gold-500/30',
    green: 'from-emerald-600 to-emerald-400 text-white shadow-emerald-600/20',
    amber: 'from-amber-500 to-amber-300 text-navy-950 shadow-amber-500/25',
    red: 'from-red-600 to-red-400 text-white shadow-red-600/20',
  };
  const bars: Record<string, string> = {
    navy: 'from-navy-800 to-navy-300',
    gold: 'from-gold-500 to-gold-200',
    green: 'from-emerald-600 to-emerald-200',
    amber: 'from-amber-500 to-amber-200',
    red: 'from-red-600 to-red-200',
  };
  return (
    <div className="card-base group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-lifted sm:p-5">
      <div className={cn('absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-80', bars[tone])} />
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gold-100/40 blur-2xl transition group-hover:bg-gold-200/60" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-1.5 font-display text-[28px] font-semibold leading-none tabular-nums text-navy-900">{value}</p>
          {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
        </div>
        {icon && <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg transition group-hover:scale-105', tones[tone])}>{icon}</div>}
      </div>
    </div>
  );
}

export function ScoreBar({ label, value, tone = 'navy' }: { label: string; value: number | null | undefined; tone?: 'navy' | 'gold' | 'green' }) {
  const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, Number(value)));
  const bars: Record<string, string> = { navy: 'bg-navy-700', gold: 'bg-gold-500', green: 'bg-emerald-500' };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-semibold tabular-nums text-navy-900">{value === null || value === undefined ? '—' : `${pct.toFixed(1)}%`}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={cn('h-full rounded-full transition-all duration-500', bars[tone])} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------ Image Upload ------------------------------- */
interface ImageUploadProps {
  file: File | null;
  onChange: (file: File | null) => void;
  existingUrl?: string | null;
  required?: boolean;
  error?: string | null;
  maxMb?: number;
}
export function ImageUpload({ file, onChange, existingUrl, required, error, maxMb = 5 }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Object URL dibuat stabil per file (bukan tiap render) agar preview tidak berkedip saat mengetik.
  const localUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const preview = localUrl || existingUrl || null;
  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);
  const handlePick = (f: File | null) => {
    if (!f) return onChange(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
      onChange(null);
      return;
    }
    if (f.size > maxMb * 1024 * 1024) {
      onChange(null);
      return;
    }
    onChange(f);
  };
  return (
    <div>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handlePick(e.dataTransfer.files?.[0] ?? null);
        }}
        className={cn(
          'relative flex min-h-[150px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-slate-50/60 p-4 text-center transition hover:border-navy-400 hover:bg-navy-50/40',
          error ? 'border-red-300' : 'border-slate-300',
        )}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        aria-label="Pilih gambar untuk diunggah"
      >
        {preview ? (
          <img src={preview} alt="Pratinjau gambar" className="max-h-44 rounded-lg object-contain shadow-sm" />
        ) : (
          <>
            <ImagePlus className="mb-2 h-7 w-7 text-navy-400" />
            <p className="text-sm font-medium text-navy-900">Klik atau seret gambar ke sini</p>
            <p className="mt-1 text-xs text-slate-500">JPEG, PNG, atau WEBP — maksimal {maxMb} MB</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handlePick(e.target.files?.[0] ?? null)}
        />
      </div>
      {file && (
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">
            {file.name} · {(file.size / 1024).toFixed(0)} KB
          </span>
          <button
            type="button"
            className="font-medium text-red-600 hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
          >
            Hapus
          </button>
        </div>
      )}
      {required && <p className="mt-1.5 text-xs text-slate-500">Gambar wajib diunggah.</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 animate-fade-up">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-700">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold text-navy-900 sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
      <dt className="w-44 shrink-0 text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-sm text-navy-900">{children}</dd>
    </div>
  );
}
