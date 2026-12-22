import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../lib/format';

/** Garis progres scroll tipis (coral → champagne) di puncak halaman. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px]">
      <div
        className="h-full origin-left bg-gradient-to-r from-[#FF8D6B] via-[#FFD2B8] to-[#FF8D6B] transition-transform duration-200 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Jeda animasi masuk dalam milidetik. */
  delay?: number;
}

/** Membuka konten dengan fade + slide lembut saat memasuki viewport. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -5% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={cn('reveal', visible && 'is-visible', className)}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

interface MarqueeProps {
  children: ReactNode;
  /** Durasi satu siklus penuh (detik). */
  duration?: number;
  className?: string;
  ariaHidden?: boolean;
}

/** Pita berjalan horizontal (konten diduplikasi otomatis), berhenti saat hover. */
export function Marquee({ children, duration = 38, className, ariaHidden = false }: MarqueeProps) {
  return (
    <div className={cn('marquee mask-fade-x', className)} aria-hidden={ariaHidden || undefined}>
      <div className="marquee-track" style={{ '--marquee-duration': `${duration}s` } as CSSProperties}>
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
