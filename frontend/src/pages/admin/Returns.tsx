import { useCallback, useEffect, useState } from 'react';
import { Package, Search, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import type { Paged, Property, ReturnRecord } from '../../types';
import { formatDateTime, RETURN_FLOW, RETURN_STATUS_LABELS, returnStatusTone } from '../../lib/format';
import { Badge, Button, Card, DetailRow, EmptyState, ErrorState, Field, Input, LoadingBlock, TableSkeleton, Modal, PageHeader, Pagination, Select, Textarea } from '../../components/ui';

const PER_PAGE = 10;

export default function ReturnsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<Paged<ReturnRecord> | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [active, setActive] = useState<ReturnRecord | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [tracking, setTracking] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<ReturnRecord>>('/returns', { page, per_page: PER_PAGE, status, search: appliedSearch, property_id: propertyFilter }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pengembalian');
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

  const openUpdate = (r: ReturnRecord) => {
    setActive(r);
    const next = RETURN_FLOW[r.return_status] ?? [];
    setNewStatus(next[0] ?? '');
    setTracking(r.tracking_number ?? '');
    setNotes(r.notes ?? '');
    setFormError(null);
  };

  const submit = async () => {
    if (!active) return;
    if (!newStatus) return setFormError('Pilih status pengembalian berikutnya');
    if (newStatus === 'shipped' && !tracking.trim()) return setFormError('Nomor resi wajib diisi untuk status Shipped');
    setFormError(null);
    setSubmitting(true);
    try {
      await api.patch(`/returns/${active.id}`, { return_status: newStatus, tracking_number: tracking.trim() || undefined, notes: notes.trim() || undefined });
      toast.push(`Status pengembalian diperbarui menjadi ${RETURN_STATUS_LABELS[newStatus]}. Tamu telah diberi notifikasi.`, 'success');
      setActive(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memperbarui status');
    } finally {
      setSubmitting(false);
    }
  };

  const nextOptions = active ? (RETURN_FLOW[active.return_status] ?? []) : [];

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Lost & Found Admin · Handover"
        title="Return management"
        subtitle="Kelola pengembalian barang: persiapan, siap diambil, pengiriman, hingga barang diterima tamu dan kasus ditutup."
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
            <Input placeholder="Cari kode laporan, kode barang, nama barang, atau nomor resi..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari pengembalian" />
          </form>
          {user?.role === 'global_manager' && (
            <Select value={propertyFilter} onChange={(e) => { setPage(1); setPropertyFilter(e.target.value); }} className="xl:w-52" aria-label="Filter properti">
              <option value="">All properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
            </Select>
          )}
          <Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="xl:w-56" aria-label="Filter status pengembalian">
            <option value="">All return statuses</option>
            {Object.entries(RETURN_STATUS_LABELS).filter(([k]) => k !== 'claim_rejected').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<Package className="h-5 w-5" />} title="Belum ada pengembalian" description="Data pengembalian dibuat otomatis ketika klaim tamu disetujui." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[980px]">
                <thead>
                  <tr>
                    <th>Item / Claim</th>
                    <th>Guest</th>
                    <th>Property</th>
                    <th>Method</th>
                    <th>Tracking</th>
                    <th>Return status</th>
                    <th>Updated</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <p className="text-sm font-medium text-navy-900">{r.found_item_name}</p>
                        <p className="font-mono text-xs text-slate-500">{r.item_code} · {r.report_code}</p>
                        {r.certificate_code && <p className="mt-0.5 font-mono text-[11px] font-semibold text-emerald-700">STK: {r.certificate_code}</p>}
                      </td>
                      <td className="text-sm text-slate-700">{r.guest_name}</td>
                      <td className="text-sm text-slate-600">{r.found_property_name}</td>
                      <td className="text-sm capitalize text-slate-600">{r.return_method}</td>
                      <td className="font-mono text-xs text-slate-600">{r.tracking_number || '—'}</td>
                      <td><Badge tone={returnStatusTone(r.return_status)}>{RETURN_STATUS_LABELS[r.return_status] ?? r.return_status}</Badge></td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(r.updated_at)}</td>
                      <td className="text-right">
                        <Button size="sm" variant={nextOptions.length || (RETURN_FLOW[r.return_status] ?? []).length ? 'primary' : 'outline'} onClick={() => openUpdate(r)}>
                          {r.return_status === 'closed' ? 'View' : 'Update status'}
                        </Button>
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

      <Modal
        open={!!active}
        onClose={() => !submitting && setActive(null)}
        title="Return processing"
        subtitle={active ? `${active.found_item_name} (${active.item_code}) · ${active.report_code}` : undefined}
        size="lg"
        footer={
          active && (RETURN_FLOW[active.return_status] ?? []).length > 0 ? (
            <>
              <Button variant="outline" onClick={() => setActive(null)} disabled={submitting}>Cancel</Button>
              <Button variant="primary" loading={submitting} onClick={submit} icon={<Truck className="h-4 w-4" />}>Update status</Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setActive(null)}>Close</Button>
          )
        }
      >
        {active && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={returnStatusTone(active.return_status)}>{RETURN_STATUS_LABELS[active.return_status] ?? active.return_status}</Badge>
              <Badge tone="slate" className="capitalize">{active.return_method}</Badge>
              {active.processed_by_name && <span className="text-xs text-slate-500">Processed by {active.processed_by_name}</span>}
            </div>
            <dl className="grid gap-x-6 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0">
              <div className="divide-y divide-slate-100">
                <DetailRow label="Guest">{active.guest_name}<span className="block text-xs text-slate-500">{active.guest_email}</span></DetailRow>
                <DetailRow label="Found item">{active.found_item_name}</DetailRow>
                <DetailRow label="Surat Tanda Kehilangan"><span className="font-mono text-xs font-semibold">{active.certificate_code || '—'}</span></DetailRow>
                <DetailRow label="Storage">{active.storage_location || '—'}</DetailRow>
              </div>
              <div className="divide-y divide-slate-100">
                <DetailRow label="Property">{active.found_property_name}, {active.found_city}</DetailRow>
                <DetailRow label="Tracking">{active.tracking_number || '—'}</DetailRow>
                <DetailRow label="Returned at">{active.returned_at ? formatDateTime(active.returned_at) : '—'}</DetailRow>
              </div>
            </dl>

            {nextOptions.length > 0 ? (
              <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                <Field label="Next return status" htmlFor="return-status" required hint="Transisi yang diizinkan sesuai alur pengembalian.">
                  <Select id="return-status" value={newStatus} onChange={(e) => { setNewStatus(e.target.value); setFormError(null); }} invalid={!!formError}>
                    {nextOptions.map((s) => <option key={s} value={s}>{RETURN_STATUS_LABELS[s] ?? s}</option>)}
                  </Select>
                </Field>
                <Field label="Tracking number" htmlFor="return-tracking" required={newStatus === 'shipped'} hint="Wajib diisi saat status Shipped.">
                  <Input id="return-tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. JNE-0099887766" maxLength={255} />
                </Field>
                <Field label="Notes" htmlFor="return-notes" error={formError}>
                  <Textarea id="return-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Instruksi pengambilan/pengiriman atau catatan untuk tamu..." maxLength={2000} />
                </Field>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                {active.notes ? active.notes : 'Pengembalian sudah selesai dan ditutup.'}
              </div>
            )}
            {active.history && active.history.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">History</p>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {active.history.map((h, i) => (
                    <li key={i} className="flex flex-wrap gap-x-2"><span className="font-medium text-navy-900">{h.action}</span><span>{formatDateTime(h.created_at)}</span>{h.details && <span className="text-slate-400">{JSON.stringify(h.details)}</span>}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
