import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Copy, FileCheck2, Info, Loader2, MapPin, PackageSearch, Printer, Search } from 'lucide-react';
import { PublicContainer } from '../../components/public/PublicLayout';
import HeroBanner from '../../components/HeroBanner';
import { openCertificatePrint } from '../../lib/certificate';
import MatchCard from '../../components/MatchCard';
import { Badge, Button, Card, CardHeader, DetailRow, EmptyState, ErrorState, Field, Input, LoadingBlock, Modal, Textarea } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  CLAIM_STATUS_LABELS,
  claimStatusTone,
  cn,
  formatDate,
  formatDateTime,
  REPORT_STATUS_LABELS,
  reportStatusTone,
  RETURN_STATUS_LABELS,
  returnStatusTone,
} from '../../lib/format';
import type { MatchResult } from '../../types';

interface PublicReport {
  report_code: string;
  item_name: string;
  category: string;
  description: string;
  color?: string | null;
  brand?: string | null;
  lost_date: string;
  lost_location?: string | null;
  status: string;
  created_at?: string;
  updated_at?: string;
  property_name?: string;
  property_city?: string;
  property_country?: string;
  contact_information?: { email?: string; phone?: string } | null;
  image_signed_url?: string | null;
}

interface PublicClaim {
  id: string;
  status: string;
  verification_details?: string | null;
  review_notes?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  item_code?: string;
  found_item_name?: string;
  return_status?: string | null;
  return_method?: string | null;
  tracking_number?: string | null;
  return_notes?: string | null;
  returned_at?: string | null;
  return_updated_at?: string | null;
  certificate_code?: string | null;
  certificate_issued_at?: string | null;
  certificate_email_status?: string | null;
  certificate_email_to?: string | null;
  certificate_emailed_at?: string | null;
}

