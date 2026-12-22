import { useCallback, useEffect, useState } from 'react';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';
import type { Property } from '../../types';
import { formatDate } from '../../lib/format';
import { Button, Card, EmptyState, ErrorState, Field, Input, LoadingBlock, Modal, Textarea } from '../../components/ui';
import PropertyImage from '../../components/PropertyImage';
import HeroBanner from '../../components/HeroBanner';

interface FormState { property_name: string; property_code: string; country: string; city: string; address: string; timezone: string }
const EMPTY: FormState = { property_name: '', property_code: '', country: '', city: '', address: '', timezone: '' };

export default function PropertiesPage() {
  const toast = useToast();
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Property | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await api.get<{ items: Property[] }>('/properties');
      setItems(d.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat properti');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (p: Property) => {
    setEditing(p);
    setForm({ property_name: p.property_name, property_code: p.property_code, country: p.country, city: p.city, address: p.address ?? '', timezone: p.timezone ?? '' });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.property_name.trim().length < 3) e.property_name = 'Nama properti minimal 3 karakter';
    if (!/^[A-Za-z0-9-]{2,20}$/.test(form.property_code.trim())) e.property_code = 'Kode 2–20 karakter (huruf, angka, tanda hubung)';
    if (!form.country.trim()) e.country = 'Negara wajib diisi';
    if (!form.city.trim()) e.city = 'Kota wajib diisi';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, property_code: form.property_code.trim().toUpperCase() };
      if (editing) {
        await api.patch(`/properties/${editing.id}`, payload);
        toast.push('Informasi properti diperbarui.', 'success');
      } else {
        await api.post('/properties', payload);
        toast.push('Properti baru berhasil ditambahkan.', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal menyimpan properti';
      toast.push(msg, 'error');
      if (err instanceof ApiError && err.status === 409) setErrors({ property_code: msg });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.del(`/properties/${deleting.id}`);
      toast.push('Properti dihapus.', 'success');
      setDeleting(null);
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Gagal menghapus properti', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        size="sm"
        image="/images/hero-hotel-night.jpg"
        eyebrow="Global Manager · Network"
        title="Property management"
        subtitle="Kelola properti dalam cakupan prototipe: nama, kode, negara, kota, alamat, dan zona waktu."
        actions={<Button variant="gold" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Add property</Button>}
      />
      <Card>
        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState icon={<Building2 className="h-5 w-5" />} title="Belum ada properti" description="Tambahkan properti pertama untuk mulai menggunakan sistem." action={<Button variant="gold" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Add property</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[820px]">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Code</th>
                  <th>Location</th>
                  <th>Timezone</th>
                  <th>Created</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 shadow-sm">
                          <PropertyImage code={p.property_code} city={p.city} country={p.country} alt="" className="h-full w-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-navy-900">{p.property_name}</p>
                          <p className="max-w-xs truncate text-xs text-slate-500">{p.address || 'Alamat belum diisi'}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="rounded bg-navy-50 px-2 py-1 font-mono text-xs font-semibold text-navy-800">{p.property_code}</span></td>
                    <td className="text-sm text-slate-600">{p.city}, {p.country}</td>
                    <td className="text-sm text-slate-600">{p.timezone || '—'}</td>
                    <td className="text-sm text-slate-500">{formatDate(p.created_at)}</td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(p)}>Edit</Button>
                        <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(p)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit property' : 'Add property'}
        subtitle={editing ? editing.property_code : 'Properti baru dalam cakupan simulasi Marriott.'}
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>{editing ? 'Save changes' : 'Create property'}</Button></>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Property name" htmlFor="p-name" error={errors.property_name} required className="sm:col-span-2">
            <Input id="p-name" value={form.property_name} onChange={(e) => setForm({ ...form, property_name: e.target.value })} placeholder="e.g. Bali Nusa Dua Resort & Spa" invalid={!!errors.property_name} maxLength={255} />
          </Field>
          <Field label="Property code" htmlFor="p-code" error={errors.property_code} required hint="Unik, contoh: MAR-BALI">
            <Input id="p-code" value={form.property_code} onChange={(e) => setForm({ ...form, property_code: e.target.value.toUpperCase() })} placeholder="MAR-BALI" invalid={!!errors.property_code} maxLength={20} />
          </Field>
          <Field label="Timezone" htmlFor="p-tz" hint="Contoh: Asia/Makassar">
            <Input id="p-tz" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} placeholder="Asia/Makassar" maxLength={100} />
          </Field>
          <Field label="Country" htmlFor="p-country" error={errors.country} required>
            <Input id="p-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="Indonesia" invalid={!!errors.country} maxLength={100} />
          </Field>
          <Field label="City" htmlFor="p-city" error={errors.city} required>
            <Input id="p-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Bali" invalid={!!errors.city} maxLength={100} />
          </Field>
          <Field label="Address" htmlFor="p-address" className="sm:col-span-2">
            <Textarea id="p-address" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Alamat properti (opsional)" maxLength={500} />
          </Field>
        </div>
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => !deleteBusy && setDeleting(null)}
        title="Delete property?"
        size="sm"
        footer={<><Button variant="outline" onClick={() => setDeleting(null)} disabled={deleteBusy}>Cancel</Button><Button variant="danger" loading={deleteBusy} onClick={confirmDelete}>Delete property</Button></>}
      >
        <p className="text-sm leading-relaxed text-slate-600">
          Properti <span className="font-semibold text-navy-900">{deleting?.property_name}</span> ({deleting?.property_code}) akan dihapus permanen. Penghapusan akan ditolak bila properti masih memiliki pengguna, laporan, atau barang temuan.
        </p>
      </Modal>
    </div>
  );
}
