import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { LostReport, Paged, Property } from '../../types';
import { REPORT_STATUS_LABELS, formatDate, formatPercent, reportStatusTone } from '../../lib/format';
import { Badge, Button, Card, EmptyState, ErrorState, Input, LoadingBlock, TableSkeleton, PageHeader, Pagination, Select } from '../../components/ui';

const PER_PAGE = 10;

export default function AdminReports() {
  const { user } = useAuth();
  const [data, setData] = useState<Paged<LostReport> | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<LostReport>>('/lost-reports', { page, per_page: PER_PAGE, status, search: appliedSearch, property_id: propertyFilter }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan');
    } finally {
      setLoading(false);
    }
  }, [page, status, appliedSearch, propertyFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (user?.role === 'global_manager') api.get<{ items: Property[] }>('/properties').then((d) => setProperties(d.items)).catch(() => undefined);
  }, [user?.role]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Lost & Found Admin · Reports"
        title="Lost reports"
        subtitle={user?.role === 'global_manager' ? 'Seluruh laporan kehilangan lintas properti.' : 'Laporan kehilangan pada properti yang ditugaskan kepada Anda.'}
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setAppliedSearch(search.trim());
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari nama barang, kode laporan, kategori, deskripsi..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari laporan" />
          </form>
          {user?.role === 'global_manager' && (
            <Select value={propertyFilter} onChange={(e) => { setPage(1); setPropertyFilter(e.target.value); }} className="lg:w-56" aria-label="Filter properti">
              <option value="">All properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
            </Select>
          )}
          <Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="lg:w-48" aria-label="Filter status">
            <option value="">All statuses</option>
            {Object.entries(REPORT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="Tidak ada laporan" description="Belum ada laporan kehilangan yang cocok dengan filter." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[860px]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Report code</th>
                    <th>Guest</th>
                    <th>Property</th>
                    <th>Lost date</th>
                    <th>Top AI score</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {r.image_signed_url ? <img src={r.image_signed_url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[10px] text-slate-400">—</div>}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-navy-900">{r.item_name}</p>
                            <p className="text-xs text-slate-500">{r.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono text-xs text-slate-600">{r.report_code}</td>
                      <td className="text-sm text-slate-700">{r.guest_name}</td>
                      <td>
                        <p className="text-sm text-navy-900">{r.property_name}</p>
                        <p className="text-xs text-slate-500">{r.property_city}, {r.property_country}</p>
                      </td>
                      <td className="whitespace-nowrap text-sm text-slate-600">{formatDate(r.lost_date)}</td>
                      <td>
                        {r.top_score !== null && r.top_score !== undefined ? (
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900"><Sparkles className="h-4 w-4 text-gold-500" />{formatPercent(r.top_score, 0)}</span>
                        ) : (
                          <span className="text-xs text-slate-400">No matches</span>
                        )}
                      </td>
                      <td><Badge tone={reportStatusTone(r.status)}>{REPORT_STATUS_LABELS[r.status] ?? r.status}</Badge></td>
                      <td className="text-right">
                        <Link to={`/admin/reports/${r.id}`}><Button size="sm" variant="outline" icon={<Eye className="h-3.5 w-3.5" />}>Review</Button></Link>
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