interface TrackData {
  report: PublicReport;
  matches: MatchResult[];
  claims: PublicClaim[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ============================================================== Lookup page */
export function TrackLookupPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const raw = code.trim();
    const urlMatch = raw.match(/\/track\/([0-9a-f-]{36})/i);
    const token = urlMatch ? urlMatch[1] : raw;
    if (UUID_RE.test(token)) {
      navigate(`/track/${token}`);
      return;
    }
    if (!raw || !contact.trim()) {
      setError('Isi kode laporan dan email atau nomor telepon yang Anda pakai saat melapor.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<{ tracking_token: string }>('/public/track/lookup', { report_code: raw, contact: contact.trim() });
      navigate(`/track/${res.tracking_token}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Laporan tidak ditemukan. Periksa kembali kode laporan dan kontak Anda.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicContainer>
      <div className="mx-auto max-w-[680px] animate-fade-in py-4 sm:py-10">
        <p className="inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">
          <span className="h-px w-7 bg-gradient-to-r from-[#FF8D6B] to-[#FFD2B8]" /> Lacak Laporan
        </p>
        <h1 className="mt-3 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] sm:text-[38px]">Lacak status laporan Anda</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#555]">
          Tanpa akun. Masukkan <b>kode laporan</b> yang Anda terima setelah mengirim laporan dan <b>email atau nomor telepon</b> yang dipakai saat melapor, atau tempel tautan pelacakan yang Anda simpan.
        </p>

        <Card className="mt-7">
          <form onSubmit={submit} noValidate className="space-y-4 p-5 sm:p-6">
            {error && (
              <div role="alert" className="rounded-[14px] border border-[#F5C2C7] bg-[#FDF2F2] px-4 py-3 text-sm text-[#A0101F]">
                {error}
              </div>
            )}
            <Field label="Kode laporan atau tautan pelacakan" htmlFor="track-code" required>
              <div className="group relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070] transition-colors group-focus-within:text-[#C95A3A]" />
                <Input
                  id="track-code"
                  value={code}
                  onChange={(e) => { setCode(e.target.value); if (error) setError(null); }}
                  placeholder="mis. LST-2026-0050 atau https://…/track/…"
                  className="pl-11"
                  autoComplete="off"
                />
              </div>
            </Field>
            <Field label="Email atau nomor telepon" htmlFor="track-contact" hint="Gunakan kontak yang sama seperti saat mengirim laporan.">
              <Input
                id="track-contact"
                value={contact}
                onChange={(e) => { setContact(e.target.value); if (error) setError(null); }}
                placeholder="nama@email.com atau +62 812 3456 7890"
                autoComplete="email"
              />
            </Field>
            <Button type="submit" size="lg" loading={busy} icon={!busy ? <ArrowRight className="h-4 w-4" /> : undefined} className="w-full">
              {busy ? 'Mencari laporan...' : 'Lacak Laporan'}
            </Button>
          </form>
        </Card>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: <PackageSearch className="h-4 w-4" />, title: 'Belum pernah melapor?', text: 'Laporkan barang hilang tanpa membuat akun.', to: '/report', cta: 'Lapor sekarang' },
            { icon: <Search className="h-4 w-4" />, title: 'Cari barang temuan', text: 'Lihat katalog barang temuan yang masih tersimpan.', to: '/found', cta: 'Buka katalog' },
            { icon: <Info className="h-4 w-4" />, title: 'Simpan tautan Anda', text: 'Tautan pelacakan berisi token rahasia khusus laporan Anda.', to: '/', cta: 'Kembali ke beranda' },
          ].map((c) => (
            <Card key={c.title} className="flex flex-col p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F2] text-ink">{c.icon}</span>
              <p className="mt-4 font-bold">{c.title}</p>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-[#707070]">{c.text}</p>
              <button type="button" onClick={() => navigate(c.to)} className="mt-3 inline-flex items-center gap-1.5 self-start text-xs font-bold text-ink underline-offset-4 hover:underline">
                {c.cta} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Card>
          ))}
        </div>
      </div>
    </PublicContainer>
  );
}

/* ============================================================== Track page */
export function PublicTrackPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const justSubmitted = Boolean((location.state as { justSubmitted?: boolean } | null)?.justSubmitted);

  const [data, setData] = useState<TrackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [claimTarget, setClaimTarget] = useState<MatchResult | null>(null);
  const [details, setDetails] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<TrackData>(`/public/track/${token}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat status laporan');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.push('Tautan pelacakan disalin.', 'success');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      toast.push('Salin tautan dari address bar browser Anda.', 'info');
    }
  };

  const openClaim = (m: MatchResult) => {
    setClaimTarget(m);
    setDetails('');
    setClaimError(null);
  };

  const submitClaim = async () => {
    if (!claimTarget) return;
    const text = details.trim();
    if (text.length < 10) {
      setClaimError('Tulis bukti identifikasi minimal 10 karakter (ciri khusus, isi barang, atau nomor seri).');
      return;
    }
    setClaimBusy(true);
    setClaimError(null);
    try {
      await api.post(`/public/track/${token}/claims`, { found_item_id: claimTarget.found_item_id, verification_details: text });
      toast.push('Klaim berhasil diajukan. Petugas akan memverifikasi bukti kepemilikan Anda.', 'success');
      setClaimTarget(null);
      setDetails('');
      await load();
    } catch (err) {
      setClaimError(err instanceof ApiError ? err.message : 'Gagal mengajukan klaim');
    } finally {
      setClaimBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <PublicContainer>
        <LoadingBlock label="Memuat status laporan..." />
      </PublicContainer>
    );
  }

  if (error || !data) {
    return (
      <PublicContainer>
        <div className="mx-auto max-w-[640px] py-8">
          <Card>
            <ErrorState message={error || 'Tautan pelacakan tidak ditemukan atau sudah tidak berlaku.'} onRetry={load} />
            <div className="flex flex-wrap justify-center gap-2 border-t border-[#EEEEEE] px-5 py-4">
              <Button variant="primary" onClick={() => navigate('/track')}>Lacak dengan kode laporan</Button>
              <Button variant="outline" onClick={() => navigate('/')}>Ke beranda</Button>
            </div>
          </Card>
        </div>
      </PublicContainer>
    );
  }

  const { report, matches, claims } = data;
  const contact = report.contact_information || {};
  const contactText = [contact.email, contact.phone].filter(Boolean).join(' · ');
  const activeClaim = claims.find((c) => c.status === 'pending' || c.status === 'approved');
  const approvedClaim = claims.find((c) => c.status === 'approved' && c.certificate_code);
  const place = [report.property_name, report.property_city, report.property_country].filter(Boolean).join(' · ');

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.push(`Kode ${code} disalin.`, 'success');
      window.setTimeout(() => setCopiedCode(false), 2400);
    } catch {
      toast.push('Salin kode dari kotak kode verifikasi secara manual.', 'info');
    }
  };

