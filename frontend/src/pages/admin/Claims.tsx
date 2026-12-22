import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ClipboardCheck, Eye, Mail, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import type { Claim, Paged, Property } from '../../types';
import { CLAIM_STATUS_LABELS, claimStatusTone, cn, formatDateTime, RETURN_STATUS_LABELS, returnStatusTone } from '../../lib/format';
import { Badge, Button, Card, DetailRow, EmptyState, ErrorState, Field, Input, LoadingBlock, TableSkeleton, Modal, PageHeader, Pagination, Select, Textarea } from '../../components/ui';

const PER_PAGE = 10;

interface CertificateEmailResult {
  status: 'sent' | 'failed' | 'not_configured' | 'skipped' | string;
  to?: string | null;
  code?: string | null;
  provider?: string | null;
  error?: string | null;
}

function certEmailNote(em?: CertificateEmailResult | null): string {
  if (!em) return '';
  if (em.status === 'sent') return `Surat dikirim ke email ${em.to || 'tamu'}.`;
  if (em.status === 'not_configured') return 'Email belum terkirim karena penyedia email belum dikonfigurasi.';
  if (em.status === 'skipped') return 'Email belum terkirim karena tamu tidak mencantumkan alamat email.';
  if (em.status === 'failed') return `Pengiriman email gagal${em.error ? `: ${em.error}` : '.'}`;
  return '';
}

