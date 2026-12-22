import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Search, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import type { MatchResult, Paged, Property } from '../../types';
import { formatPercent, matchLevelTone, MATCH_LEVEL_LABELS, REVIEW_LABELS, reviewTone, timeAgo } from '../../lib/format';
import { Badge, Button, Card, EmptyState, ErrorState, Input, LoadingBlock, TableSkeleton, Pagination, Select } from '../../components/ui';
import HeroBanner from '../../components/HeroBanner';

const PER_PAGE = 10;

export default function MatchesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<Paged<MatchResult> | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [review, setReview] = useState('');
  const [level, setLevel] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<MatchResult>>('/matches', { page, per_page: PER_PAGE, review_status: review, match_level: level, search: appliedSearch, property_id: propertyFilter }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat hasil matching');
    } finally {
      setLoading(false);
    }
  }, [page, review, level, appliedSearch, propertyFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (user?.role === 'global_manager') api.get<{ items: Property[] }>('/properties').then((d) => setProperties(d.items)).catch(() => undefined);
  }, [user?.role]);

  const decide = async (m: MatchResult, decision: 'approved' | 'rejected') => {
    setBusyId(m.id);
    try {
      await api.patch(`/matches/${m.id}/review`, { review_status: decision });
      toast.push(decision === 'approved' ? 'Kandidat disetujui. Tamu mendapat notifikasi untuk mengajukan klaim.' : 'Kandidat ditolak.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Gagal meninjau kandidat', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        size="sm"
        image="/images/hero-lobby.jpg"
        eyebrow="Lost & Found Admin · Review queue"
        title="AI matching results"
        subtitle="Setujui kandidat yang meyakinkan agar tamu dapat mengajukan klaim, atau tolak yang tidak sesuai. AI hanya merekomendasikan — keputusan tetap oleh petugas."
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setAppliedSearch(search.trim());
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari nama barang atau kode laporan/barang..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari hasil matching" />
          </form>
          {user?.role === 'global_manager' && (
            <Select value={propertyFilter} onChange={(e) => { setPage(1); setPropertyFilter(e.target.value); }} className="xl:w-52" aria-label="Filter properti">
              <option value="">All properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
            </Select>
          )}
          <Select value={level} onChange={(e) => { setPage(1); setLevel(e.target.value); }} className="xl:w-40" aria-label="Filter level">
            <option value="">All levels</option>
            <option value="high">High Match</option>
            <option value="medium">Medium Match</option>
            <option value="low">Low Match</option>
          </Select>
          <Select value={review} onChange={(e) => { setPage(1); setReview(e.target.value); }} className="xl:w-44" aria-label="Filter status review">
            <option value="">All review status</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<Sparkles className="h-5 w-5" />} title="Belum ada hasil matching" description="Jalankan AI matching dari halaman detail laporan kehilangan." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[1040px]">
                <thead>
                  <tr>
                    <th>Lost report → Found item</th>
                    <th>Route</th>
                    <th>Visual</th>
                    <th>Text</th>
                    <th>Combined</th>
                    <th>Review</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {m.found_image_url ? <img src={m.found_image_url} alt="" className="h-full w-full object-cover" /> : null}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-navy-900">{m.lost_item_name} <span className="font-normal text-slate-400">→</span> {m.found_item_name}</p>
                            <p className="mt-0.5 text-xs text-slate-500"><span className="font-mono">{m.report_code}</span> · <span className="font-mono">{m.item_code}</span> · {timeAgo(m.created_at)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-xs text-slate-600">
                        <p className="font-medium text-navy-900">{m.lost_property_name}</p>
                        <p className="text-slate-400">→ {m.found_property_name}, {m.found_country}</p>
                        {m.lost_property_name !== m.found_property_name && <Badge tone="gold" className="mt-1">Cross-property</Badge>}
                      </td>
                      <td className="text-sm tabular-nums text-slate-700">{formatPercent(m.visual_similarity, 1)}</td>
                      <td className="text-sm tabular-nums text-slate-700">{formatPercent(m.text_similarity, 1)}</td>
                      <td>
                        <p className="text-sm font-semibold tabular-nums text-navy-900">{formatPercent(m.combined_similarity, 1)}</p>
                        <Badge tone={matchLevelTone(m.match_level)} className="mt-1">{MATCH_LEVEL_LABELS[m.match_level] ?? m.match_level}</Badge>
                      </td>
                      <td>
                        <Badge tone={reviewTone(m.review_status)}>{REVIEW_LABELS[m.review_status] ?? m.review_status}</Badge>
                        {m.reviewed_by_name && m.review_status !== 'pending' && <p className="mt-1 text-[11px] text-slate-400">by {m.reviewed_by_name}</p>}
                      </td>
                      <td>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Link to={`/admin/reports/${m.lost_report_id}`}><Button size="sm" variant="ghost" icon={<Eye className="h-3.5 w-3.5" />}>Report</Button></Link>
                          {m.review_status === 'pending' && user?.role !== 'housekeeping' && (
                            <>
                              <Button size="sm" variant="outline" icon={<X className="h-3.5 w-3.5" />} disabled={busyId === m.id} onClick={() => decide(m, 'rejected')}>Reject</Button>
                              <Button size="sm" variant="primary" icon={<Check className="h-3.5 w-3.5" />} disabled={busyId === m.id} onClick={() => decide(m, 'approved')}>Approve</Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} perPage={data.per_page} total={data.total} onChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