  const printCertificate = (c: PublicClaim) => {
    if (!c.certificate_code) return;
    const ok = openCertificatePrint({
      code: c.certificate_code,
      reportCode: report.report_code,
      itemName: c.found_item_name || report.item_name,
      itemCode: c.item_code,
      propertyName: place,
      issuedAt: c.certificate_issued_at || c.reviewed_at,
      guestContact: contactText,
      returnStatusLabel: c.return_status ? RETURN_STATUS_LABELS[c.return_status] ?? c.return_status : undefined,
      emailSentTo: c.certificate_email_status === 'sent' ? c.certificate_email_to : undefined,
    });
    if (!ok) toast.push('Izinkan pop-up di browser untuk mencetak surat, lalu coba lagi.', 'info');
  };

  return (
    <PublicContainer>
      <div className="animate-fade-in space-y-6">
        {justSubmitted && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#BFE3CD] bg-[#EAF6EF] p-4 text-[#174A30] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1F8A55]" />
              <div>
                <p className="text-sm font-bold">Laporan {report.report_code} berhasil dikirim.</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#3E6652]">
                  Simpan tautan halaman ini untuk melihat kandidat AI, mengajukan klaim, dan memantau pengembalian tanpa perlu membuat akun.
                </p>
              </div>
            </div>
            <Button size="sm" variant="primary" icon={<Copy className="h-3.5 w-3.5" />} onClick={copyLink}>
              {copied ? 'Tautan tersalin' : 'Salin tautan pelacakan'}
            </Button>
          </div>
        )}

        <HeroBanner
          size="sm"
          image={report.image_signed_url || '/images/hero-lobby.jpg'}
          eyebrow={`Lacak Laporan · ${report.report_code}`}
          title={report.item_name}
          subtitle={`${place}${report.created_at ? ` · Dilaporkan ${formatDate(report.created_at)}` : ''}`}
          actions={
            <>
              <Button variant="outline" className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white" icon={<Copy className="h-4 w-4" />} onClick={copyLink}>
                {copied ? 'Tersalin' : 'Salin tautan'}
              </Button>
              <Button variant="outline" className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white" onClick={() => navigate('/report')}>
                Laporkan barang lain
              </Button>
            </>
          }
        >
          <Badge tone={reportStatusTone(report.status)}>{REPORT_STATUS_LABELS[report.status] ?? report.status}</Badge>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[1.1px] text-white/85 backdrop-blur-sm">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#FFB59F]" /> Tanpa akun · {report.report_code}
          </span>
        </HeroBanner>

