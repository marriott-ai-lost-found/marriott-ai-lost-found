import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Package, Truck } from 'lucide-react';
import { api } from '../../lib/api';
import type { Claim, Paged, ReturnRecord } from '../../types';
import { CLAIM_STATUS_LABELS, claimStatusTone, formatDateTime, RETURN_STATUS_LABELS, returnStatusTone } from '../../lib/format';
import { Badge, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, Pagination } from '../../components/ui';
import HeroBanner from '../../components/HeroBanner';

const RETURN_STEPS = ['claim_approved', 'preparing_for_return', 'ready_for_collection', 'returned_to_guest', 'closed'];
const SHIPPING_STEPS = ['claim_approved', 'preparing_for_return', 'shipped', 'returned_to_guest', 'closed'];

function ReturnProgress({ record }: { record: ReturnRecord }) {
  const steps = record.return_method === 'shipping' ? SHIPPING_STEPS : RETURN_STEPS;
  // "Returned to Guest" langsung menutup kasus, jadi semua langkah dianggap selesai.
  const done = record.return_status === 'returned_to_guest' || record.return_status === 'closed';
  const currentIdx = done ? steps.length - 1 : steps.indexOf(record.return_status);
  return (
    <div className="mt-4">
      <div className="flex items-center">
        {steps.map((step, i) => {
          const done = i <= currentIdx;
          return (
            <div key={step} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-semibold ${done ? 'border-navy-900 bg-navy-900 text-gold-300' : 'border-slate-200 bg-white text-slate-400'}`}>
                  {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </div>
                <span className={`w-20 text-center text-[10px] leading-tight ${done ? 'font-medium text-navy-900' : 'text-slate-400'}`}>{RETURN_STATUS_LABELS[step]}</span>
              </div>
              {i < steps.length - 1 && <div className={`mx-1 mb-5 h-0.5 flex-1 rounded ${i < currentIdx ? 'bg-navy-800' : 'bg-slate-200'}`} />}
            </div>
          );
        })}
      </div>
      {(record.tracking_number || record.returned_at) && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          {record.tracking_number && (
            <span className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Tracking: <span className="font-mono font-semibold text-navy-900">{record.tracking_number}</span></span>
          )}
          {record.returned_at && <span>Returned at: <span className="font-medium text-navy-900">{formatDateTime(record.returned_at)}</span></span>}
        </div>
      )}
    </div>
  );
}

export default function MyClaims() {
  const [tab, setTab] = useState<'claims' | 'returns'>('claims');
  const [claims, setClaims] = useState<Paged<Claim> | null>(null);
  const [returns, setReturns] = useState<Paged<ReturnRecord> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'claims') setClaims(await api.get<Paged<Claim>>('/claims', { page, per_page: 6 }));
      else setReturns(await api.get<Paged<ReturnRecord>>('/returns', { page, per_page: 6 }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        size="sm"
        image="/images/hero-hotel-night.jpg"
        eyebrow="Guest Portal · Klaim & pengembalian"
        title="Claims & returns"
        subtitle="Lacak status klaim Anda dan proses pengembalian barang hingga diterima kembali."
      />

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist">
        {(['claims', 'returns'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => { setTab(t); setPage(1); }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t ? 'bg-navy-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {t === 'claims' ? 'My claims' : 'Return tracking'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : tab === 'claims' ? (
        <Card>
          {!claims || claims.items.length === 0 ? (
            <EmptyState
              title="Belum ada klaim"
              description="Setelah petugas menyetujui kandidat AI matching untuk laporan Anda, Anda dapat mengajukan klaim dari halaman detail laporan."
              action={<Link to="/guest/reports" className="text-sm font-semibold text-navy-700 hover:underline">Go to my reports</Link>}
            />
          ) : (
            <>
              <ul className="divide-y divide-slate-100">
                {claims.items.map((c) => (
                  <li key={c.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-4">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          {c.found_image_url ? <img src={c.found_image_url} alt="" className="h-full w-full object-cover" /> : <Package className="m-5 h-6 w-6 text-slate-400" />}
                        </div>
                        <div>
                          <p className="font-semibold text-navy-900">{c.found_item_name} <span className="font-mono text-xs font-normal text-slate-500">({c.item_code})</span></p>
                          <p className="mt-0.5 text-xs text-slate-500">Report {c.report_code} · {c.found_property_name}, {c.found_city}</p>
                          <p className="mt-2 max-w-xl text-sm text-slate-600"><span className="font-medium text-navy-800">Your verification details: </span>{c.verification_details}</p>
                          {c.review_notes && (
                            <p className={`mt-2 rounded-lg px-3 py-2 text-sm ${c.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
                              <span className="font-medium">Staff notes: </span>{c.review_notes}
                            </p>
                          )}
                          {c.status === 'approved' && c.certificate_code && (
                            <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                              <span className="font-medium text-navy-900">Surat Tanda Kehilangan: </span>
                              <span className="font-mono font-semibold text-navy-900">{c.certificate_code}</span> — tunjukkan kode/surat ini ke resepsionis beserta identitas resmi saat mengambil barang.
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge tone={claimStatusTone(c.status)}>{CLAIM_STATUS_LABELS[c.status] ?? c.status}</Badge>
                        <p className="mt-1.5 text-xs text-slate-400">Submitted {formatDateTime(c.created_at)}</p>
                        {c.reviewed_at && <p className="text-xs text-slate-400">Reviewed {formatDateTime(c.reviewed_at)}</p>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination page={claims.page} perPage={claims.per_page} total={claims.total} onChange={setPage} />
            </>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {!returns || returns.items.length === 0 ? (
            <Card><EmptyState icon={<Package className="h-5 w-5" />} title="Belum ada pengembalian" description="Data pengembalian akan muncul setelah klaim Anda disetujui petugas." /></Card>
          ) : (
            <>
              {returns.items.map((r) => (
                <Card key={r.id}>
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-navy-900">{r.found_item_name} <span className="font-mono text-xs font-normal text-slate-500">({r.item_code})</span></p>
                        <p className="mt-0.5 text-xs text-slate-500">Report {r.report_code} · Method: <span className="font-medium capitalize text-navy-800">{r.return_method}</span> · {r.found_property_name}, {r.found_city}</p>
                      </div>
                      <Badge tone={returnStatusTone(r.return_status)}>{RETURN_STATUS_LABELS[r.return_status] ?? r.return_status}</Badge>
                    </div>
                    <ReturnProgress record={r} />
                    {r.notes && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"><span className="font-medium text-navy-800">Notes: </span>{r.notes}</p>}
                    {r.return_status === 'ready_for_collection' && (
                      <p className="mt-3 rounded-lg bg-gold-50 px-3 py-2 text-sm text-gold-800">
                        Silakan ambil barang di <span className="font-semibold">{r.found_property_name}</span>{r.found_property_address ? `, ${r.found_property_address}` : ''}. Tunjukkan Surat Tanda Kehilangan <span className="font-mono font-semibold">{r.certificate_code || r.report_code}</span> kepada petugas.
                      </p>
                    )}
                  </div>
                </Card>
              ))}
              <Card><Pagination page={returns.page} perPage={returns.per_page} total={returns.total} onChange={setPage} /></Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
