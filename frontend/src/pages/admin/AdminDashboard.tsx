import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardCheck, ClipboardList, Clock, Package, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { Claim, MatchResult } from '../../types';
import { formatDate, formatPercent, matchLevelTone, MATCH_LEVEL_LABELS, timeAgo } from '../../lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, StatCard } from '../../components/ui';
import HeroBanner, { HeroChip } from '../../components/HeroBanner';
import { propertyImagePath } from '../../components/PropertyImage';

interface AdminDash {
  stats: { lost_reports: number; found_items: number; pending_matches: number; pending_claims: number; active_returns: number; approved_claims: number };
  pending_matches: MatchResult[];
  pending_claims: Claim[];
  property: { id: string; name: string };
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<AdminDash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<AdminDash>('/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingBlock label="Memuat dashboard admin..." />;
  if (error || !data) return <ErrorState message={error || 'Data tidak tersedia'} onRetry={load} />;
  const s = data.stats;

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        image={propertyImagePath(user?.property_code)}
        eyebrow={`Lost & Found Admin · ${user?.property_name ?? 'Properti Anda'}`}
        title="Property operations"
        subtitle="Tinjau kandidat AI matching, verifikasi klaim tamu dengan teliti, dan kelola pengembalian barang hingga tuntas."
        actions={
          <>
            <Link to="/admin/matches"><Button variant="outline" className="border-white/25 bg-white/10 text-white hover:border-gold-300 hover:bg-white/20 hover:text-white" icon={<Sparkles className="h-4 w-4" />}>AI matches</Button></Link>
            <Link to="/admin/claims"><Button variant="gold" icon={<ClipboardCheck className="h-4 w-4" />}>Review claims</Button></Link>
          </>
        }
      >
        <HeroChip label="Pending matches" value={s.pending_matches} icon={<Sparkles className="h-5 w-5" />} />
        <HeroChip label="Pending claims" value={s.pending_claims} icon={<Clock className="h-5 w-5" />} />
        <HeroChip label="Active returns" value={s.active_returns} icon={<Package className="h-5 w-5" />} />
      </HeroBanner>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Lost reports" value={s.lost_reports} icon={<ClipboardList className="h-5 w-5" />} hint="Properti Anda" />
        <StatCard label="Found items" value={s.found_items} icon={<Package className="h-5 w-5" />} hint="Tercatat di properti" />
        <StatCard label="Pending matches" value={s.pending_matches} icon={<Sparkles className="h-5 w-5" />} tone="gold" hint="Menunggu tinjauan" />
        <StatCard label="Pending claims" value={s.pending_claims} icon={<Clock className="h-5 w-5" />} tone="amber" hint="Menunggu verifikasi" />
        <StatCard label="Active returns" value={s.active_returns} icon={<Package className="h-5 w-5" />} tone="green" hint="Sedang diproses" />
        <StatCard label="Approved claims" value={s.approved_claims} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint="Sepanjang waktu" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="AI matches awaiting review"
            subtitle="Setujui kandidat agar tamu dapat mengajukan klaim"
            action={<Link to="/admin/matches" className="text-sm font-medium text-navy-700 hover:underline">View all</Link>}
          />
          {data.pending_matches.length === 0 ? (
            <EmptyState icon={<Sparkles className="h-5 w-5" />} title="Tidak ada kandidat menunggu" description="Semua hasil AI matching sudah ditinjau." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.pending_matches.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {m.found_image_url ? <img src={m.found_image_url} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-navy-900">{m.lost_item_name} <span className="font-normal text-slate-400">→</span> {m.found_item_name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      <span className="font-mono">{m.report_code}</span> · <span className="font-mono">{m.item_code}</span> · {timeAgo(m.created_at)}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-sm font-semibold tabular-nums text-navy-900">{formatPercent(m.combined_similarity, 0)}</p>
                    <Badge tone={matchLevelTone(m.match_level)}>{MATCH_LEVEL_LABELS[m.match_level]}</Badge>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => navigate(`/admin/reports/${m.lost_report_id}`)}>Review</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Claims awaiting verification"
            subtitle="Verifikasi kepemilikan sebelum barang dikembalikan"
            action={<Link to="/admin/claims" className="text-sm font-medium text-navy-700 hover:underline">View all</Link>}
          />
          {data.pending_claims.length === 0 ? (
            <EmptyState icon={<ClipboardCheck className="h-5 w-5" />} title="Tidak ada klaim menunggu" description="Klaim baru dari tamu akan muncul di sini." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.pending_claims.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-navy-900">{c.found_item_name} <span className="font-mono text-xs font-normal text-slate-400">({c.item_code})</span></p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">Guest: {c.guest_name} · Report {c.report_code} · {formatDate(c.created_at)}</p>
                  </div>
                  <Link to="/admin/claims"><Button size="sm" variant="gold" icon={<ArrowRight className="h-3.5 w-3.5" />}>Verify</Button></Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
