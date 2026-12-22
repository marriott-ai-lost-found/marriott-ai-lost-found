import { cn } from '../lib/format';

interface BrandLogoProps {
  /** dark = kotak hitam teks putih (header terang, sesuai marriott.com); light = kotak putih teks gelap. */
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Teks kecil opsional di bawah logo. */
  tagline?: string;
}

const BOX = { sm: 'px-2.5 py-1.5', md: 'px-3 py-2', lg: 'px-4 py-2.5' };
const TOP = { sm: 'text-[5.5px] tracking-[0.24em]', md: 'text-[6.5px] tracking-[0.24em]', lg: 'text-[8px] tracking-[0.26em]' };
const MAIN = { sm: 'text-[11px] tracking-[0.12em]', md: 'text-[13px] tracking-[0.12em]', lg: 'text-[17px] tracking-[0.12em]' };
const BAR = { sm: 'w-3', md: 'w-3.5', lg: 'w-4' };

/**
 * Logo Marriott Bonvoy bergaya situs resmi: kotak hitam dengan wordmark bertumpuk
 * "MARRIOTT" kecil di atas "BONVOY" besar berwarna putih dan aksen garis coral kecil.
 */
export default function BrandLogo({ variant = 'dark', size = 'md', className, tagline }: BrandLogoProps) {
  const dark = variant === 'dark';
  return (
    <span className={cn('inline-flex select-none flex-col items-start leading-none', className)}>
      <span
        role="img"
        aria-label="Marriott Bonvoy"
        className={cn(
          'inline-flex flex-col items-center justify-center rounded-none',
          dark ? 'bg-[#141414] text-white' : 'bg-white text-ink',
          BOX[size],
        )}
      >
        <span className={cn('font-sans font-medium uppercase', dark ? 'text-white/90' : 'text-ink/80', TOP[size])}>Marriott</span>
        <span className={cn('mt-[3px] font-sans font-bold uppercase', dark ? 'text-white' : 'text-ink', MAIN[size])}>Bonvoy</span>
        <span className={cn('mt-[3px] h-[2px] bg-[#FF6B4A]', BAR[size])} aria-hidden />
      </span>
      {tagline && <span className={cn('mt-1.5 block text-[8px] font-bold uppercase tracking-[0.24em]', dark ? 'text-[#707070]' : 'text-white/65')}>{tagline}</span>}
    </span>
  );
}
