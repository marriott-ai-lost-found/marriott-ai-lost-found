import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, CheckCircle2, PackagePlus, PackageSearch, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { FoundItem } from '../../types';
import { FOUND_STATUS_LABELS, formatDate, foundStatusTone } from '../../lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, StatCard } from '../../components/ui';
import HeroBanner, { HeroChip } from '../../components/HeroBanner';
import { propertyImagePath } from '../../components/PropertyImage';

interface HkDash {
  stats: { found_items: number; stored_items: number; returned_items: number; this_month: number };
  recent_found_items: FoundItem[];
  property: { id: string; name: string };
}

export default function HkDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<HkDash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<HkDash>('/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingBlock label="Memuat dashboard housekeeping..." />;
  if (error || !data) return <ErrorState message={error || 'Data tidak tersedia'} onRetry={load} />;
  const s = data.stats;

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        image={propertyImagePath(user?.property_code)}
        eyebrow={`Housekeeping · ${user?.property_name ?? 'Properti Anda'}`}
        title="Housekeeping workspace"
        subtitle="Catat barang temuan dengan foto dan deskripsi yang baik, lalu kelola lokasi penyimpanannya agar mudah dikembalikan kepada tamu."
        actions={
          <Link to="/hk/found?new=1">
            <Button variant="gold" icon={<PackagePlus className="h-4 w-4" />}>Record found item</Button>
          </Link>
        }
      >
        <HeroChip label="Found items" value={s.found_items} icon={<PackageSearch className="h-5 w-5" />} />
        <HeroChip label="Stored" value={s.stored_items} icon={<Archive className="h-5 w-5" />} />
        <HeroChip label="Returned" value={s.returned_items} icon={<CheckCircle2 className="h-5 w-5" />} />
      </HeroBanner>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Found items" value={s.found_items} icon={<PackageSearch className="h-5 w-5" />} hint="Total di properti Anda" />
        <StatCard label="Stored" value={s.stored_items} icon={<Archive className="h-5 w-5" />} tone="gold" hint="Tersimpan & belum diklaim" />
        <StatCard label="Returned" value={s.returned_items} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint="Sudah kembali ke tamu" />
        <StatCard label="This month" value={s.this_month} icon={<Sparkles className="h-5 w-5" />} tone="amber" hint="Barang ditemukan bulan ini" />
      </div>

      <Card>
        <CardHeader
          title="Recently recorded items"
          subtitle="5 barang temuan terbaru di properti Anda"
          action={<Link to="/hk/found" className="text-sm font-medium text-navy-700 hover:underline">View all</Link>}
        />
        {data.recent_found_items.length === 0 ? (
          <EmptyState
            icon={<PackageSearch className="h-5 w-5" />}
            title="Belum ada barang temuan"
            description="Catat barang temuan yang Anda temukan di area properti. Foto dan deskripsi yang detail membantu AI mencocokkan dengan laporan tamu."
            action={<Link to="/hk/found?new=1"><Button variant="gold" icon={<PackagePlus className="h-4 w-4" />}>Record found item</Button></Link>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[640px]">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Found date</th>
                  <th>Storage location</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_found_items.map((it) => (
                  <tr key={it.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 overflow-hidden rounded-lg bg-slate-100">
                          {it.image_signed_url ? <img src={it.image_signed_url} alt="" className="h-full w-full object-cover" /> : null}
                        </div>
                        <div>
                          <p className="font-medium text-navy-900">{it.item_name}</p>
                          <p className="font-mono text-xs text-slate-500">{it.item_code} · {it.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm text-slate-600">{formatDate(it.found_date)}</td>
                    <td className="text-sm text-slate-600">{it.storage_location || '—'}</td>
                    <td><Badge tone={foundStatusTone(it.status)}>{FOUND_STATUS_LABELS[it.status] ?? it.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
