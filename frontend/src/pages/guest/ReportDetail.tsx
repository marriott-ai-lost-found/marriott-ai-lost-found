import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, History, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import type { Claim, LostReport, MatchResult } from '../../types';
import type { BadgeTone } from '../../lib/format';
import { formatDate, formatDateTime, REPORT_STATUS_LABELS, reportStatusTone } from '../../lib/format';
import { Badge, Button, Card, CardHeader, DetailRow, EmptyState, ErrorState, Field, LoadingBlock, Modal, Textarea } from '../../components/ui';
import MatchCard from '../../components/MatchCard';
import HeroBanner from '../../components/HeroBanner';

interface MatchesResponse {
  items: MatchResult[];
  report: { id: string; report_code: string; status: string; item_name: string };
}

export default function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const isGuest = user?.role === 'guest';
  const basePath = isGuest ? '/guest/reports' : user?.role === 'admin' ? '/admin/reports' : '/admin/reports';

  const [report, setReport] = useState<LostReport | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [claimMatch, setClaimMatch] = useState<MatchResult | null>(null);
  const [claimDetails, setClaimDetails] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [rep, m] = await Promise.all([
        api.get<{ item: LostReport }>(`/lost-reports/${id}`),
        api.get<MatchesResponse>(`/lost-reports/${id}/matches`),
      ]);
      setReport(rep.item);
      setMatches(m.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const runMatching = async () => {
    if (!id) return;
    setRunning(true);
    try {
      const res = await api.post<{ results: MatchResult[] }>(`/lost-reports/${id}/matches/run`);
      const best = res.results?.[0];
      toast.push(
        res.results?.length
          ? `AI matching selesai. Kandidat terbaik: ${best?.combined_similarity}% (${best?.match_level}).`
          : 'Belum ada barang temuan untuk dibandingkan.',
        'success',
      );
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'AI matching gagal', 'error');
    } finally {
      setRunning(false);
    }
  };

  const review = async (match: MatchResult, decision: 'approved' | 'rejected') => {
    setReviewingId(match.id);
    try {
      await api.patch(`/matches/${match.id}/review`, { review_status: decision });
      toast.push(decision === 'approved' ? 'Kandidat disetujui. Tamu dapat mengajukan klaim.' : 'Kandidat ditolak.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Gagal meninjau kandidat', 'error');
    } finally {
      setReviewingId(null);
    }
  };

  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimMatch || !id) return;
    if (claimDetails.trim().length < 10) {
      setClaimError('Detail identifikasi tambahan minimal 10 karakter');
      return;
    }
    setClaimError(null);
    setSubmittingClaim(true);
    try {
      await api.post<{ item: Claim }>('/claims', { lost_report_id: id, found_item_id: claimMatch.found_item_id, verification_details: claimDetails.trim() });
      toast.push('Klaim berhasil diajukan dan menunggu verifikasi petugas.', 'success');
      setClaimMatch(null);
      setClaimDetails('');
      // Arahkan tamu ke halaman klaim agar status terbaru langsung terlihat.
      navigate('/guest/claims');
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Gagal mengajukan klaim');
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (loading) return <LoadingBlock label="Memuat detail laporan..." />;
  if (error || !report) return <ErrorState message={error || 'Laporan tidak ditemukan'} onRetry={load} />;

  const canRun = isGuest ? true : user?.role === 'admin' || user?.role === 'global_manager';
  const contact = (report.contact_information ?? {}) as Record<string, string>;

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        size="sm"
        image={report.image_signed_url || '/images/hero-suite.jpg'}
        eyebrow={`${report.report_code} · dilaporkan ${formatDateTime(report.created_at)}`}
        title={report.item_name}
        subtitle={report.description.length > 150 ? `${report.description.slice(0, 150)}…` : report.description}
        actions={
          <>
            <Button variant="outline" className="border-white/25 bg-white/10 text-white hover:border-gold-300 hover:bg-white/20 hover:text-white" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate(basePath)}>
              Back
            </Button>
            {canRun && (
              <Button variant="gold" icon={<RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />} loading={running} onClick={runMatching}>
                {running ? 'AI is matching...' : matches.length ? 'Re-run AI matching' : 'Run AI matching'}
              </Button>
            )}
          </>
        }
      />

      {isGuest ? (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="AI match candidates" subtitle="Diurutkan berdasarkan combined similarity (0.6 × visual + 0.4 × teks). AI hanya memberi rekomendasi; keputusan ada pada petugas." />
            <div className="space-y-4 p-4 sm:p-5">
              {running && (
                <div className="flex items-center gap-3 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-gold-800">
                  <Sparkles className="h-4 w-4 animate-pulse" /> AI sedang memproses foto &amp; deskripsi. Proses pertama bisa memakan waktu hingga 15 detik.
                </div>
              )}
              {!running && matches.length === 0 && (
                <EmptyState
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Belum ada kandidat"
                  description={canRun ? 'Jalankan AI matching untuk mencari barang temuan yang mirip di seluruh properti.' : 'Petugas belum menjalankan AI matching untuk laporan ini.'}
                  action={canRun ? <Button variant="gold" loading={running} onClick={runMatching} icon={<Sparkles className="h-4 w-4" />}>Run AI matching</Button> : undefined}
                />
              )}
              {matches.map((m) => (
                <MatchCard key={m.id} match={m} perspective={isGuest ? 'guest' : 'staff'} onReview={isGuest ? undefined : review} reviewing={reviewingId === m.id} onClaim={isGuest ? (mm) => { setClaimMatch(mm); setClaimDetails(''); setClaimError(null); } : undefined} />
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="p-5">
              {report.image_signed_url ? (
                <img src={report.image_signed_url} alt={report.item_name} className="mb-4 max-h-56 w-full rounded-xl object-cover" />
              ) : (
                <div className="mb-4 flex h-32 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400">No photo uploaded</div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={reportStatusTone(report.status) as BadgeTone}>{REPORT_STATUS_LABELS[report.status] ?? report.status}</Badge>
                <Badge tone="slate">{report.category}</Badge>
              </div>
              <dl className="mt-3 divide-y divide-slate-100">
                <DetailRow label="Report code"><span className="font-mono">{report.report_code}</span></DetailRow>
                <DetailRow label="Property">
                  <span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{report.property_name}{report.property_city ? `, ${report.property_city}` : ''}{report.property_country ? `, ${report.property_country}` : ''}</span>
                </DetailRow>
                {report.lost_location && <DetailRow label="Last location">{report.lost_location}</DetailRow>}
                <DetailRow label="Lost date">{formatDate(report.lost_date)}</DetailRow>
                <DetailRow label="Color / Brand">{[report.color, report.brand].filter(Boolean).join(' · ') || '—'}</DetailRow>
                <DetailRow label="Guest">{report.guest_name} <span className="block text-xs text-slate-500">{report.guest_email}</span></DetailRow>
                {!isGuest && (contact.phone || contact.preferred_contact) && (
                  <DetailRow label="Contact">{contact.phone} {contact.preferred_contact ? `· prefers ${contact.preferred_contact}` : ''}</DetailRow>
                )}
                <DetailRow label="Description"><span className="whitespace-pre-line leading-relaxed">{report.description}</span></DetailRow>
              </dl>
            </div>
          </Card>

          <Card>
            <CardHeader title="How it works" />
            <ol className="space-y-3 p-5 text-sm text-slate-600">
              {[
                ['Report submitted', 'Laporan Anda tercatat dengan kode unik.'],
                ['AI matching', 'CLIP + multilingual sentence transformers menghitung kemiripan.'],
                [isGuest ? 'Staff review' : 'Your review', 'Petugas memverifikasi kandidat sebelum klaim.'],
                [isGuest ? 'Claim & verification' : 'Claim verification', 'Tamu mengajukan klaim dengan detail identifikasi tambahan.'],
                ['Return tracking', 'Pengembalian dipantau hingga barang diterima.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-semibold text-gold-300">{i + 1}</span>
                  <div>
                    <p className="font-medium text-navy-900">{title}</p>
                    <p className="text-xs leading-relaxed text-slate-500">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          {matches.length > 0 && (
            <Card>
              <CardHeader title="Review timeline" />
              <ul className="space-y-3 p-5">
                {matches
                  .filter((m) => m.review_status !== 'pending')
                  .map((m) => (
                    <li key={m.id} className="flex gap-3 text-sm">
                      <History className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div>
                        <p className="text-navy-900">
                          {m.found_item_name} ({m.item_code}) — <span className="font-medium">{m.review_status}</span>
                        </p>
                        <p className="flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3 w-3" /> {formatDateTime(m.reviewed_at)} · {m.reviewed_by_name}</p>
                      </div>
                    </li>
                  ))}
                {matches.every((m) => m.review_status === 'pending') && <li className="text-sm text-slate-500">Belum ada kandidat yang ditinjau petugas.</li>}
              </ul>
            </Card>
          )}

          <p className="px-1 text-xs leading-relaxed text-slate-400">
            Anda dapat langsung mengajukan klaim pada kandidat yang belum ditolak petugas. Petugas tetap memverifikasi bukti kepemilikan sebelum barang dikembalikan. Pantau status di halaman{' '}
            <Link to="/guest/claims" className="font-medium text-navy-600 hover:underline">Claims &amp; Returns</Link>.
          </p>
        </div>
      </div>
      ) : (
        /* Tampilan staf: hanya kartu foto barang + rincian laporan yang sedang ditinjau,
           disusun vertikal (rincian di bawah foto). Tidak ada kandidat barang lain di sini. */
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader title="Foto barang" subtitle="Foto yang diunggah tamu saat melaporkan." />
            <div className="bg-[#F5F5F5] p-4 sm:p-5">
              {report.image_signed_url ? (
                <img src={report.image_signed_url} alt={report.item_name} className="mx-auto max-h-[460px] w-full rounded-[14px] bg-white object-contain" />
              ) : (
                <div className="flex h-72 items-center justify-center rounded-[14px] border border-dashed border-[#D4D4D4] bg-white text-sm text-[#8A8A8A]">Tamu tidak mengunggah foto</div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Rincian informasi" subtitle="Detail laporan kehilangan yang dikirim tamu." />
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={reportStatusTone(report.status) as BadgeTone}>{REPORT_STATUS_LABELS[report.status] ?? report.status}</Badge>
                <Badge tone="slate">{report.category}</Badge>
              </div>
              <dl className="mt-3 divide-y divide-[#F2F2F2]">
                <DetailRow label="Kode laporan"><span className="font-mono">{report.report_code}</span></DetailRow>
                <DetailRow label="Nama barang">{report.item_name}</DetailRow>
                <DetailRow label="Kategori">{report.category}</DetailRow>
                <DetailRow label="Properti">
                  <span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#707070]" />{report.property_name}{report.property_city ? `, ${report.property_city}` : ''}{report.property_country ? `, ${report.property_country}` : ''}</span>
                </DetailRow>
                {report.lost_location && <DetailRow label="Lokasi terakhir">{report.lost_location}</DetailRow>}
                <DetailRow label="Tanggal hilang">{formatDate(report.lost_date)}</DetailRow>
                <DetailRow label="Warna / Merek">{[report.color, report.brand].filter(Boolean).join(' · ') || '—'}</DetailRow>
                <DetailRow label="Tamu / Pelapor">
                  {report.guest_name}
                  <span className="block text-xs text-[#707070]">{report.guest_email}</span>
                </DetailRow>
                {(contact.phone || contact.preferred_contact) && (
                  <DetailRow label="Kontak">
                    {[contact.phone, contact.preferred_contact ? `prefers ${contact.preferred_contact}` : ''].filter(Boolean).join(' · ')}
                  </DetailRow>
                )}
                <DetailRow label="Deskripsi"><span className="whitespace-pre-line leading-relaxed">{report.description}</span></DetailRow>
              </dl>
              <p className="mt-4 rounded-[14px] bg-[#FAFAFA] p-3.5 text-xs leading-relaxed text-[#707070]">
                Kandidat barang temuan dan keputusan setujui/tolak ditinjau di halaman{' '}
                <Link to="/admin/matches" className="font-semibold text-ink underline-offset-4 hover:underline">AI Matches</Link>.
              </p>
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={!!claimMatch}
        onClose={() => setClaimMatch(null)}
        title="Submit a claim"
        subtitle={claimMatch ? `${claimMatch.found_item_name} (${claimMatch.item_code})` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setClaimMatch(null)}>Cancel</Button>
            <Button variant="gold" loading={submittingClaim} onClick={submitClaim}>Submit claim</Button>
          </>
        }
      >
        <form onSubmit={submitClaim} className="space-y-4">
          <div className="rounded-xl bg-navy-50 p-3.5 text-xs leading-relaxed text-navy-800">
            Jelaskan detail yang hanya diketahui pemilik sah, misalnya isi barang, tanda khusus, stiker, goresan, atau nomor seri. Petugas akan memverifikasi klaim Anda.
          </div>
          <Field label="Additional identification details" htmlFor="claim-details" error={claimError} required>
            <Textarea id="claim-details" rows={5} placeholder="e.g. Ada stiker band di sisi depan, kunci gembok kecil di resleting, dan laptop Lenovo di dalamnya." value={claimDetails} onChange={(e) => setClaimDetails(e.target.value)} invalid={!!claimError} maxLength={2000} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
