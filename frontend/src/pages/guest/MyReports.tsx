import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import type { LostReport, Paged } from '../../types';
import { REPORT_STATUS_LABELS, formatDate, formatPercent, reportStatusTone } from '../../lib/format';
import { Badge, Button, Card, EmptyState, ErrorState, Input, LoadingBlock, PageHeader, Pagination, Select } from '../../components/ui';

const PER_PAGE = 8;

export default function MyReports() {
  const [data, setData] = useState<Paged<LostReport> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<LostReport>>('/lost-reports', { page, per_page: PER_PAGE, status, search: appliedSearch }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan');
    } finally {
      setLoading(false);
    }
  }, [page, status, appliedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="My lost reports"
        subtitle="Semua laporan kehilangan yang pernah Anda buat beserta statusnya."
        actions={
          <Link to="/guest/new">
            <Button variant="gold" icon={<PlusCircle className="h-4 w-4" />}>New report</Button>
          </Link>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setAppliedSearch(search.trim());
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari nama barang, kode laporan, kategori..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari laporan" />
          </form>
          <Select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="sm:w-52"
            aria-label="Filter status"
          >
            <option value="">All statuses</option>
            {Object.entries(REPORT_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="Tidak ada laporan"
            description={appliedSearch || status ? 'Coba ubah kata kunci atau filter status.' : 'Anda belum membuat laporan kehilangan.'}
            action={
              !appliedSearch && !status ? (
                <Link to="/guest/new">
                  <Button variant="gold" icon={<PlusCircle className="h-4 w-4" />}>Report a lost item</Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[720px]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Report code</th>
                    <th>Property</th>
                    <th>Lost date</th>
                    <th>AI matches</th>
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
                      <td>
                        <p className="text-sm text-navy-900">{r.property_name}</p>
                        <p className="text-xs text-slate-500">{r.property_city}, {r.property_country}</p>
                      </td>
                      <td className="whitespace-nowrap text-sm text-slate-600">{formatDate(r.lost_date)}</td>
                      <td>
                        {r.match_count ? (
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900">
                            <Sparkles className="h-4 w-4 text-gold-500" /> {r.match_count}
                            {r.top_score !== null && r.top_score !== undefined && <span className="text-xs font-normal text-slate-500">({formatPercent(r.top_score, 0)})</span>}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td><Badge tone={reportStatusTone(r.status)}>{REPORT_STATUS_LABELS[r.status] ?? r.status}</Badge></td>
                      <td className="text-right">
                        <Link to={`/guest/reports/${r.id}`}>
                          <Button size="sm" variant="outline">Details</Button>
                        </Link>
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
