import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Building2, CheckCircle2, ClipboardCheck, ClipboardList, Globe2, History, Package, PackageSearch, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { formatNumber, ROLE_LABELS, timeAgo } from '../../lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, StatCard } from '../../components/ui';
import HeroBanner, { HeroChip } from '../../components/HeroBanner';

interface GmDash {
  stats: { lost_reports: number; found_items: number; ai_matches: number; pending_claims: number; approved_claims: number; returned_items: number; properties: number; staff: number };
  recent_audit: Array<{ id: string; action: string; table_name: string; details: Record<string, unknown>; created_at: string; actor_name?: string; actor_role?: string }>;
  country_stats: Array<{ country: string; properties: number; lost_reports: number }>;
}

export default function GlobalDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<GmDash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<GmDash>('/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard global');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingBlock label="Memuat dashboard global..." />;
  if (error || !data) return <ErrorState message={error || 'Data tidak tersedia'} onRetry={load} />;
  const s = data.stats;

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        image="/images/hero-hotel-night.jpg"
        eyebrow="Global Manager · Cross-property overview"
        title="Global operations"
        subtitle={`Selamat datang, ${user?.full_name}. Pantau performa Lost & Found di seluruh properti Marriott dalam cakupan prototipe — dari laporan tamu hingga barang kembali.`}
        actions={
          <>
            <Link to="/gm/reports"><Button variant="outline" className="border-white/25 bg-white/10 text-white hover:border-gold-300 hover:bg-white/20 hover:text-white" icon={<Globe2 className="h-4 w-4" />}>Reports &amp; analytics</Button></Link>
            <Link to="/gm/properties"><Button variant="gold" icon={<Building2 className="h-4 w-4" />}>Manage properties</Button></Link>
          </>
        }
      >
        <HeroChip label="Lost reports" value={formatNumber(s.lost_reports)} icon={<ClipboardList className="h-5 w-5" />} />
        <HeroChip label="Found items" value={formatNumber(s.found_items)} icon={<PackageSearch className="h-5 w-5" />} />
        <HeroChip label="AI matches" value={formatNumber(s.ai_matches)} icon={<Sparkles className="h-5 w-5" />} />
        <HeroChip label="Properties" value={formatNumber(s.properties)} icon={<Building2 className="h-5 w-5" />} />
      </HeroBanner>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total lost reports" value={formatNumber(s.lost_reports)} icon={<ClipboardList className="h-5 w-5" />} hint="Semua properti" />
        <StatCard label="Total found items" value={formatNumber(s.found_items)} icon={<PackageSearch className="h-5 w-5" />} hint="Semua properti" />
        <StatCard label="Total AI matches" value={formatNumber(s.ai_matches)} icon={<Sparkles className="h-5 w-5" />} tone="gold" hint="Kandidat tersimpan" />
        <StatCard label="Returned items" value={formatNumber(s.returned_items)} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint="Sudah kembali ke tamu" />
        <StatCard label="Pending claims" value={formatNumber(s.pending_claims)} icon={<ClipboardCheck className="h-5 w-5" />} tone="amber" hint="Menunggu verifikasi" />
        <StatCard label="Approved claims" value={formatNumber(s.approved_claims)} icon={<Package className="h-5 w-5" />} tone="green" hint="Klaim disetujui" />
        <StatCard label="Properties" value={formatNumber(s.properties)} icon={<Building2 className="h-5 w-5" />} hint="Dalam cakupan prototipe" />
        <StatCard label="Staff accounts" value={formatNumber(s.staff)} icon={<Users className="h-5 w-5" />} tone="gold" hint="Housekeeping & admin" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Reports by country" subtitle="Jumlah laporan kehilangan per negara" action={<Link to="/gm/reports" className="text-sm font-medium text-navy-700 hover:underline">Details</Link>} />
          {data.country_stats.length === 0 ? (
            <EmptyState icon={<Globe2 className="h-5 w-5" />} title="Belum ada data" description="Tambahkan properti dan data laporan untuk melihat statistik." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.country_stats.map((c) => {
                const max = Math.max(...data.country_stats.map((x) => x.lost_reports), 1);
                return (
                  <li key={c.country} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-navy-900">{c.country}</span>
                      <span className="tabular-nums text-slate-600">{c.lost_reports} reports · {c.properties} {c.properties === 1 ? 'property' : 'properties'}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-gradient-to-r from-navy-800 to-gold-500" style={{ width: `${(c.lost_reports / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="Recent system activity" subtitle="Audit log aktivitas terbaru di seluruh properti" action={<Link to="/gm/audit" className="text-sm font-medium text-navy-700 hover:underline">View audit logs</Link>} />
          {data.recent_audit.length === 0 ? (
            <EmptyState icon={<History className="h-5 w-5" />} title="Belum ada aktivitas" description="Aktivitas pengguna dan perubahan data akan tercatat di sini." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recent_audit.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-600"><Activity className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-navy-900"><span className="font-medium">{a.actor_name || 'System'}</span> <span className="text-slate-500">·</span> <span className="font-mono text-xs text-navy-700">{a.action}</span></p>
                    <p className="mt-0.5 text-xs text-slate-500">{a.actor_role ? `${ROLE_LABELS[a.actor_role] ?? a.actor_role} · ` : ''}table {a.table_name} · {timeAgo(a.created_at)}</p>
                  </div>
                  <Badge tone="slate">{a.table_name}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
