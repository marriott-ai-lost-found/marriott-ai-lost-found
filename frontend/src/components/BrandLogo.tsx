import { cn } from '../lib/format';

interface BrandLogoProps {
  /** light = untuk latar gelap (wordmark emas), dark = untuk latar terang (wordmark navy). */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Teks kecil di bawah lockup, mis. "Lost & Found AI". */
  tagline?: string;
}

const WORDMARK_HEIGHT = { sm: 18, md: 26, lg: 36 };
const BONVOY_SIZE = { sm: 'text-[7px] tracking-[0.4em]', md: 'text-[9px] tracking-[0.44em]', lg: 'text-[11px] tracking-[0.46em]' };

/**
 * Lockup merek Marriott Bonvoy: wordmark Marriott (SVG vektor emas/navy dari Wikimedia Commons)
 * + label "BONVOY" bergaya letter-spaced dengan garis emas halus.
 */
export default function BrandLogo({ variant = 'light', size = 'md', className, tagline }: BrandLogoProps) {
  const light = variant === 'light';
  return (
    <span className={cn('inline-flex select-none flex-col leading-none', className)}>
      <img
        src={`/images/marriott-wordmark-${light ? 'gold' : 'navy'}.svg`}
        alt="Marriott Bonvoy"
        style={{ height: WORDMARK_HEIGHT[size] }}
        className="w-auto"
      />
      <span className="mt-1 flex items-center gap-1.5">
        <span className={cn('h-px flex-1 bg-gradient-to-r from-transparent', light ? 'via-gold-300/60 to-gold-300/80' : 'via-gold-500/50 to-gold-600/70')} />
        <span className={cn('font-sans font-semibold uppercase', BONVOY_SIZE[size], light ? 'text-gold-200' : 'text-gold-700')} style={{ paddingLeft: '0.44em' }}>
          Bonvoy
        </span>
        <span className={cn('h-px flex-1 bg-gradient-to-l from-transparent', light ? 'via-gold-300/60 to-gold-300/80' : 'via-gold-500/50 to-gold-600/70')} />
      </span>
      {tagline && (
        <span className={cn('mt-1.5 block text-center text-[8px] font-semibold uppercase tracking-[0.3em]', light ? 'text-white/60' : 'text-slate-500')}>{tagline}</span>
      )}
    </span>
  );
}
