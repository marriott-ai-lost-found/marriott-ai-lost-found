import { useCallback, useEffect, useState } from 'react';
import { Search, UserCog } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import type { Property, Role, User } from '../../types';
import { formatDate, ROLE_LABELS } from '../../lib/format';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, LoadingBlock, Modal, PageHeader, Pagination, Select } from '../../components/ui';

const PER_PAGE = 10;
const ROLES: Role[] = ['guest', 'housekeeping', 'admin', 'global_manager'];
const roleTone = (role: string) => (role === 'global_manager' ? 'gold' : role === 'admin' ? 'navy' : role === 'housekeeping' ? 'blue' : 'slate');

interface EditState { role: Role; property_id: string; full_name: string; phone: string }

export default function UsersPage() {
  const toast = useToast();
  const [data, setData] = useState<{ items: User[] } | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<EditState>({ role: 'guest', property_id: '', full_name: '', phone: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<{ items: User[] }>('/users', { role, property_id: propertyFilter, search: appliedSearch }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pengguna');
    } finally {
      setLoading(false);
    }
  }, [role, propertyFilter, appliedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api.get<{ items: Property[] }>('/properties').then((d) => setProperties(d.items)).catch(() => undefined);
  }, []);

  const openEdit = (u: User) => {
    setEditing(u);
    setForm({ role: u.role, property_id: u.property_id ?? '', full_name: u.full_name ?? '', phone: u.phone ?? '' });
    setFormError(null);
  };

  const save = async () => {
    if (!editing) return;
    if (form.full_name.trim().length < 2) return setFormError('Nama lengkap minimal 2 karakter');
    if (['housekeeping', 'admin'].includes(form.role) && !form.property_id) return setFormError('Staf housekeeping/admin wajib memiliki properti');
    setFormError(null);
    setSaving(true);
    try {
      await api.patch(`/users/${editing.id}`, { role: form.role, property_id: form.property_id || null, full_name: form.full_name.trim(), phone: form.phone.trim() || null });
      toast.push(`Peran & penugasan ${editing.full_name} diperbarui.`, 'success');
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memperbarui pengguna');
    } finally {
      setSaving(false);
    }
  };

  const filtered = data?.items ?? [];
  const total = filtered.length;
  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="animate-fade-in">
      <PageHeader eyebrow="Global Manager · Access" title="Users & role assignments" subtitle="Tetapkan role dan properti pengguna. Role staf tidak pernah dapat diberikan lewat pendaftaran publik — hanya melalui fungsi berwenang ini." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); setPage(1); setAppliedSearch(search.trim()); }}>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari nama atau email..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari pengguna" />
          </form>
          <Select value={role} onChange={(e) => { setPage(1); setRole(e.target.value); }} className="lg:w-52" aria-label="Filter role">
            <option value="">All roles</option>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </Select>
          <Select value={propertyFilter} onChange={(e) => { setPage(1); setPropertyFilter(e.target.value); }} className="lg:w-56" aria-label="Filter properti">
            <option value="">All properties</option>
            {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
          </Select>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : pageItems.length === 0 ? (
          <EmptyState icon={<UserCog className="h-5 w-5" />} title="Tidak ada pengguna" description="Tidak ada akun yang cocok dengan filter." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[820px]">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Property assignment</th>
                    <th>Joined</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((u) => (
                    <tr key={u.id}>
                      <td className="font-medium text-navy-900">{u.full_name}</td>
                      <td className="text-sm text-slate-600">{u.email || '—'}</td>
                      <td className="text-sm text-slate-600">{u.phone || '—'}</td>
                      <td><Badge tone={roleTone(u.role) as 'gold' | 'navy' | 'blue' | 'slate'}>{ROLE_LABELS[u.role] ?? u.role}</Badge></td>
                      <td className="text-sm text-slate-600">{u.property_name ? <>{u.property_name} <span className="text-xs text-slate-400">({u.property_code})</span></> : '—'}</td>
                      <td className="text-sm text-slate-500">{formatDate(u.created_at)}</td>
                      <td className="text-right"><Button size="sm" variant="outline" icon={<UserCog className="h-3.5 w-3.5" />} onClick={() => openEdit(u)}>Manage</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={PER_PAGE} total={total} onChange={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={!!editing}
        onClose={() => !saving && setEditing(null)}
        title="Manage user"
        subtitle={editing ? editing.email ?? undefined : undefined}
        footer={<><Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save changes</Button></>}
      >
        {editing && (
          <div className="space-y-4">
            <Field label="Full name" htmlFor="u-name" required>
              <Input id="u-name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} maxLength={255} />
            </Field>
            <Field label="Phone" htmlFor="u-phone">
              <Input id="u-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+62 812 3456 7890" maxLength={50} />
            </Field>
            <Field label="Role" htmlFor="u-role" required hint="Guest: lapor & klaim. Housekeeping: catat barang temuan. Admin: verifikasi klaim & pengembalian. Global Manager: akses lintas properti.">
              <Select id="u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </Select>
            </Field>
            <Field label="Property assignment" htmlFor="u-property" hint="Wajib untuk housekeeping/admin. Guest & Global Manager tidak memerlukan properti.">
              <Select id="u-property" value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })}>
                <option value="">— No property —</option>
                {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name} ({p.property_code})</option>)}
              </Select>
            </Field>
            {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{formError}</p>}
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">Perubahan role dan properti berlaku pada permintaan berikutnya pengguna. Semua perubahan tercatat di audit log.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
