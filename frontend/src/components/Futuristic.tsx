import type { ReactNode } from 'react';
import { cn } from '../lib/format';

const DOTS = [
  { left: '5%', top: '68%', size: 5, color: '#f3d9a4', delay: '0s', dur: '12s' },
  { left: '12%', top: '42%', size: 3, color: '#7dd3fc', delay: '-3s', dur: '14s' },
  { left: '22%', top: '78%', size: 4, color: '#d5bb85', delay: '-6s', dur: '11s' },
  { left: '31%', top: '30%', size: 3, color: '#7dd3fc', delay: '-2s', dur: '15s' },
  { left: '44%', top: '72%', size: 5, color: '#f3d9a4', delay: '-8s', dur: '13s' },
  { left: '55%', top: '38%', size: 3, color: '#7dd3fc', delay: '-5s', dur: '16s' },
  { left: '64%', top: '80%', size: 4, color: '#d5bb85', delay: '-1s', dur: '12s' },
  { left: '72%', top: '28%', size: 4, color: '#7dd3fc', delay: '-7s', dur: '14s' },
  { left: '81%', top: '64%', size: 5, color: '#f3d9a4', delay: '-4s', dur: '11s' },
  { left: '88%', top: '40%', size: 3, color: '#d5bb85', delay: '-9s', dur: '15s' },
  { left: '94%', top: '74%', size: 4, color: '#7dd3fc', delay: '-2.5s', dur: '13s' },
  { left: '38%', top: '58%', size: 2, color: '#f3d9a4', delay: '-10s', dur: '17s' },
];

/** Partikel cahaya kecil yang melayang naik — murni CSS, pointer-events none. */
export function Particles({ count = 10, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {DOTS.slice(0, count).map((d, i) => (
        <span
          key={i}
          className="particle"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            background: d.color,
            boxShadow: `0 0 12px 2px ${d.color}`,
            animationDelay: d.delay,
            animationDuration: d.dur,
          }}
        />
      ))}
    </div>
  );
}

interface TickerItem {
  icon?: ReactNode;
  label: string;
}

/** Pita berjalan (marquee) untuk menampilkan kapabilitas AI — elegan & dinamis. */
export function Ticker({ items, className }: { items: TickerItem[]; className?: string }) {
  const loop = [...items, ...items];
  return (
    <div className={cn('marquee relative overflow-hidden border-y border-white/10 bg-navy-950/70 py-3.5', className)} aria-hidden>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-navy-950 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-navy-950 to-transparent" />
      <div className="marquee-track flex w-max items-center gap-10 px-6">
        {loop.map((it, i) => (
          <span key={i} className="flex items-center gap-2.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.24em] text-navy-100/80">
            <span className="text-gold-300 [&>svg]:h-4 [&>svg]:w-4">{it.icon}</span>
            {it.label}
            <span className="ml-6 h-1 w-1 rounded-full bg-cyan-300/70" />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Ring ornamen berputar (dipakai di loader/hero). */
export function OrbitDecoration({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute', className)}>
      <div className="orbit-ring inset-0" />
      <div className="orbit-ring reverse inset-3" />
    </div>
  );
}
