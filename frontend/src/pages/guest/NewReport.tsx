import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';
import { CATEGORIES } from '../../lib/format';
import type { LostReport, Property } from '../../types';
import { Button, Card, CardHeader, Field, ImageUpload, Input, PageHeader, Select, Textarea } from '../../components/ui';

interface FormState {
  item_name: string;
  category: string;
  description: string;
  color: string;
  brand: string;
  lost_date: string;
  property_id: string;
  lost_location: string;
  contact_email: string;
  contact_phone: string;
}

const initial: FormState = {
  item_name: '',
  category: '',
  description: '',
  color: '',
  brand: '',
  lost_date: '',
  property_id: '',
  lost_location: '',
  contact_email: '',
  contact_phone: '',
};

export default function NewReport() {
  const { user, session } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [properties, setProperties] = useState<Property[]>([]);
  const [form, setForm] = useState<FormState>({ ...initial, contact_email: user?.email ?? '' });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState<'idle' | 'uploading' | 'matching'>('idle');

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    api.get<{ items: Property[] }>('/properties').then((d) => setProperties(d.items)).catch(() => undefined);
  }, []);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (form.item_name.trim().length < 2) e.item_name = 'Nama barang minimal 2 karakter';
    if (!form.category) e.category = 'Pilih kategori barang';
    if (form.description.trim().length < 10) e.description = 'Deskripsi minimal 10 karakter agar AI dapat mencocokkan dengan baik';
    if (!form.lost_date) e.lost_date = 'Tanggal kehilangan wajib diisi';
    else if (form.lost_date > today) e.lost_date = 'Tanggal kehilangan tidak boleh di masa depan';
    if (!form.property_id) e.property_id = 'Pilih properti tempat barang hilang';
    if (form.contact_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.contact_email)) e.contact_email = 'Format email tidak valid';
    if (form.contact_phone && !/^[0-9+\-()\s]{6,25}$/.test(form.contact_phone)) e.contact_phone = 'Format nomor telepon tidak valid';
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) e.image = 'Format gambar harus JPEG, PNG, atau WEBP';
      else if (file.size > 5 * 1024 * 1024) e.image = 'Ukuran gambar maksimal 5 MB';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setStage('uploading');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
      fd.append('contact_information', JSON.stringify({ email: form.contact_email || user?.email, phone: form.contact_phone || undefined }));
      if (file) fd.append('image', file);
      const created = await api.post<{ item: LostReport }>('/lost-reports', fd);
      toast.push(`Laporan ${created.item.report_code} berhasil dikirim.`, 'success');
      setStage('matching');
      try {
        const res = await api.post<{ results: Array<{ combined_similarity: number | null; match_level: string }> }>(`/lost-reports/${created.item.id}/matches/run`);
        const best = res.results?.[0];
        if (best && (best.match_level === 'high' || best.match_level === 'medium')) {
          toast.push(`AI menemukan kandidat dengan skor ${best.combined_similarity}% — menunggu peninjauan petugas.`, 'success');
        } else if (best) {
          toast.push('AI matching selesai, namun belum ada kandidat dengan kemiripan cukup tinggi.', 'info');
        } else {
          toast.push('Belum ada barang temuan untuk dibandingkan saat ini.', 'info');
        }
      } catch (err) {
        toast.push(`Laporan tersimpan, tetapi AI matching gagal dijalankan: ${err instanceof Error ? err.message : 'kesalahan tidak diketahui'}`, 'error');
      }
      navigate(`/guest/reports/${created.item.id}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal mengirim laporan';
      if (err instanceof ApiError && err.details && typeof err.details === 'object') {
        const fields = (err.details as { fields?: string[] }).fields;
        if (fields?.length) setErrors(Object.fromEntries(fields.map((f) => [f, msg])));
      }
      toast.push(msg, 'error');
    } finally {
      setSubmitting(false);
      setStage('idle');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Report a lost item"
        subtitle="Semakin detail deskripsi dan foto yang Anda berikan, semakin akurat AI mencocokkan barang Anda."
        actions={
          <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/guest/reports')}>
            My reports
          </Button>
        }
      />
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Item details" subtitle="Ceritakan barang yang hilang" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Item name" htmlFor="item_name" error={errors.item_name} required className="sm:col-span-2">
                <Input id="item_name" placeholder="e.g. Black canvas backpack" value={form.item_name} onChange={(e) => set('item_name', e.target.value)} invalid={!!errors.item_name} maxLength={255} />
              </Field>
              <Field label="Category" htmlFor="category" error={errors.category} required>
                <Select id="category" value={form.category} onChange={(e) => set('category', e.target.value)} invalid={!!errors.category}>
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Color" htmlFor="color" hint="Opsional, membantu pencocokan visual">
                <Input id="color" placeholder="e.g. Black" value={form.color} onChange={(e) => set('color', e.target.value)} maxLength={100} />
              </Field>
              <Field label="Brand" htmlFor="brand" hint="Opsional">
                <Input id="brand" placeholder="e.g. Samsonite" value={form.brand} onChange={(e) => set('brand', e.target.value)} maxLength={100} />
              </Field>
              <Field label="Description" htmlFor="description" error={errors.description} required className="sm:col-span-2" hint="Bahasa apa pun didukung (Indonesia, English, dll). Sertakan ciri khas, isi barang, atau stiker.">
                <Textarea id="description" rows={4} placeholder="e.g. Tas ransel hitam bahan kanvas, ada laptop 14 inci dan charger di dalamnya, resleting samping sedikit rusak." value={form.description} onChange={(e) => set('description', e.target.value)} invalid={!!errors.description} maxLength={2000} />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Where & when" subtitle="Lokasi terakhir barang terlihat" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Lost date" htmlFor="lost_date" error={errors.lost_date} required>
                <Input id="lost_date" type="date" max={today} value={form.lost_date} onChange={(e) => set('lost_date', e.target.value)} invalid={!!errors.lost_date} />
              </Field>
              <Field label="Property" htmlFor="property_id" error={errors.property_id} required>
                <Select id="property_id" value={form.property_id} onChange={(e) => set('property_id', e.target.value)} invalid={!!errors.property_id}>
                  <option value="">Select property</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.property_name} — {p.city}, {p.country}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Last seen location" htmlFor="lost_location" className="sm:col-span-2" hint=" contoh: Lobby Lounge, Room 1204, Pool area">
                <Input id="lost_location" placeholder="e.g. Lobby Lounge" value={form.lost_location} onChange={(e) => set('lost_location', e.target.value)} maxLength={255} />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Contact information" subtitle="Digunakan petugas untuk menghubungi Anda terkait klaim" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Email" htmlFor="contact_email" error={errors.contact_email}>
                <Input id="contact_email" type="email" value={form.contact_email} onChange={(e) => set('contact_email', e.target.value)} invalid={!!errors.contact_email} placeholder="you@example.com" />
              </Field>
              <Field label="Phone" htmlFor="contact_phone" error={errors.contact_phone} hint="Opsional">
                <Input id="contact_phone" placeholder="+62 812 3456 7890" value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} invalid={!!errors.contact_phone} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Photo of the item" subtitle="Opsional, tetapi sangat disarankan" />
            <div className="p-5">
              <ImageUpload file={file} onChange={(f) => { setFile(f); setErrors((e) => ({ ...e, image: '' })); }} existingUrl={null} error={errors.image} />
              <div className="mt-4 flex gap-2.5 rounded-xl bg-navy-50 p-3 text-xs leading-relaxed text-navy-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                <p>Gunakan foto asli barang Anda dengan pencahayaan yang baik. Foto disimpan di penyimpanan privat dan hanya dapat diakses oleh Anda serta petugas berwenang.</p>
              </div>
            </div>
          </Card>

          <Card className="border-gold-200 bg-gold-50/40">
            <div className="p-5">
              <div className="flex items-center gap-2 text-navy-900">
                <Sparkles className="h-5 w-5 text-gold-600" />
                <p className="font-semibold">AI matching otomatis</p>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Setelah laporan terkirim, AI akan membandingkan foto dan deskripsi Anda dengan barang temuan di <span className="font-medium text-navy-900">seluruh properti</span>. Proses ini bisa memakan waktu hingga 15 detik saat model pertama kali dimuat.
              </p>
              <Button type="submit" variant="gold" size="lg" loading={submitting} className="mt-5 w-full">
                {stage === 'uploading' ? 'Mengunggah laporan...' : stage === 'matching' ? 'AI sedang mencocokkan...' : 'Submit report & run AI matching'}
              </Button>
              {stage === 'matching' && (
                <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Menghitung visual &amp; text similarity...
                </p>
              )}
              <p className="mt-3 text-center text-[11px] text-slate-400">Dengan mengirim laporan, Anda menyatakan informasi yang diberikan benar.</p>
            </div>
          </Card>
        </div>
      </form>
    </div>
  );
}
