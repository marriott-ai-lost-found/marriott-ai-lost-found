import { useCallback, useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import { api } from '../../lib/api';
import type { Paged } from '../../types';
import { formatDateTime, ROLE_LABELS } from '../../lib/format';
import { Badge, Card, EmptyState, ErrorState, Input, LoadingBlock, PageHeader, Pagination, Select } from '../../components/ui';

interface AuditRow {
  id: string;
  user_id?: string | null;
  action: string;
  table_name: string;
  record_id?: string | null;
  details?: Record<string, unknown> | null;
  created_at: string;
  actor_name?: string | null;
  actor_role?: string | null;
}

const TABLES = ['lost_reports', 'found_items', 'match_results', 'claims', 'return_records', 'properties', 'profiles'];
const PER_PAGE = 15;

export default function AuditLogs() {
  const [data, setData] = useState<Paged<AuditRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [table, setTable] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<AuditRow>>('/audit-logs', { page, per_page: PER_PAGE, table_name: table, search: appliedSearch }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat audit log');
    } finally {
      setLoading(false);
    }
  }, [page, table, appliedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Audit logs" subtitle="Jejak aktivitas penting: pembuatan laporan, AI matching, peninjauan, klaim, pengembalian, dan perubahan data master." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); setPage(1); setAppliedSearch(search.trim()); }}>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari aksi, nama pelaku, atau detail..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari audit log" />
          </form>
          <Select value={table} onChange={(e) => { setPage(1); setTable(e.target.value); }} className="sm:w-52" aria-label="Filter tabel">
            <option value="">All tables</option>
            {TABLES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </div>
        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<History className="h-5 w-5" />} title="Belum ada audit log" description="Aktivitas sistem akan tercatat di sini." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[900px]">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Table</th>
                    <th>Record</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id}>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(a.created_at)}</td>
                      <td className="text-sm text-navy-900">
                        {a.actor_name || 'System'}
                        {a.actor_role && <span className="block text-xs text-slate-500">{ROLE_LABELS[a.actor_role] ?? a.actor_role}</span>}
                      </td>
                      <td><span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs text-navy-800">{a.action}</span></td>
                      <td className="text-sm text-slate-600">{a.table_name}</td>
                      <td className="font-mono text-[11px] text-slate-500">{a.record_id ? a.record_id.slice(0, 8) : '—'}</td>
                      <td className="max-w-[280px]"><p className="truncate font-mono text-[11px] text-slate-500" title={JSON.stringify(a.details ?? {})}>{a.details ? JSON.stringify(a.details) : '—'}</p></td>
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
