import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, MapPin, PackagePlus, Pencil, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';
import { compressImageForUpload } from '../../lib/image';
import type { FoundItem, Paged, Property } from '../../types';
import { CATEGORIES, FOUND_STATUS_LABELS, formatDate, formatDateTime, foundStatusTone } from '../../lib/format';
import { Badge, Button, Card, DetailRow, EmptyState, ErrorState, Field, ImageUpload, Input, LoadingBlock, TableSkeleton, Modal, PageHeader, Pagination, Select, Textarea } from '../../components/ui';
import HeroBanner from '../../components/HeroBanner';
import { propertyImagePath } from '../../components/PropertyImage';

const PER_PAGE = 8;
const emptyForm = { item_name: '', category: '', description: '', color: '', brand: '', found_date: '', found_location: '', storage_location: '' };

export default function FoundItemsPage({ mode }: { mode: 'housekeeping' | 'admin' }) {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<Paged<FoundItem> | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(params.get('new') === '1');
  const [form, setForm] = useState({ ...emptyForm });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState<FoundItem | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ storage_location: '', status: '' });
  const [editSaving, setEditSaving] = useState(false);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const canEditStatusAll = user?.role !== 'housekeeping';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<FoundItem>>('/found-items', { page, per_page: PER_PAGE, status, search: appliedSearch, property_id: propertyFilter }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat barang temuan');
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

  // Buka modal "Record found item" setiap kali URL memiliki ?new=1.
  // Penting: bereaksi terhadap perubahan query param, karena housekeeping kini mendarat
  // langsung di /hk/found sehingga tautan sidebar hanya mengubah query tanpa remount.
  useEffect(() => {
    if (params.get('new') === '1') {
      setErrors({});
      setCreateOpen(true);
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.item_name.trim().length < 2) errs.item_name = 'Nama barang minimal 2 karakter';
    if (!form.category) errs.category = 'Pilih kategori';
    if (form.description.trim().length < 10) errs.description = 'Deskripsi minimal 10 karakter';
    if (!form.found_date) errs.found_date = 'Tanggal ditemukan wajib diisi';
    else if (form.found_date > today) errs.found_date = 'Tanggal tidak boleh di masa depan';
    if (!file) errs.image = 'Foto barang temuan wajib diunggah';
    else if (file.size > 5 * 1024 * 1024) errs.image = 'Ukuran gambar maksimal 5 MB';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
      if (file) fd.append('image', await compressImageForUpload(file));
      await api.post('/found-items', fd);
      toast.push('Barang temuan berhasil dicatat.', 'success');
      setCreateOpen(false);
      setForm({ ...emptyForm });
      setFile(null);
      setErrors({});
      setPage(1);
      await load();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal menyimpan barang temuan';
      toast.push(msg, 'error');
      if (err instanceof ApiError && err.details && (err.details as { fields?: string[] }).fields) {
        setErrors(Object.fromEntries(((err.details as { fields: string[] }).fields).map((f) => [f, msg])));
      }
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (item: FoundItem) => {
    setDetail(item);
    setEditForm({ storage_location: item.storage_location ?? '', status: item.status });
    setEditOpen(true);
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setEditSaving(true);
    try {
      const payload: Record<string, string> = { storage_location: editForm.storage_location };
      if (editForm.status !== detail.status) payload.status = editForm.status;
      await api.patch<{ item: FoundItem }>(`/found-items/${detail.id}`, payload);
      toast.push('Data barang temuan diperbarui.', 'success');
      // Tutup modal update sekaligus modal detail agar daftar tidak tertutup lagi.
      setEditOpen(false);
      setDetail(null);
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Gagal memperbarui barang', 'error');
    } finally {
      setEditSaving(false);
    }
  };

  const allowedStatuses = useMemo(() => {
    if (canEditStatusAll) return Object.entries(FOUND_STATUS_LABELS);
    const detailStatus = detail?.status ?? '';
    return Object.entries(FOUND_STATUS_LABELS).filter(([k]) => ['stored', 'unclaimed'].includes(k) || k === detailStatus);
  }, [canEditStatusAll, detail?.status]);

  return (
    <div className="animate-fade-in space-y-6">
      {mode === 'housekeeping' ? (
        <HeroBanner
          size="sm"
          image={propertyImagePath(user?.property_code)}
          eyebrow={`Housekeeping · ${user?.property_name ?? 'Properti Anda'}`}
          title="Found items"
          subtitle="Catat barang temuan dengan foto dan deskripsi yang jelas, lalu perbarui lokasi penyimpanannya."
          actions={
            <Button variant="gold" icon={<PackagePlus className="h-4 w-4" />} onClick={() => { setErrors({}); setCreateOpen(true); }}>
              Record found item
            </Button>
          }
        />
      ) : (
        <PageHeader
          eyebrow="Lost & Found Admin · Inventory"
          title="Found items"
          subtitle="Barang temuan pada properti yang ditugaskan dan seluruh properti (Global Manager)."
        />
      )}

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
            <Input placeholder="Cari nama barang, kode, deskripsi, merek..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari barang temuan" />
          </form>
          {user?.role === 'global_manager' && (
            <Select value={propertyFilter} onChange={(e) => { setPage(1); setPropertyFilter(e.target.value); }} className="lg:w-56" aria-label="Filter properti">
              <option value="">All properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
            </Select>
          )}
          <Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="lg:w-48" aria-label="Filter status">
            <option value="">All statuses</option>
            {Object.entries(FOUND_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<PackagePlus className="h-5 w-5" />}
            title="Belum ada barang temuan"
            description={appliedSearch || status ? 'Coba ubah pencarian atau filter.' : 'Catat barang temuan pertama menggunakan tombol di atas.'}
            action={mode === 'housekeeping' && !appliedSearch && !status ? <Button variant="gold" icon={<PackagePlus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>Record found item</Button> : undefined}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[760px]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Found date</th>
                    <th>Property</th>
                    <th>Storage location</th>
                    <th>Matches</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((it) => (
                    <tr key={it.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {it.image_signed_url ? <img src={it.image_signed_url} alt="" className="h-full w-full object-cover" /> : null}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-navy-900">{it.item_name}</p>
                            <p className="font-mono text-xs text-slate-500">{it.item_code} · {it.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-sm text-slate-600">{formatDate(it.found_date)}</td>
                      <td className="text-sm text-slate-600">{it.property_name}{it.property_city ? `, ${it.property_city}` : ''}</td>
                      <td className="text-sm text-slate-600">{it.storage_location || '—'}</td>
                      <td className="text-sm text-slate-600">{it.match_count ?? 0}</td>
                      <td><Badge tone={foundStatusTone(it.status)}>{FOUND_STATUS_LABELS[it.status] ?? it.status}</Badge></td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="ghost" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => { setDetail(it); setEditOpen(false); }}>
                            View
                          </Button>
                          <Button size="sm" variant="outline" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(it)}>
                            Update
                          </Button>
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

      {/* Modal catat barang temuan */}
      <Modal
        open={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        title="Record a found item"
        subtitle="Barang akan tercatat pada properti yang ditugaskan kepada Anda."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="gold" loading={saving} onClick={submitCreate}>Save found item</Button>
          </>
        }
      >
        <form onSubmit={submitCreate} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name" htmlFor="fi-name" error={errors.item_name} required className="sm:col-span-2">
            <Input id="fi-name" value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} placeholder="e.g. Black DSLR camera" invalid={!!errors.item_name} maxLength={255} />
          </Field>
          <Field label="Category" htmlFor="fi-category" error={errors.category} required>
            <Select id="fi-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} invalid={!!errors.category}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Found date" htmlFor="fi-date" error={errors.found_date} required>
            <Input id="fi-date" type="date" max={today} value={form.found_date} onChange={(e) => setForm({ ...form, found_date: e.target.value })} invalid={!!errors.found_date} />
          </Field>
          <Field label="Color" htmlFor="fi-color"><Input id="fi-color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="e.g. Black" maxLength={100} /></Field>
          <Field label="Brand" htmlFor="fi-brand"><Input id="fi-brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Nikon" maxLength={100} /></Field>
          <Field label="Found location" htmlFor="fi-found" className="sm:col-span-2"><Input id="fi-found" value={form.found_location} onChange={(e) => setForm({ ...form, found_location: e.target.value })} placeholder="e.g. Room 1204, Lobby Lounge" maxLength={255} /></Field>
          <Field label="Storage location" htmlFor="fi-storage" className="sm:col-span-2" hint="Tempat barang disimpan, mis. Lost & Found Room A-01"><Input id="fi-storage" value={form.storage_location} onChange={(e) => setForm({ ...form, storage_location: e.target.value })} placeholder="e.g. Lost & Found Room A-01" maxLength={255} /></Field>
          <Field label="Description" htmlFor="fi-desc" error={errors.description} required className="sm:col-span-2" hint="Jelaskan ciri visual: warna, bahan, merek, kondisi, isi barang.">
            <Textarea id="fi-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Black Nikon DSLR camera with 18-55mm lens, small scratch on the body, stored with a black strap." invalid={!!errors.description} maxLength={2000} />
          </Field>
          <Field label="Item photo" error={errors.image} required className="sm:col-span-2">
            <ImageUpload file={file} onChange={(f) => { setFile(f); setErrors((e) => ({ ...e, image: '' })); }} error={errors.image} />
          </Field>
        </form>
      </Modal>

      {/* Modal detail */}
      <Modal open={!!detail && !editOpen} onClose={() => setDetail(null)} title={detail?.item_name ?? 'Found item'} subtitle={detail ? `${detail.item_code} · ${detail.category}` : undefined} size="lg"
        footer={<><Button variant="outline" onClick={() => setDetail(null)}>Close</Button>{detail && <Button variant="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => openEdit(detail)}>Update item</Button>}</>}
      >
        {detail && (
          <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
            <div>
              {detail.image_signed_url ? <img src={detail.image_signed_url} alt={detail.item_name} className="w-full rounded-xl object-cover" /> : <div className="flex h-44 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400">No photo</div>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={foundStatusTone(detail.status)}>{FOUND_STATUS_LABELS[detail.status] ?? detail.status}</Badge>
                {detail.property_name && <Badge tone="slate"><MapPin className="h-3 w-3" />{detail.property_name}</Badge>}
              </div>
            </div>
            <dl className="divide-y divide-slate-100">
              <DetailRow label="Found date">{formatDate(detail.found_date)}</DetailRow>
              <DetailRow label="Found location">{detail.found_location || '—'}</DetailRow>
              <DetailRow label="Storage location">{detail.storage_location || '—'}</DetailRow>
              <DetailRow label="Color / Brand">{[detail.color, detail.brand].filter(Boolean).join(' · ') || '—'}</DetailRow>
              <DetailRow label="Recorded by">{detail.recorded_by_name || '—'} · {formatDateTime(detail.created_at)}</DetailRow>
              <DetailRow label="Description"><span className="whitespace-pre-line leading-relaxed">{detail.description}</span></DetailRow>
            </dl>
          </div>
        )}
      </Modal>

      {/* Modal update */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Update found item" subtitle={detail ? `${detail.item_name} (${detail.item_code})` : undefined}
        footer={<><Button variant="outline" onClick={() => setEditOpen(false)} disabled={editSaving}>Cancel</Button><Button variant="primary" loading={editSaving} onClick={submitEdit}>Save changes</Button></>}
      >
        <form onSubmit={submitEdit} className="space-y-4">
          <Field label="Storage location" htmlFor="edit-storage">
            <Input id="edit-storage" value={editForm.storage_location} onChange={(e) => setEditForm({ ...editForm, storage_location: e.target.value })} placeholder="e.g. Lost & Found Room A-01" maxLength={255} />
          </Field>
          <Field label="Item status" htmlFor="edit-status" hint={canEditStatusAll ? 'Admin dapat memperbarui status sesuai kewenangan.' : 'Housekeeping hanya dapat mengubah status penyimpanan (stored / unclaimed) selama barang belum diproses admin.'}>
            <Select id="edit-status" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
              {allowedStatuses.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
