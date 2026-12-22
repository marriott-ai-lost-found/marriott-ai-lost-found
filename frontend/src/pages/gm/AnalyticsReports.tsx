import { useCallback, useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, ClipboardCheck, ClipboardList, Download, Filter, PackageSearch, RefreshCw, Sparkles, Target } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { Property } from '../../types';
import { formatNumber, formatPercent } from '../../lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, LoadingBlock, PageHeader, ScoreBar, Select, StatCard } from '../../components/ui';

interface Overview {
  summary: {
    total_lost_reports: number; total_found_items: number; total_ai_matches: number; pending_claims: number;
    approved_claims: number; rejected_claims: number; returned_items: number; active_returns: number;
    matching_success_rate: number; avg_match_score: number;
  };
  ai: { total: number; avg_visual: number; avg_text: number; avg_combined: number; high: number; medium: number; low: number; review_pending: number; review_approved: number; review_rejected: number };
  monthly: Array<{ month: string; lost_reports: number; found_items: number; ai_matches: number; approved_claims: number }>;
  by_country: Array<{ country: string; properties: number; lost_reports: number; found_items: number; ai_matches: number; pending_claims: number; approved_claims: number; returned_items: number }>;
  by_property: Array<{ id: string; property_name: string; country: string; city: string; lost_reports: number; found_items: number; ai_matches: number; avg_match_score: number; pending_claims: number; approved_claims: number; rejected_claims: number; returned_items: number; active_returns: number }>;
  categories: Array<{ category: string; n: number }>;
  generated_at: string;
}

interface Filters { country: string; property_id: string; date_from: string; date_to: string }
const EMPTY_FILTERS: Filters = { country: '', property_id: '', date_from: '', date_to: '' };
const PIE_COLORS = ['#14263D', '#B9975B', '#47638A', '#D5BB85', '#9DB0C9', '#9E7C45', '#30496C', '#E6D5B3'];

function monthLabel(m: string): string {
  const [y, mm] = m.split('-');
  const d = new Date(Number(y), Number(mm) - 1, 1);
  return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
}

