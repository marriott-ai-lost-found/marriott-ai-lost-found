import { useState } from 'react';
import { cn } from '../lib/format';

const BY_CODE: Record<string, string> = {
  'MAR-BALI': '/images/city-bali.jpg',
  'MAR-JKT': '/images/city-jakarta.jpg',
  'MAR-SIN': '/images/city-singapore.jpg',
  'MAR-TYO': '/images/city-tokyo.jpg',
  'MAR-SYD': '/images/city-sydney.jpg',
  'MAR-LON': '/images/city-london.jpg',
};
const BY_CITY: Record<string, string> = {
  bali: '/images/city-bali.jpg',
  jakarta: '/images/city-jakarta.jpg',
  singapore: '/images/city-singapore.jpg',
  tokyo: '/images/city-tokyo.jpg',
  sydney: '/images/city-sydney.jpg',
  london: '/images/city-london.jpg',
};
const FALLBACKS = ['/images/hero-lobby.jpg', '/images/hero-resort.jpg', '/images/hero-hotel-night.jpg'];

export function propertyImagePath(code?: string | null, city?: string | null, _country?: string | null): string {
  if (code && BY_CODE[code]) return BY_CODE[code];
  const c = (city || '').trim().toLowerCase();
  if (c && BY_CITY[c]) return BY_CITY[c];
  if (code) {
    const h = Array.from(code).reduce((a, ch) => a + ch.charCodeAt(0), 0);
    return FALLBACKS[h % FALLBACKS.length];
  }
  return '/images/hero-lobby.jpg';
}

interface Props {
  code?: string | null;
  city?: string | null;
  country?: string | null;
  alt?: string;
  className?: string;
}

/** Foto kota/properti untuk kartu & hero. Jika file gambar belum tersedia, tampil gradien navy-gold. */
export default function PropertyImage({ code, city, country, alt, className }: Props) {
  const [failed, setFailed] = useState(false);
  const src = propertyImagePath(code, city, country);
  if (failed) {
    return (
      <div className={cn('flex items-center justify-center bg-gradient-to-br from-navy-900 via-navy-700 to-gold-700 text-xs font-medium text-white/80', className)}>
        {city || country || 'Marriott'}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt || city || country || 'Marriott property'}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
