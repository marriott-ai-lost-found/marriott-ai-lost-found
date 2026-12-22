import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BrainCircuit, Camera, Check, CheckCircle2, Info, Languages, Loader2, MapPin, PackageSearch, Sparkles, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';
import { CATEGORIES, cn, formatDate } from '../../lib/format';
import type { FoundCatalogItem, LostReport, Property } from '../../types';
import { Button, Card, CardHeader, Field, ImageUpload, Input, Select, Textarea } from '../../components/ui';
import HeroBanner from '../../components/HeroBanner';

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

const STEPS = [
  { id: 1, title: 'Item details', hint: 'Apa yang hilang?', icon: <PackageSearch className="h-4 w-4" /> },
  { id: 2, title: 'Where & when', hint: 'Kapan dan di mana?', icon: <MapPin className="h-4 w-4" /> },
  { id: 3, title: 'Photo & contact', hint: 'Foto dan kontak Anda', icon: <Camera className="h-4 w-4" /> },
];

const AI_PIPELINE = [
  { icon: <CheckCircle2 className="h-4 w-4" />, title: 'Report saved', text: 'Laporan mendapat kode unik dan tercatat di properti.' },
  { icon: <Camera className="h-4 w-4" />, title: 'CLIP vision embedding', text: 'Foto dibandingkan dengan foto barang temuan di seluruh properti.' },
  { icon: <Languages className="h-4 w-4" />, title: 'Multilingual text embedding', text: 'Deskripsi dipahami lintas bahasa dan dicocokkan secara semantik.' },
  { icon: <BrainCircuit className="h-4 w-4" />, title: 'Human review', text: 'Petugas meninjau kandidat sebelum Anda dapat mengajukan klaim.' },
];