        {/* SURAT TANDA KEHILANGAN — terbit otomatis setelah klaim disetujui admin */}
        {approvedClaim && approvedClaim.certificate_code && (
          <section aria-label="Surat Tanda Kehilangan" className="overflow-hidden rounded-2xl border border-[#DCDCDC] bg-white shadow-[0_18px_44px_-34px_rgba(28,28,28,0.35)]">
            <div className="grid gap-0 lg:grid-cols-[1.35fr_1fr]">
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF6EF] text-[#1F8A55]">
                    <FileCheck2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#1F8A55]">Surat Tanda Kehilangan · Disetujui</p>
                    <h2 className="text-[22px] font-bold leading-tight tracking-[-0.015em]">Tanda pengambilan barang Anda</h2>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#555]">
                  Klaim Anda untuk <b className="text-ink">{approvedClaim.found_item_name || report.item_name}</b> telah disetujui petugas. Bawa surat ini atau sebutkan kode verifikasi kepada resepsionis <b className="text-ink">{report.property_name || 'hotel'}</b> beserta identitas resmi (KTP/paspor).
                </p>
                <dl className="mt-4">
                  <DetailRow label="Nama barang">
                    {approvedClaim.found_item_name || report.item_name}
                    {approvedClaim.item_code && <span className="ml-1 font-mono text-xs text-[#707070]">({approvedClaim.item_code})</span>}
                  </DetailRow>
                  <DetailRow label="Kode laporan"><span className="font-mono">{report.report_code}</span></DetailRow>
                  <DetailRow label="Properti">{place || '-'}</DetailRow>
                  <DetailRow label="Disetujui">
                    {approvedClaim.certificate_issued_at || approvedClaim.reviewed_at
                      ? formatDateTime((approvedClaim.certificate_issued_at || approvedClaim.reviewed_at) as string)
                      : '-'}
                  </DetailRow>
                  {approvedClaim.return_status && (
                    <DetailRow label="Status pengembalian">
                      <Badge tone={returnStatusTone(approvedClaim.return_status)}>{RETURN_STATUS_LABELS[approvedClaim.return_status] ?? approvedClaim.return_status}</Badge>
                    </DetailRow>
                  )}
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-[#707070]">
                  {approvedClaim.certificate_email_status === 'sent' ? (
                    <>Surat telah dikirim ke email <b className="text-ink">{approvedClaim.certificate_email_to || 'Anda'}</b>. Anda juga dapat mencetak atau menyimpannya sebagai PDF dari halaman ini.</>
                  ) : (
                    <>Email belum terkirim — Anda tetap dapat mencetak surat ini atau menunjukkan kode verifikasi di samping langsung ke resepsionis.</>
                  )}
                </p>
              </div>
              <div className="flex flex-col justify-between gap-4 border-t border-[#EEEEEE] bg-[#1C1C1C] p-5 text-white sm:p-6 lg:border-l lg:border-t-0">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-white/60">Kode verifikasi</p>
                  <p className="mt-2 select-all font-mono text-[26px] font-bold tracking-[0.08em] sm:text-[30px]">{approvedClaim.certificate_code}</p>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">Tunjukkan kode ini kepada resepsionis. Petugas mencocokkannya dengan data klaim di sistem sebelum menyerahkan barang.</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => printCertificate(approvedClaim)}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-ink transition-colors hover:bg-white/90"
                  >
                    <Printer className="h-4 w-4" /> Cetak / Simpan PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => copyCode(approvedClaim.certificate_code as string)}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/40 px-4 text-sm font-bold text-white transition-colors hover:bg-white/10"
                  >
                    {copiedCode ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copiedCode ? 'Kode tersalin' : 'Salin kode'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
          {/* Kandidat AI */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[1.296px] text-[#707070]">AI Matching</p>
                <h2 className="mt-1 text-[24px] font-bold tracking-[-0.015em]">Kandidat barang temuan</h2>
              </div>
              {matches.length > 0 && <span className="text-xs text-[#707070]">{matches.length} kandidat teratas · diurutkan skor gabungan</span>}
            </div>

            {matches.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<PackageSearch className="h-5 w-5" />}
                  title="Belum ada kandidat yang cukup mirip"
                  description="AI belum menemukan barang temuan yang cocok dengan laporan Anda. Petugas tetap meninjau laporan ini — simpan tautan halaman dan cek kembali nanti."
                />
              </Card>
            ) : (
              <div className="space-y-4">
                {matches.map((m) => (
                  <MatchCard key={m.id} match={m} perspective="guest" onClaim={openClaim} />
                ))}
                <p className="px-1 text-xs leading-relaxed text-[#707070]">
                  AI hanya memberi rekomendasi. Tombol <b>Submit claim</b> tersedia pada kandidat yang belum ditolak petugas; verifikasi kepemilikan tetap dilakukan Admin hotel sebelum barang diserahkan.
                </p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            <Card className="overflow-hidden">
              <CardHeader title="Ringkasan laporan" subtitle={report.report_code} />
              <div className="p-4">
                {report.image_signed_url && (
                  <div className="mb-4 overflow-hidden rounded-[14px] border border-[#EEEEEE] bg-[#F2F2F2]">
                    <img src={report.image_signed_url} alt={report.item_name} className="max-h-56 w-full object-cover" />
                  </div>
                )}
                <dl>
                  <DetailRow label="Kode laporan"><span className="font-mono">{report.report_code}</span></DetailRow>
                  <DetailRow label="Barang">{report.item_name}</DetailRow>
                  <DetailRow label="Kategori">{report.category}</DetailRow>
                  {(report.color || report.brand) && <DetailRow label="Warna / Merek">{[report.color, report.brand].filter(Boolean).join(' · ')}</DetailRow>}
                  <DetailRow label="Properti">{place || '-'}</DetailRow>
                  <DetailRow label="Tanggal hilang">{formatDate(report.lost_date)}</DetailRow>
                  {report.lost_location && <DetailRow label="Lokasi terakhir">{report.lost_location}</DetailRow>}
                  <DetailRow label="Kontak Anda">{contactText || '-'}</DetailRow>
                  <DetailRow label="Dilaporkan">{report.created_at ? formatDateTime(report.created_at) : '-'}</DetailRow>
                </dl>
                <div className="mt-4 rounded-[14px] bg-[#FAFAFA] p-3 text-xs leading-relaxed text-[#555]">
                  <span className="font-bold text-ink">Deskripsi:</span> {report.description}
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader title="Status klaim & pengembalian" subtitle={activeClaim ? 'Diperbarui otomatis oleh petugas hotel' : 'Belum ada klaim diajukan'} />
              <div className="space-y-4 p-4">
                {claims.length === 0 ? (
                  <ol className="space-y-4">
                    {[
                      { icon: <CheckCircle2 className="h-4 w-4" />, title: 'Laporan diterima', text: 'Kode laporan dibuat & AI matching dijalankan.', done: true },
                      { icon: <PackageSearch className="h-4 w-4" />, title: 'Pilih kandidat & ajukan klaim', text: 'Klik "Submit claim" pada kandidat yang Anda yakini milik Anda, lalu tulis bukti identifikasi.', done: false },
                      { icon: <Clock className="h-4 w-4" />, title: 'Verifikasi petugas', text: 'Admin hotel memeriksa klaim: Approve (siap diambil/dikirim) atau Reject + alasan.', done: false },
                      { icon: <MapPin className="h-4 w-4" />, title: 'Pengembalian & selesai', text: 'Pantau status Ready for Collection / Shipped hingga Returned to Guest.', done: false },
                    ].map((s, i) => (
                      <li key={s.title} className="flex gap-3">
                        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', s.done ? 'bg-[#1C1C1C] text-white' : 'bg-[#F2F2F2] text-[#707070]')}>
                          {s.icon}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-ink">{i + 1}. {s.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#707070]">{s.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  claims.map((c) => {
                    const returnLabel = c.return_status ? RETURN_STATUS_LABELS[c.return_status] ?? c.return_status : null;
                    return (
                      <div key={c.id} className="rounded-[14px] border border-[#E3E3E3] bg-white p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-[1.1px] text-[#707070]">Klaim · {c.item_code || '-'}</p>
                            <p className="mt-0.5 text-sm font-bold text-ink">{c.found_item_name || 'Barang temuan'}</p>
                          </div>
                          <Badge tone={claimStatusTone(c.status)}>{CLAIM_STATUS_LABELS[c.status] ?? c.status}</Badge>
                        </div>
                        <p className="mt-2 text-xs text-[#707070]">Diajukan {c.created_at ? formatDateTime(c.created_at) : '-'}</p>
                        {c.verification_details && (
                          <div className="mt-3 rounded-[12px] bg-[#FAFAFA] p-3 text-xs leading-relaxed text-[#555]">
                            <span className="font-bold text-ink">Bukti identifikasi Anda:</span> {c.verification_details}
                          </div>
                        )}
                        {c.review_notes && (
                          <div className="mt-2 rounded-[12px] border border-[#FFD0C2] bg-[#FFF5F1] p-3 text-xs leading-relaxed text-ink">
                            <span className="font-bold">Catatan petugas:</span> {c.review_notes}
                          </div>
                        )}
                        {c.status === 'approved' && (
                          <div className="mt-4 space-y-3 border-t border-[#EEEEEE] pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold uppercase tracking-[1.1px] text-[#707070]">Pengembalian</p>
                              {returnLabel && <Badge tone={returnStatusTone(c.return_status || '')}>{returnLabel}</Badge>}
                            </div>
                            {c.certificate_code && (
                              <p className="rounded-[12px] border border-[#DCDCDC] bg-[#FAFAFA] px-3 py-2 text-xs text-[#555]">
                                Surat Tanda Kehilangan: <span className="font-mono font-bold text-ink">{c.certificate_code}</span>
                              </p>
                            )}
                            {c.return_method && (
                              <p className="text-xs text-[#555]">Metode: <b className="text-ink">{c.return_method === 'shipping' ? 'Dikirim (shipping)' : 'Diambil di properti (pickup)'}</b></p>
                            )}
                            {c.tracking_number && (
                              <p className="text-xs text-[#555]">Nomor resi: <span className="font-mono font-bold text-ink">{c.tracking_number}</span></p>
                            )}
                            {c.return_status === 'ready_for_collection' && (
                              <p className="rounded-[12px] bg-[#EAF6EF] p-3 text-xs leading-relaxed text-[#174A30]">
                                Barang siap diambil di resepsionis properti. Tunjukkan Surat Tanda Kehilangan{' '}
                                {c.certificate_code ? <b className="font-mono">{c.certificate_code}</b> : <>dengan kode laporan <b className="font-mono">{report.report_code}</b></>} dan identitas resmi Anda.
                              </p>
                            )}
                            {c.return_status === 'preparing_for_return' && (
                              <p className="rounded-[12px] bg-[#EEF3FB] p-3 text-xs leading-relaxed text-[#1D4F91]">Petugas sedang menyiapkan barang Anda untuk pengembalian.</p>
                            )}
                            {c.return_status === 'shipped' && (
                              <p className="rounded-[12px] bg-[#FFF5E8] p-3 text-xs leading-relaxed text-[#8A5210]">Barang sedang dikirim ke alamat/ kontak Anda. Simpan nomor resi untuk pelacakan.</p>
                            )}
                            {c.return_status === 'returned_to_guest' && (
                              <p className="rounded-[12px] bg-[#EAF6EF] p-3 text-xs leading-relaxed text-[#174A30]">Barang telah dikembalikan kepada Anda. Kasus ditutup otomatis.</p>
                            )}
                            {c.return_updated_at && <p className="text-[11px] text-[#8A8A8A]">Diperbarui {formatDateTime(c.return_updated_at)}</p>}
                          </div>
                        )}
                        {c.status === 'rejected' && (
                          <p className="mt-3 rounded-[12px] bg-[#FDF2F2] p-3 text-xs leading-relaxed text-[#A0101F]">
                            Klaim ditolak. Anda tetap dapat mengajukan klaim pada kandidat lain yang tersedia di halaman ini.
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Card>

            <div className="flex items-start gap-2.5 rounded-[14px] border border-[#FFD0C2] bg-[#FFF5F1] p-4 text-xs leading-relaxed text-ink">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C95A3A]" />
              <p>
                <b>Simpan tautan ini.</b> Halaman pelacakan bersifat rahasia (token acak) — siapa pun yang memiliki tautan dapat melihat status laporan ini. Petugas tidak akan meminta kata sandi atau data pembayaran.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(claimTarget)}
        onClose={() => { if (!claimBusy) setClaimTarget(null); }}
        title="Ajukan klaim"
        subtitle={claimTarget ? `${claimTarget.found_item_name || claimTarget.item_name || 'Barang temuan'} · ${claimTarget.item_code || ''}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setClaimTarget(null)} disabled={claimBusy}>Batal</Button>
            <Button variant="primary" loading={claimBusy} icon={!claimBusy ? <ArrowRight className="h-4 w-4" /> : undefined} onClick={submitClaim}>
              {claimBusy ? 'Mengirim klaim...' : 'Kirim klaim'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[14px] bg-[#F5F5F5] p-3.5 text-xs leading-relaxed text-[#555]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <p>Jelaskan ciri yang <b>tidak terlihat di foto publik</b> (isi barang, nomor seri, stiker, goresan, atau kelengkapan). Petugas hotel memverifikasi bukti ini sebelum menyetujui klaim. ID kandidat: <span className="font-mono">{claimTarget?.found_item_id?.slice(0, 8)}</span></p>
          </div>
          <Field label="Bukti identifikasi" htmlFor="public-claim-details" required error={claimError} hint="Minimal 10 karakter.">
            <Textarea
              id="public-claim-details"
              rows={5}
              value={details}
              onChange={(e) => { setDetails(e.target.value); if (claimError) setClaimError(null); }}
              placeholder="Contoh: Tas ransel hitam ini milik saya — di dalamnya ada laptop 14 inci dan charger USB-C, resleting samping kanan sedikit rusak."
              invalid={!!claimError}
            />
          </Field>
          {claimBusy && (
            <p className="flex items-center gap-2 text-xs text-[#707070]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Mengirim klaim ke petugas hotel...
            </p>
          )}
        </div>
      </Modal>
    </PublicContainer>
  );
}