export default function AnalyticsReports() {
  const toast = useToast();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);
  const [properties, setProperties] = useState<Property[]>([]);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Overview>('/analytics/overview', { ...applied }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat analytics');
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api.get<{ items: Property[] }>('/properties').then((d) => setProperties(d.items)).catch(() => undefined);
  }, []);

  const countries = useMemo(() => Array.from(new Set(properties.map((p) => p.country))).sort(), [properties]);
  const monthly = useMemo(() => (data?.monthly ?? []).map((m) => ({ ...m, label: monthLabel(m.month) })), [data]);

  const exportCsv = () => {
    if (!data) return;
    const header = ['property_name', 'country', 'city', 'lost_reports', 'found_items', 'ai_matches', 'avg_match_score', 'pending_claims', 'approved_claims', 'rejected_claims', 'returned_items', 'active_returns'];
    const lines = [header.join(',')].concat(
      data.by_property.map((p) => header.map((h) => `"${String((p as unknown as Record<string, unknown>)[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marriott-lost-found-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.push('Laporan CSV berhasil diunduh.', 'success');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Reports & analytics"
        subtitle="Statistik aktual dari database — filter berdasarkan tanggal, negara, dan properti. Ekspor laporan sesuai kebutuhan."
        actions={
          <>
            <Button variant="outline" icon={<RefreshCw className="h-4 w-4" />} onClick={load} loading={loading}>Refresh</Button>
            <Button variant="primary" icon={<Download className="h-4 w-4" />} onClick={exportCsv} disabled={!data}>Export CSV</Button>
          </>
        }
      />

      <Card className="mb-6">
        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-5 xl:items-end">
          <Field label="Country" htmlFor="flt-country">
            <Select id="flt-country" value={filters.country} onChange={(e) => setFilters({ ...filters, country: e.target.value, property_id: '' })}>
              <option value="">All countries</option>
              {countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Property" htmlFor="flt-property">
            <Select id="flt-property" value={filters.property_id} onChange={(e) => setFilters({ ...filters, property_id: e.target.value })}>
              <option value="">All properties</option>
              {properties.filter((p) => !filters.country || p.country === filters.country).map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
            </Select>
          </Field>
          <Field label="Date from" htmlFor="flt-from"><Input id="flt-from" type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} /></Field>
          <Field label="Date to" htmlFor="flt-to"><Input id="flt-to" type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} /></Field>
          <div className="flex gap-2">
            <Button variant="primary" icon={<Filter className="h-4 w-4" />} onClick={() => setApplied({ ...filters })} className="flex-1">Apply filters</Button>
            <Button variant="ghost" onClick={() => { setFilters(EMPTY_FILTERS); setApplied(EMPTY_FILTERS); }}>Reset</Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingBlock label="Menghitung analytics dari database..." />
      ) : error || !data ? (
        <ErrorState message={error || 'Data tidak tersedia'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Total lost reports" value={formatNumber(data.summary.total_lost_reports)} icon={<ClipboardList className="h-5 w-5" />} hint="Sesuai filter" />
            <StatCard label="Total found items" value={formatNumber(data.summary.total_found_items)} icon={<PackageSearch className="h-5 w-5" />} tone="gold" hint="Sesuai filter" />
            <StatCard label="Total AI matches" value={formatNumber(data.summary.total_ai_matches)} icon={<Sparkles className="h-5 w-5" />} tone="gold" hint={`Rata-rata skor ${formatPercent(data.summary.avg_match_score, 1)}`} />
            <StatCard label="Matching success rate" value={formatPercent(data.summary.matching_success_rate, 1)} icon={<Target className="h-5 w-5" />} tone="green" hint="Klaim disetujui ÷ laporan hilang" />
            <StatCard label="Pending claims" value={formatNumber(data.summary.pending_claims)} icon={<ClipboardCheck className="h-5 w-5" />} tone="amber" hint="Menunggu verifikasi" />
            <StatCard label="Approved claims" value={formatNumber(data.summary.approved_claims)} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint={`${data.summary.rejected_claims} ditolak`} />
            <StatCard label="Returned items" value={formatNumber(data.summary.returned_items)} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint="Barang kembali ke tamu" />
            <StatCard label="Active returns" value={formatNumber(data.summary.active_returns)} icon={<PackageSearch className="h-5 w-5" />} hint="Pengembalian berjalan" />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Monthly reports" subtitle="Tren 6 bulan terakhir: laporan hilang, barang temuan, AI matches, klaim disetujui" />
              <div className="h-[300px] p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gLost" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14263D" stopOpacity={0.28} /><stop offset="100%" stopColor="#14263D" stopOpacity={0.02} /></linearGradient>
                      <linearGradient id="gFound" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#B9975B" stopOpacity={0.3} /><stop offset="100%" stopColor="#B9975B" stopOpacity={0.02} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="lost_reports" name="Lost reports" stroke="#14263D" strokeWidth={2} fill="url(#gLost)" />
                    <Area type="monotone" dataKey="found_items" name="Found items" stroke="#B9975B" strokeWidth={2} fill="url(#gFound)" />
                    <Area type="monotone" dataKey="ai_matches" name="AI matches" stroke="#47638A" strokeWidth={2} fill="transparent" strokeDasharray="4 3" />
                    <Area type="monotone" dataKey="approved_claims" name="Approved claims" stroke="#059669" strokeWidth={2} fill="transparent" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="AI matching performance" subtitle="Rata-rata skor & distribusi level" />
              <div className="space-y-4 p-5">
                <ScoreBar label="Avg. visual similarity (CLIP)" value={data.ai.avg_visual} tone="navy" />
                <ScoreBar label="Avg. text similarity (multilingual)" value={data.ai.avg_text} tone="gold" />
                <ScoreBar label="Avg. combined score" value={data.ai.avg_combined} tone="green" />
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[['High', data.ai.high, 'green'], ['Medium', data.ai.medium, 'gold'], ['Low', data.ai.low, 'slate']].map(([label, value, tone]) => (
                    <div key={label as string} className="rounded-xl bg-slate-50 p-3 text-center">
                      <p className="text-xs font-medium text-slate-500">{label}</p>
                      <p className="mt-1 text-xl font-semibold text-navy-900">{formatNumber(value as number)}</p>
                      <Badge tone={tone as 'green' | 'gold' | 'slate'} className="mt-1">{label}</Badge>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Review: <span className="font-medium text-amber-700">{data.ai.review_pending} pending</span> · <span className="font-medium text-emerald-700">{data.ai.review_approved} approved</span> · <span className="font-medium text-red-700">{data.ai.review_rejected} rejected</span>
                </div>
              </div>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Reports by country" subtitle="Laporan hilang, barang temuan, dan klaim disetujui per negara" />
              {data.by_country.length === 0 ? (
                <EmptyState title="Belum ada data" description="Tidak ada laporan pada filter ini." />
              ) : (
                <div className="h-[290px] p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.by_country} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="country" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} interval={0} angle={-12} textAnchor="end" height={50} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="lost_reports" name="Lost reports" fill="#14263D" radius={[6, 6, 0, 0]} maxBarSize={34} />
                      <Bar dataKey="found_items" name="Found items" fill="#B9975B" radius={[6, 6, 0, 0]} maxBarSize={34} />
                      <Bar dataKey="approved_claims" name="Approved claims" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={34} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <CardHeader title="Lost reports by category" subtitle="Kategori barang yang paling sering hilang" />
              {data.categories.length === 0 ? (
                <EmptyState title="Belum ada data" description="Tidak ada laporan pada filter ini." />
              ) : (
                <div className="h-[290px] p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.categories} dataKey="n" nameKey="category" innerRadius={52} outerRadius={88} paddingAngle={2}>
                        {data.categories.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader title="Reports by property" subtitle="Ringkasan performa Lost & Found per properti (klik Export CSV untuk mengunduh data ini)" />
            {data.by_property.length === 0 ? (
              <EmptyState title="Belum ada properti" description="Tambahkan properti terlebih dahulu." />
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base min-w-[900px]">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Country</th>
                      <th className="text-right">Lost reports</th>
                      <th className="text-right">Found items</th>
                      <th className="text-right">AI matches</th>
                      <th className="text-right">Avg. score</th>
                      <th className="text-right">Pending claims</th>
                      <th className="text-right">Approved</th>
                      <th className="text-right">Returned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.by_property.map((p) => (
                      <tr key={p.id}>
                        <td><p className="font-medium text-navy-900">{p.property_name}</p><p className="text-xs text-slate-500">{p.city}</p></td>
                        <td className="text-sm text-slate-600">{p.country}</td>
                        <td className="text-right tabular-nums text-slate-700">{p.lost_reports}</td>
                        <td className="text-right tabular-nums text-slate-700">{p.found_items}</td>
                        <td className="text-right tabular-nums text-slate-700">{p.ai_matches}</td>
                        <td className="text-right tabular-nums text-slate-700">{p.ai_matches ? `${Number(p.avg_match_score).toFixed(1)}%` : '—'}</td>
                        <td className="text-right tabular-nums text-amber-700">{p.pending_claims}</td>
                        <td className="text-right tabular-nums text-emerald-700">{p.approved_claims}</td>
                        <td className="text-right tabular-nums text-slate-700">{p.returned_items}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Dihasilkan dari database pada {new Date(data.generated_at).toLocaleString('en-GB')}</p>
          </Card>
        </>
      )}
    </div>
  );
}