export default function NewReport() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromFoundId = searchParams.get('from');
  const [fromFound, setFromFound] = useState<{ code: string; name: string } | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [form, setForm] = useState<FormState>({ ...initial, contact_email: user?.email ?? '' });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState<'idle' | 'uploading' | 'matching'>('idle');

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    api.get<{ items: Property[] }>('/properties').then((d) => setProperties(d.items)).catch(() => undefined);
  }, []);

  // Fitur "Cari Barang Temuan": prefill wizard dari barang temuan yang dipilih guest.
  useEffect(() => {
    if (!fromFoundId) return;
    api
      .get<{ item: FoundCatalogItem }>(`/found-catalog/${fromFoundId}`)
      .then(({ item }) => {
        setForm((f) => ({
          ...f,
          item_name: item.item_name,
          category: CATEGORIES.includes(item.category) ? item.category : 'Other',
          color: item.color || '',
          brand: item.brand || '',
          description: item.description,
          property_id: item.property_id,
        }));
        setFromFound({ code: item.item_code, name: item.item_name });
        toast.push(`Detail laporan diisi otomatis dari barang temuan ${item.item_code}. Periksa lalu lanjutkan.`, 'info');
      })
      .catch(() => {
        toast.push('Barang temuan tidak lagi tersedia — silakan isi laporan secara manual.', 'info');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromFoundId]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validateStep = (target: number): boolean => {
    const e: Record<string, string> = {};
    if (target >= 1) {
      if (form.item_name.trim().length < 2) e.item_name = 'Nama barang minimal 2 karakter';
      if (!form.category) e.category = 'Pilih kategori barang';
      if (form.description.trim().length < 10) e.description = 'Deskripsi minimal 10 karakter agar AI dapat mencocokkan dengan baik';
    }
    if (target >= 2) {
      if (!form.lost_date) e.lost_date = 'Tanggal kehilangan wajib diisi';
      else if (form.lost_date > today) e.lost_date = 'Tanggal kehilangan tidak boleh di masa depan';
      if (!form.property_id) e.property_id = 'Pilih properti tempat barang hilang';
    }
    if (target >= 3) {
      if (form.contact_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.contact_email)) e.contact_email = 'Format email tidak valid';
      if (form.contact_phone && !/^[0-9+\-()\s]{6,25}$/.test(form.contact_phone)) e.contact_phone = 'Format nomor telepon tidak valid';
      if (file) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) e.image = 'Format gambar harus JPEG, PNG, atau WEBP';
        else if (file.size > 5 * 1024 * 1024) e.image = 'Ukuran gambar maksimal 5 MB';
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validateStep(step)) setStep((s) => Math.min(3, s + 1));
  };

  const back = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting) return;
    if (step < 3) {
      next();
      return;
    }
    if (!validateStep(3) || !validateStep(1) || !validateStep(2)) return;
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
        if (fields?.length) {
          setErrors(Object.fromEntries(fields.map((f) => [f, msg])));
          const step1 = fields.some((f) => ['item_name', 'category', 'description'].includes(f));
          const step2 = fields.some((f) => ['lost_date', 'property_id'].includes(f));
          setStep(step1 ? 1 : step2 ? 2 : 3);
        }
      }
      toast.push(msg, 'error');
    } finally {
      setSubmitting(false);
      setStage('idle');
    }
  };

  const selectedProperty = properties.find((p) => p.id === form.property_id);
  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        size="sm"
        image="/images/hero-suite.jpg"
        eyebrow="Guest Portal · New lost report"
        title="Report a lost item"
        subtitle="Semakin detail deskripsi dan foto yang Anda berikan, semakin akurat AI mencocokkan barang Anda dengan temuan di seluruh properti."
        actions={
          <Button variant="outline" className="border-white/25 bg-white/10 text-white hover:border-gold-300 hover:bg-white/20 hover:text-white" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/guest/reports')}>
            My reports
          </Button>
        }
      />

      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Step indicator */}
          <Card className="overflow-hidden">
            <div className="grid grid-cols-3 gap-0">
              {STEPS.map((s) => {
                const done = step > s.id;
                const active = step === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { if (s.id < step) { setErrors({}); setStep(s.id); } }}
                    className={cn('relative flex items-center gap-3 px-3 py-4 text-left transition sm:px-5', s.id < step && 'cursor-pointer hover:bg-slate-50', s.id > step && 'cursor-default', active && 'bg-gradient-to-b from-gold-50/80 to-white')}
                    aria-current={active ? 'step' : undefined}
                  >
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-semibold transition', done ? 'bg-emerald-600 text-white' : active ? 'bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950 shadow-md shadow-gold-500/30' : 'bg-slate-100 text-slate-400')}>
                      {done ? <Check className="h-4 w-4" /> : s.icon}
                    </span>
                    <span className="min-w-0">
                      <span className={cn('block truncate text-[11px] font-semibold uppercase tracking-wide', active ? 'text-gold-700' : 'text-slate-400')}>Step {s.id}</span>
                      <span className={cn('block truncate text-sm font-semibold', active || done ? 'text-navy-900' : 'text-slate-400')}>{s.title}</span>
                      <span className="hidden text-[11px] text-slate-400 sm:block">{s.hint}</span>
                    </span>
                    {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-gold-400 to-gold-600" />}
                  </button>
                );
              })}
            </div>
            <div className="h-1 w-full bg-slate-100">
              <div className="h-full rounded-r-full bg-gradient-to-r from-navy-800 via-gold-500 to-gold-400 transition-all duration-500" style={{ width: `${Math.max(8, progress)}%` }} />
            </div>
          </Card>

          {/* STEP 1 */}
          {step === 1 && (
            <Card className="animate-fade-up">
              <CardHeader title="Item details" subtitle="Ceritakan barang yang hilang — bahasa Indonesia atau English sama-sama didukung." />
              <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                {fromFound && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-200 bg-gradient-to-r from-cyan-50 via-white to-gold-50/60 p-3.5 text-xs leading-relaxed text-navy-800 sm:col-span-2">
                    <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                    <p>
                      Detail di bawah diisi otomatis dari barang temuan <span className="font-mono font-semibold">{fromFound.code}</span> — <span className="font-semibold">{fromFound.name}</span>. Periksa kebenarannya, lengkapi tanggal &amp; lokasi kehilangan Anda, lalu kirim agar AI mencocokkan dan petugas memverifikasi klaim.
                    </p>
                  </div>
                )}
                <Field label="Item name" htmlFor="item_name" error={errors.item_name} required className="sm:col-span-2">
                  <Input id="item_name" placeholder="e.g. Black canvas backpack" value={form.item_name} onChange={(e) => set('item_name', e.target.value)} invalid={!!errors.item_name} maxLength={255} autoFocus />
                </Field>
                <Field label="Category" htmlFor="category" error={errors.category} required>
                  <Select id="category" value={form.category} onChange={(e) => set('category', e.target.value)} invalid={!!errors.category}>
                    <option value="">Select category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Color" htmlFor="color" hint="Opsional">
                    <Input id="color" placeholder="e.g. Black" value={form.color} onChange={(e) => set('color', e.target.value)} maxLength={100} />
                  </Field>
                  <Field label="Brand" htmlFor="brand" hint="Opsional">
                    <Input id="brand" placeholder="e.g. Samsonite" value={form.brand} onChange={(e) => set('brand', e.target.value)} maxLength={100} />
                  </Field>
                </div>
                <Field label="Description" htmlFor="description" error={errors.description} required className="sm:col-span-2" hint="Sertakan ciri khas, isi barang, atau stiker — detail sekecil apa pun membantu AI.">
                  <Textarea id="description" rows={5} placeholder="e.g. Tas ransel hitam bahan kanvas, ada laptop 14 inci dan charger di dalamnya, resleting samping sedikit rusak." value={form.description} onChange={(e) => set('description', e.target.value)} invalid={!!errors.description} maxLength={2000} />
                </Field>
              </div>
            </Card>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <Card className="animate-fade-up">
              <CardHeader title="Where & when" subtitle="Lokasi terakhir barang terlihat dan properti tempat Anda menginap." />
              <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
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
                <Field label="Last seen location" htmlFor="lost_location" className="sm:col-span-2" hint="contoh: Lobby Lounge, Room 1204, Pool area">
                  <Input id="lost_location" placeholder="e.g. Lobby Lounge" value={form.lost_location} onChange={(e) => set('lost_location', e.target.value)} maxLength={255} />
                </Field>
                {selectedProperty && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-navy-100 bg-navy-50/60 p-4 text-xs leading-relaxed text-navy-800 sm:col-span-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                    <p>
                      Laporan Anda akan tercatat di <span className="font-semibold">{selectedProperty.property_name}</span> ({selectedProperty.city}, {selectedProperty.country}). AI tetap mencari kandidat di <span className="font-semibold">seluruh properti</span> dalam jaringan, termasuk lintas negara.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-5 animate-fade-up">
              <Card>
                <CardHeader title="Photo of the item" subtitle="Opsional, tetapi sangat disarankan agar pencocokan visual CLIP akurat." />
                <div className="p-5 sm:p-6">
                  <ImageUpload file={file} onChange={(f) => { setFile(f); setErrors((e) => ({ ...e, image: '' })); }} existingUrl={null} error={errors.image} />
                  <div className="mt-4 flex gap-2.5 rounded-2xl bg-navy-50 p-3.5 text-xs leading-relaxed text-navy-800">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                    <p>Gunakan foto asli barang Anda dengan pencahayaan yang baik. Foto disimpan di penyimpanan privat dan hanya dapat diakses oleh Anda serta petugas berwenang.</p>
                  </div>
                </div>
              </Card>
              <Card>
                <CardHeader title="Contact information" subtitle="Digunakan petugas untuk menghubungi Anda terkait klaim." />
                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <Field label="Email" htmlFor="contact_email" error={errors.contact_email}>
                    <Input id="contact_email" type="email" value={form.contact_email} onChange={(e) => set('contact_email', e.target.value)} invalid={!!errors.contact_email} placeholder="you@example.com" />
                  </Field>
                  <Field label="Phone" htmlFor="contact_phone" error={errors.contact_phone} hint="Opsional">
                    <Input id="contact_phone" placeholder="+62 812 3456 7890" value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} invalid={!!errors.contact_phone} />
                  </Field>
                </div>
              </Card>
            </div>
          )}

          {/* Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {step > 1 ? (
              <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />} onClick={back} disabled={submitting}>
                Back
              </Button>
            ) : (
              <span className="text-xs text-slate-400">Langkah {step} dari {STEPS.length}</span>
            )}
            {step < 3 ? (
              // type="button" eksplisit: tombol di posisi ini berganti menjadi tombol submit pada
              // langkah 3; tanpa ini, klik "Continue" dapat langsung men-submit form (default action).
              <Button key={`continue-${step}`} type="button" variant="primary" icon={<ArrowRight className="h-4 w-4" />} onClick={next} className="min-w-[150px]">
                Continue
              </Button>
            ) : (
              <Button
                key="submit-report"
                type="button"
                variant="gold"
                size="lg"
                loading={submitting}
                icon={!submitting ? <Sparkles className="h-4 w-4" /> : undefined}
                className="min-w-[230px]"
                onClick={(e) => {
                  e.preventDefault();
                  void submit(e);
                }}
              >
                {stage === 'uploading' ? 'Mengunggah laporan...' : stage === 'matching' ? 'AI sedang mencocokkan...' : 'Submit report & run AI matching'}
              </Button>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="relative h-36 overflow-hidden bg-navy-900">
              {preview || (selectedProperty ? <img src="/images/hero-lobby.jpg" alt="" className="h-full w-full object-cover opacity-60" /> : <img src="/images/hero-lobby.jpg" alt="" className="h-full w-full object-cover opacity-60" />)}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">Live summary</p>
                <p className="mt-0.5 truncate font-display text-lg font-semibold">{form.item_name || 'Your lost item'}</p>
              </div>
            </div>
            <dl className="space-y-2.5 p-4 text-sm">
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">Category</dt><dd className="text-right font-medium text-navy-900">{form.category || '—'}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">Property</dt><dd className="max-w-[60%] text-right font-medium text-navy-900">{selectedProperty ? selectedProperty.property_name : '—'}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">Lost date</dt><dd className="text-right font-medium text-navy-900">{form.lost_date ? formatDate(form.lost_date) : '—'}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-slate-500">Photo</dt><dd className="text-right font-medium text-navy-900">{file ? <span className="text-emerald-600">Attached</span> : 'Not yet'}</dd></div>
            </dl>
          </Card>

          <Card className="overflow-hidden border-gold-200/70 bg-gradient-to-b from-gold-50/70 to-white">
            <div className="p-5">
              <div className="flex items-center gap-2 text-navy-900">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950"><Sparkles className="h-4 w-4" /></span>
                <div>
                  <p className="font-semibold">What happens next</p>
                  <p className="text-[11px] text-slate-500">Otomatis setelah laporan dikirim</p>
                </div>
              </div>
              <ol className="mt-4 space-y-3.5">
                {AI_PIPELINE.map((p, i) => (
                  <li key={p.title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-navy-700 ring-1 ring-slate-200">{p.icon}</span>
                    <div>
                      <p className="text-sm font-medium text-navy-900">{i + 1}. {p.title}</p>
                      <p className="text-xs leading-relaxed text-slate-500">{p.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {stage === 'matching' && (
                <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-3 py-2.5 text-xs font-medium text-gold-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Menghitung visual &amp; text similarity...
                </p>
              )}
            </div>
          </Card>
        </div>
      </form>
    </div>
  );
}
