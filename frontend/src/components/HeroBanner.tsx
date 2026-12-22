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

/** Hero banner bergaya Marriott + lapisan sinematik halus: kenburns, scrim ink, aurora coral tipis. */
export default function HeroBanner({ image = '/images/hero-resort.jpg', eyebrow, title, subtitle, actions, children, className, size = 'md', imageClassName }: HeroBannerProps) {
  const heights = { sm: 'min-h-[172px]', md: 'min-h-[226px] sm:min-h-[256px]', lg: 'min-h-[380px] sm:min-h-[460px]' };
  return (
    <section className={cn('relative isolate overflow-hidden rounded-2xl bg-[#101010] text-white', heights[size], className)}>
      <div className="absolute inset-0 -z-20 bg-[#101010]" />
      <div className="absolute inset-0 -z-20 overflow-hidden">
        <img
          src={image}
          alt=""
          aria-hidden
          className={cn('kenburns h-full w-full object-cover', imageClassName)}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>
      <div className="absolute inset-0 -z-10 bg-[rgba(16,16,16,0.52)]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-black/5 to-black/20" />
      <div className="aurora-coral -z-10 -right-16 -top-24 h-64 w-64 opacity-50" />
      <div className="lux-line absolute inset-x-0 bottom-0 z-10 opacity-60" />

      <div className={cn('relative flex h-full flex-col justify-between gap-6 p-6 sm:p-8', size === 'lg' && 'sm:p-10')}>
        <div className="max-w-3xl">
          {eyebrow && (
            <p className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1.3px] text-white/85">
              <span className="relative flex h-1.5 w-1.5">
                <span className="ring-pulse absolute inline-flex h-full w-full rounded-full bg-[#FF8D6B]" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FF8D6B]" />
              </span>
              {eyebrow}
            </p>
          )}
          <h1 className={cn('font-sans font-bold leading-[1.08] tracking-[-0.02em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.35)]', size === 'lg' ? 'text-3xl sm:text-[44px]' : 'text-2xl sm:text-[32px]')}>{title}</h1>
          {subtitle && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-[15px]">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">{children}</div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

/** Chip kaca untuk ditampilkan di atas hero. */
export function HeroChip({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
  return (
    <div className="glass-ink flex items-center gap-2.5 rounded-xl px-3.5 py-2 transition-transform duration-300 hover:-translate-y-0.5">
      {icon && <span className="text-[#FFB59F]">{icon}</span>}
      <span className="leading-tight">
        <span className="block text-[17px] font-bold tabular-nums text-white">{value}</span>
        <span className="block text-[10px] font-bold uppercase tracking-[1.1px] text-white/70">{label}</span>
      </span>
    </div>
  );
}
