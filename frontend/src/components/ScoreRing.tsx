import type { CSSProperties } from 'react';
import { cn } from '../lib/format';

interface ScoreRingProps {
  /** Nilai 0–100. */
  value: number;
  color?: string;
  size?: number;
  stroke?: number;
  className?: string;
  /** Warna latar lingkaran tengah dan warna teks (inline agar tidak bentrok dengan kelas Tailwind). */
  centerBg?: string;
  textColor?: string;
  textSize?: number;
  /** Format teks di tengah ring; bawaan `{bulat}%`. */
  label?: string;
  trackColor?: string;
}

/** Ring skor dengan animasi gambar garis saat mount (stroke-dashoffset). */
export default function ScoreRing({
  value,
  color = '#FF8D6B',
  size = 56,
  stroke = 5,
  className,
  centerBg = '#FFFFFF',
  textColor = '#1C1C1C',
  textSize = 12,
  label,
  trackColor = 'rgba(255,255,255,0.3)',
}: ScoreRingProps) {
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const off = circ * (1 - pct / 100);
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center rounded-full', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          className="score-ring-arc"
          style={{ '--circ': `${circ}`, '--off': `${off}`, strokeDashoffset: off } as CSSProperties}
        />
      </svg>
      <span
        className="absolute flex items-center justify-center rounded-full font-bold tabular-nums"
        style={{ inset: stroke + 1, backgroundColor: centerBg, color: textColor, fontSize: textSize }}
      >
        {label ?? `${Math.round(pct)}%`}
      </span>
    </span>
  );
}