export default function ClaimsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<Paged<Claim> | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [active, setActive] = useState<Claim | null>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected' | ''>('');
  const [notes, setNotes] = useState('');
  const [method, setMethod] = useState<'pickup' | 'shipping'>('pickup');
  const [initialStatus, setInitialStatus] = useState('ready_for_collection');
  const [tracking, setTracking] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [certBusy, setCertBusy] = useState(false);
  const [certMsg, setCertMsg] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [lastApproved, setLastApproved] = useState<{ item: string; guest: string; code?: string; emailNote?: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<Claim>>('/claims', { page, per_page: PER_PAGE, status, search: appliedSearch, property_id: propertyFilter }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat klaim');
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

  const openReview = async (claim: Claim) => {
    setActive(claim);
    setDecision('');
    setNotes('');
    setMethod((claim.return_method as 'pickup' | 'shipping') || 'pickup');
    setInitialStatus('ready_for_collection');
    setTracking('');
    setFormError(null);
    setCertMsg(null);
    setCertBusy(false);
    try {
      const res = await api.get<{ item: Claim }>(`/claims/${claim.id}`);
      setActive(res.item);
    } catch {
      /* gunakan data list */
    }
  };

  const sendCertificate = async () => {
    if (!active || active.status !== 'approved') return;
    setCertBusy(true);
    setCertMsg(null);
    try {
      const res = await api.post<{ item: Claim; certificate_email?: CertificateEmailResult | null }>(`/claims/${active.id}/certificate/email`);
      setActive(res.item);
      const note = certEmailNote(res.certificate_email);
      const ok = res.certificate_email?.status === 'sent';
      setCertMsg({ tone: ok ? 'ok' : res.certificate_email?.status === 'failed' ? 'err' : 'warn', text: note || 'Permintaan kirim surat diproses.' });
      toast.push(note || 'Permintaan kirim surat diproses.', ok ? 'success' : 'info');
      void load();
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Gagal mengirim surat ke email';
      setCertMsg({ tone: 'err', text });
      toast.push(text, 'error');
    } finally {
      setCertBusy(false);
    }
  };

  const submitReview = async () => {
    if (!active) return;
    if (!decision) return setFormError('Pilih keputusan: Approve atau Reject');
    if (decision === 'rejected' && notes.trim().length < 3) return setFormError('Alasan penolakan wajib diisi');
    if (decision === 'approved' && initialStatus === 'shipped' && tracking.trim().length < 4) return setFormError('Nomor resi wajib diisi untuk status Shipped');
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await api.patch<{ item: Claim; certificate_email?: CertificateEmailResult | null }>(`/claims/${active.id}/review`, {
        decision,
        review_notes: notes.trim() || undefined,
        return_method: decision === 'approved' ? (initialStatus === 'shipped' ? 'shipping' : method) : undefined,
        initial_return_status: decision === 'approved' ? initialStatus : undefined,
        tracking_number: decision === 'approved' && initialStatus === 'shipped' ? tracking.trim() : undefined,
      });
      if (decision === 'approved') {
        const code = res.item?.certificate_code || '';
        const emailNote = certEmailNote(res.certificate_email);
        toast.push(`Klaim disetujui. Surat Tanda Kehilangan ${code ? `${code} ` : ''}diterbitkan.${emailNote ? ` ${emailNote}` : ''}`, 'success');
        setLastApproved({ item: active.found_item_name || active.item_code || 'item', guest: active.guest_name || 'tamu', code, emailNote });
      } else {
        toast.push('Klaim ditolak. Tamu mendapat notifikasi.', 'success');
      }
      setActive(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses klaim');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Lost & Found Admin · Verification"
        title="Claim verification"
        subtitle="Tinjau detail identifikasi dari tamu, lalu setujui atau tolak klaim. Keputusan tercatat beserta reviewer dan waktunya."
      />
      {lastApproved && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#BFE3CD] bg-[#EAF6EF] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1F8A55] text-white">
              <Check className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">
                Klaim {lastApproved.item} disetujui{lastApproved.code ? ` · Surat Tanda Kehilangan ${lastApproved.code}` : ''}
              </p>
              <p className="mt-0.5 text-xs text-[#4B6B5A]">
                {lastApproved.emailNote ? `${lastApproved.emailNote} ` : ''}Langkah terakhir: atur metode pengambilan/pengiriman hingga barang diterima {lastApproved.guest}. Kasus otomatis ditutup setelah barang diserahkan.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link to="/admin/returns"><Button size="sm" variant="gold" icon={<ArrowRight className="h-3.5 w-3.5" />}>Buka Returns</Button></Link>
            <Button size="sm" variant="ghost" onClick={() => setLastApproved(null)}>Tutup</Button>
          </div>
        </div>
      )}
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
            <Input placeholder="Cari nama barang, kode laporan, kode barang, atau kode STK..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari klaim" />
          </form>
          {user?.role === 'global_manager' && (
            <Select value={propertyFilter} onChange={(e) => { setPage(1); setPropertyFilter(e.target.value); }} className="xl:w-52" aria-label="Filter properti">
              <option value="">All properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.property_name}</option>)}
            </Select>
          )}
          <Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="xl:w-48" aria-label="Filter status klaim">
            <option value="">All claim statuses</option>
            {Object.entries(CLAIM_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<ClipboardCheck className="h-5 w-5" />} title="Tidak ada klaim" description="Klaim dari tamu akan muncul setelah kandidat AI matching disetujui dan tamu mengajukan klaim." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[980px]">
                <thead>
                  <tr>
                    <th>Claim / Item</th>
                    <th>Guest</th>
                    <th>Report</th>
                    <th>Property</th>
                    <th>Submitted</th>
                    <th>Claim status</th>
                    <th>Return</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {c.found_image_url ? <img src={c.found_image_url} alt="" className="h-full w-full object-cover" /> : null}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-navy-900">{c.found_item_name}</p>
                            <p className="font-mono text-xs text-slate-500">{c.item_code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-sm text-slate-700">{c.guest_name}<p className="text-xs text-slate-500">{c.guest_email}</p></td>
                      <td>
                        <span className="font-mono text-xs text-slate-600">{c.report_code}</span>
                        {c.certificate_code && <span className="mt-1 block font-mono text-[11px] font-semibold text-emerald-700">{c.certificate_code}</span>}
                      </td>
                      <td className="text-sm text-slate-600">{c.found_property_name}</td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(c.created_at)}</td>
                      <td><Badge tone={claimStatusTone(c.status)}>{CLAIM_STATUS_LABELS[c.status] ?? c.status}</Badge></td>
                      <td>{c.return_status ? <Badge tone={returnStatusTone(c.return_status)}>{RETURN_STATUS_LABELS[c.return_status] ?? c.return_status}</Badge> : <span className="text-xs text-slate-400">—</span>}</td>
                      <td className="text-right">
                        <Button size="sm" variant={c.status === 'pending' ? 'gold' : 'outline'} icon={<Eye className="h-3.5 w-3.5" />} onClick={() => openReview(c)}>
                          {c.status === 'pending' ? 'Verify' : 'View'}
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
        title={active?.status === 'pending' ? 'Claim verification' : 'Claim details'}
        subtitle={active ? `${active.found_item_name} (${active.item_code}) · Report ${active.report_code}` : undefined}
        size="lg"
        footer={
          active?.status === 'pending' ? (
            <>
              <Button variant="outline" onClick={() => setActive(null)} disabled={submitting}>Cancel</Button>
              <Button variant="primary" loading={submitting} onClick={submitReview} icon={decision === 'rejected' ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}>
                {decision === 'approved' ? 'Confirm approval' : decision === 'rejected' ? 'Confirm rejection' : 'Submit decision'}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setActive(null)}>Close</Button>
          )
        }
      >
        {active && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <div>
                {active.found_image_url ? <img src={active.found_image_url} alt={active.found_item_name} className="w-full rounded-xl object-cover" /> : <div className="flex h-36 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400">No photo</div>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone={claimStatusTone(active.status)}>{CLAIM_STATUS_LABELS[active.status]}</Badge>
                  {active.return_status && <Badge tone={returnStatusTone(active.return_status)}>{RETURN_STATUS_LABELS[active.return_status]}</Badge>}
                </div>
              </div>
              <dl className="divide-y divide-slate-100">
                <DetailRow label="Guest">{active.guest_name} <span className="block text-xs text-slate-500">{active.guest_email}</span></DetailRow>
                <DetailRow label="Lost report"><span className="font-mono text-xs">{active.report_code}</span> · {active.lost_item_name}</DetailRow>
                <DetailRow label="Found item"><span className="font-mono text-xs">{active.item_code}</span> · {active.found_item_name}</DetailRow>
                <DetailRow label="Found item desc.">{active.found_description}{active.color || active.brand ? <span className="mt-1 block text-xs text-slate-500">{[active.color, active.brand].filter(Boolean).join(' · ')}</span> : null}</DetailRow>
                <DetailRow label="Found at">{active.found_property_name}{active.found_city ? `, ${active.found_city}` : ''}{active.found_country ? `, ${active.found_country}` : ''}</DetailRow>
                <DetailRow label="Submitted">{formatDateTime(active.created_at)}</DetailRow>
              </dl>
            </div>

            <div className="rounded-xl border border-gold-200 bg-gold-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gold-800">Guest verification details</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-900">{active.verification_details}</p>
            </div>

            {active.status === 'pending' ? (
              <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-navy-900">Your decision</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => { setDecision('approved'); setFormError(null); }} className={cn('rounded-xl border-2 p-3 text-left transition', decision === 'approved' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300')}>
                    <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><Check className="h-4 w-4 text-emerald-600" /> Approve claim</p>
                    <p className="mt-1 text-xs text-slate-500">Identitas terverifikasi. Barang disiapkan untuk dikembalikan.</p>
                  </button>
                  <button type="button" onClick={() => { setDecision('rejected'); setFormError(null); }} className={cn('rounded-xl border-2 p-3 text-left transition', decision === 'rejected' ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-slate-300')}>
                    <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><X className="h-4 w-4 text-red-600" /> Reject claim</p>
                    <p className="mt-1 text-xs text-slate-500">Detail tidak sesuai. Barang tetap tersimpan.</p>
                  </button>
                </div>
                {decision === 'approved' && (
                  <>
                    <p className="rounded-lg bg-[#EAF6EF] px-3 py-2 text-xs leading-relaxed text-[#174A30]">
                      Setelah disetujui, <b>Surat Tanda Kehilangan</b> dengan kode verifikasi unik terbit otomatis dan dikirim ke email tamu. Tamu membawa surat/kode tersebut ke resepsionis sebagai bukti kepemilikan.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Return method" htmlFor="claim-method" hint="Pickup di properti atau dikirim.">
                        <Select id="claim-method" value={method} onChange={(e) => setMethod(e.target.value as 'pickup' | 'shipping')}>
                          <option value="pickup">Pickup at property</option>
                          <option value="shipping">Shipping</option>
                        </Select>
                      </Field>
                      <Field label="Status pengembalian langsung" htmlFor="claim-initial-status" hint="Persingkat langkah: langsung siap diambil / dikirim.">
                        <Select id="claim-initial-status" value={initialStatus} onChange={(e) => { setInitialStatus(e.target.value); setFormError(null); }}>
                          <option value="ready_for_collection">Ready for Collection — siap diambil</option>
                          <option value="shipped">Shipped — kirim sekarang (wajib resi)</option>
                          <option value="preparing_for_return">Preparing for Return — disiapkan dulu</option>
                          <option value="claim_approved">Claim Approved — proses nanti di Returns</option>
                        </Select>
                      </Field>
                    </div>
                    {initialStatus === 'shipped' && (
                      <Field label="Tracking number (resi)" htmlFor="claim-tracking" required>
                        <Input id="claim-tracking" value={tracking} onChange={(e) => { setTracking(e.target.value); setFormError(null); }} placeholder="e.g. JNE-0099887766" maxLength={255} invalid={!!formError && tracking.trim().length < 4} />
                      </Field>
                    )}
                  </>
                )}
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Quick fill:</span>
                    {['Isi barang sesuai deskripsi tamu. ', 'Ciri khusus & kondisi sesuai foto barang temuan. ', 'Warna dan merek cocok dengan yang dilaporkan. '].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNotes((n) => (n ? `${n.trim()} ${t}` : t).slice(0, 2000))}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-navy-700 transition hover:border-gold-400 hover:bg-gold-50"
                      >
                        + {t.replace(' sesuai deskripsi tamu. ', ' sesuai deskripsi').replace('Ciri khusus & kondisi sesuai foto barang temuan. ', 'Ciri khusus sesuai foto').replace('Warna dan merek cocok dengan yang dilaporkan. ', 'Warna & merek cocok').trim()}
                      </button>
                    ))}
                  </div>
                  <Field label={decision === 'rejected' ? 'Rejection reason' : 'Review notes'} htmlFor="claim-notes" required={decision === 'rejected'} error={formError}>
                    <Textarea id="claim-notes" rows={3} placeholder={decision === 'rejected' ? 'Jelaskan alasan penolakan untuk tamu...' : 'Catatan tambahan untuk tamu (opsional)...'} value={notes} onChange={(e) => setNotes(e.target.value)} invalid={!!formError} maxLength={2000} />
                  </Field>
                </div>
              </div>
            ) : (
              <>
              {active.status === 'approved' && active.certificate_code && (
                <div className="rounded-xl border border-[#DCDCDC] bg-[#FAFAFA] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[1.1px] text-[#707070]">
                        Surat Tanda Kehilangan{active.certificate_issued_at ? ` · ${formatDateTime(active.certificate_issued_at)}` : ''}
                      </p>
                      <p className="mt-1 font-mono text-xl font-bold tracking-[0.06em] text-ink">{active.certificate_code}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#555]">Cocokkan kode ini dengan surat yang dibawa tamu di resepsionis sebelum menyerahkan barang.</p>
                    </div>
                    <Button size="sm" variant="outline" loading={certBusy} onClick={sendCertificate} icon={!certBusy ? <Mail className="h-3.5 w-3.5" /> : undefined}>
                      {certBusy ? 'Mengirim...' : 'Kirim surat ke email'}
                    </Button>
                  </div>
                  {certMsg && (
                    <p className={`mt-3 rounded-lg px-3 py-2 text-xs leading-relaxed ${certMsg.tone === 'ok' ? 'bg-[#EAF6EF] text-[#174A30]' : certMsg.tone === 'err' ? 'bg-[#FDF2F2] text-[#A0101F]' : 'bg-[#FFF5E8] text-[#8A5210]'}`}>
                      {certMsg.text}
                    </p>
                  )}
                  <p className="mt-3 text-xs leading-relaxed text-[#707070]">
                    Kontak tamu: <b className="text-ink">{active.guest_email || '-'}</b>. Tamu dapat melihat, mencetak, dan menyimpan surat sebagai PDF dari halaman pelacakan.
                  </p>
                </div>
              )}
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                <p><span className="font-medium text-navy-900">Decision: </span>{CLAIM_STATUS_LABELS[active.status]}{active.reviewed_by_name ? ` by ${active.reviewed_by_name}` : ''}{active.reviewed_at ? ` · ${formatDateTime(active.reviewed_at)}` : ''}</p>
                {active.review_notes && <p className="mt-1"><span className="font-medium text-navy-900">Notes: </span>{active.review_notes}</p>}
                {active.return_record && (
                  <p className="mt-1"><span className="font-medium text-navy-900">Return: </span>{active.return_record.return_method} · {RETURN_STATUS_LABELS[active.return_record.return_status] ?? active.return_record.return_status}{active.return_record.tracking_number ? ` · Tracking ${active.return_record.tracking_number}` : ''}</p>
                )}
              </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
