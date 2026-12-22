import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Search, Sparkles, Tag } from 'lucide-react';
import { api } from '../../lib/api';
import type { FoundCatalogItem, Paged } from '../../types';
import { CATEGORIES, formatDate, FOUND_STATUS_LABELS, foundStatusTone } from '../../lib/format';
import { Badge, Button, Card, EmptyState, ErrorState, Input, PageHeader, Pagination, Select } from '../../components/ui';
import HeroBanner from '../../components/HeroBanner';
import PropertyImage from '../../components/PropertyImage';

const PER_PAGE = 9;

function CatalogSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card-base overflow-hidden" aria-hidden>
          <div className="h-44 animate-pulse bg-[#EEEEEE]" />
          <div className="space-y-2.5 p-4">
            <div className="h-4 w-2/3 animate-pulse rounded bg-[#EEEEEE]" />
            <div className="h-3 w-full animate-pulse rounded bg-[#EEEEEE]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[#EEEEEE]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FoundCatalog({ publicMode = false }: { publicMode?: boolean }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [data, setData] = useState<Paged<FoundCatalogItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState(initialSearch);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const basePath = publicMode ? '/public/found-catalog' : '/found-catalog';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<FoundCatalogItem>>(basePath, { page, per_page: PER_PAGE, search: appliedSearch, category }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat barang temuan');
    } finally {
      setLoading(false);
    }
  }, [basePath, page, appliedSearch, category]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        size="sm"
        image="/images/hero-lobby.jpg"
        eyebrow={publicMode ? 'Katalog Terbuka · Tanpa Akun' : 'Guest Portal · Cari Barang Temuan'}
        title="Search found items"
        subtitle="Lihat barang temuan yang masih tersimpan di seluruh properti. Jika Anda menemukan milik Anda, buat laporan dalam sekali klik — AI akan mencocokkannya dan petugas memverifikasi klaim Anda."
        actions={publicMode ? <Button variant="outline" className="border-white/40 bg-white/5 text-white hover:bg-white/15 hover:text-white" onClick={() => navigate('/report')}>Laporkan barang hilang</Button> : undefined}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
          <Sparkles className="h-4 w-4 text-[#FFB59F]" /> {data ? data.total : '…'} barang temuan tersedia
        </span>
      </HeroBanner>

      <Card className="overflow-hidden">
        <form
          className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari nama barang, warna, merek, deskripsi, properti..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari barang temuan" />
          </div>
          <Select
            value={category}
            onChange={(e) => {
              setPage(1);
              setCategory(e.target.value);
            }}
            className="sm:w-52"
            aria-label="Filter kategori"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Button type="submit" variant="primary" icon={<Search className="h-4 w-4" />}>Search</Button>
        </form>

        <div className="p-4 sm:p-5">
          {loading ? (
            <CatalogSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="Barang temuan tidak ditemukan"
              description={appliedSearch || category ? 'Coba kata kunci lain atau hapus filter kategori. Barang baru dicatat setiap hari oleh housekeeping.' : 'Belum ada barang temuan yang tersimpan saat ini.'}
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((it) => (
                  <article key={it.id} className="lux-card group flex flex-col overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
                    <div className="relative h-48 overflow-hidden bg-[#F2F2F2]">
                      {it.image_signed_url ? (
                        <img src={it.image_signed_url} alt={it.item_name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                      ) : (
                        <PropertyImage code={undefined} city={it.property_city} country={it.property_country} alt="" className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                      )}
                      <span className="pointer-events-none absolute inset-y-0 -left-1/2 z-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[520%]" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <Badge tone="gold"><Tag className="h-3 w-3" /> {it.category}</Badge>
                      </div>
                      <div className="absolute right-3 top-3">
                        <Badge tone={foundStatusTone(it.status)}>{FOUND_STATUS_LABELS[it.status] ?? it.status}</Badge>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                        <p className="font-mono text-[10px] uppercase tracking-[1.2px] text-white/75">{it.item_code}</p>
                        <h3 className="mt-0.5 line-clamp-1 text-[18px] font-bold">{it.item_name}</h3>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <p className="line-clamp-2 text-sm leading-relaxed text-[#555]">{it.description}</p>
                      {it.color || it.brand ? (
                        <p className="text-xs text-[#8A8A8A]">{[it.color, it.brand].filter(Boolean).join(' · ')}</p>
                      ) : null}
                      <div className="mt-auto space-y-1 text-xs text-[#707070]">
                        <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#FF8D6B]" /> {it.property_name}{it.property_city ? `, ${it.property_city}` : ''}{it.property_country ? `, ${it.property_country}` : ''}</p>
                        <p className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-[#FF8D6B]" /> Ditemukan {formatDate(it.found_date)}</p>
                      </div>
                      <Button variant="gold" size="sm" className="mt-1 w-full" icon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => navigate(publicMode ? `/report?from=${it.id}` : `/guest/new?from=${it.id}`)}>
                        Ini barang saya — buat laporan
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
              <Pagination page={data.page} perPage={data.per_page} total={data.total} onChange={setPage} />
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
