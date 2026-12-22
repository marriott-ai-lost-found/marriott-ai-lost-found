import type { ReactNode } from 'react';
import { cn } from '../lib/format';

interface HeroBannerProps {
  image?: string;
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  imageClassName?: string;
}

/** Hero banner dengan foto latar, gradien navy sinematik, garis emas, dan aksi. */
export default function HeroBanner({ image = '/images/hero-resort.jpg', eyebrow, title, subtitle, actions, children, className, size = 'md', imageClassName }: HeroBannerProps) {
  const heights = { sm: 'min-h-[170px]', md: 'min-h-[230px] sm:min-h-[260px]', lg: 'min-h-[420px] sm:min-h-[520px]' };
  return (
    <section className={cn('relative isolate overflow-hidden rounded-[28px] bg-navy-950 text-white shadow-lifted', heights[size], className)}>
      <div className="absolute inset-0 -z-20 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-700" />
      <div className="absolute inset-0 -z-20 overflow-hidden">
        <img
          src={image}
          alt=""
          aria-hidden
          className={cn('h-full w-full object-cover animate-kenburns', imageClassName)}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>
      <div className="absolute inset-0 -z-10 hero-shade" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(700px_260px_at_88%_10%,rgba(185,151,91,0.35),transparent_65%)]" />
      <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-72 w-72 rounded-full border border-gold-400/20 animate-float-slow" />
      <div className="pointer-events-none absolute right-24 top-10 -z-10 h-28 w-28 rounded-full border border-gold-300/25 animate-float" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-navy-950/80 to-transparent" />

      <div className={cn('relative flex h-full flex-col justify-between gap-6 p-6 sm:p-8', size === 'lg' && 'sm:p-10')}>
        <div className="max-w-3xl">
          {eyebrow && (
            <p className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-400" /> {eyebrow}
            </p>
          )}
          <h1 className={cn('font-display font-semibold leading-[1.1] tracking-tight text-white drop-shadow-sm', size === 'lg' ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-[32px]')}>{title}</h1>
          {subtitle && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-navy-100/90 sm:text-[15px]">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">{children}</div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

/** Chip kaca kecil untuk ditampilkan di atas hero. */
export function HeroChip({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur-md">
      {icon && <span className="text-gold-300">{icon}</span>}
      <span className="leading-tight">
        <span className="block text-lg font-semibold tabular-nums text-white">{value}</span>
        <span className="block text-[11px] uppercase tracking-wide text-navy-100/80">{label}</span>
      </span>
    </div>
  );
}
