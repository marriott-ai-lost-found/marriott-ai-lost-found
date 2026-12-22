import { cn } from '../lib/format';

interface BrandLogoProps {
  /** light = untuk latar gelap (wordmark putih), dark = untuk latar terang (wordmark navy). */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Teks kecil di bawah lockup, mis. "Lost & Found AI". */
  tagline?: string;
}

const WORDMARK_HEIGHT = { sm: 16, md: 22, lg: 30 };
const BONVOY_SIZE = { sm: 'text-[6.5px] tracking-[0.4em]', md: 'text-[8px] tracking-[0.42em]', lg: 'text-[10px] tracking-[0.44em]' };

/**
 * Lockup merek Marriott Bonvoy bergaya situs resmi: wordmark Marriott (SVG vektor)
 * dengan label "BONVOY" uppercase letter-spaced tepat di bawahnya, satu warna.
 */
export default function BrandLogo({ variant = 'light', size = 'md', className, tagline }: BrandLogoProps) {
  const light = variant === 'light';
  return (
    <span className={cn('inline-flex select-none flex-col leading-none', className)}>
      <img
        src={`/images/marriott-wordmark-${light ? 'white' : 'navy'}.svg`}
        alt="Marriott Bonvoy"
        style={{ height: WORDMARK_HEIGHT[size] }}
        className="w-auto self-start"
      />
      <span
        className={cn('mt-[3px] self-start pl-[0.42em] font-sans font-bold uppercase', BONVOY_SIZE[size], light ? 'text-white' : 'text-[#1C1C1C]')}
      >
        Bonvoy
      </span>
      {tagline && (
        <span className={cn('mt-1.5 block self-start text-[8px] font-bold uppercase tracking-[0.24em]', light ? 'text-white/65' : 'text-[#707070]')}>
          {tagline}
        </span>
      )}
    </span>
  );
}
