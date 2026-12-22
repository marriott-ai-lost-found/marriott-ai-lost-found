import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarClock, CheckCircle2, ChevronRight, ClipboardList, Package, PlusCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { LostReport, NotificationItem } from '../../types';
import type { BadgeTone } from '../../lib/format';
import { REPORT_STATUS_LABELS, formatDate, reportStatusTone, timeAgo } from '../../lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, PageHeader, StatCard } from '../../components/ui';

interface GuestDash {
  stats: { my_reports: number; open_reports: number; matched_reports: number; pending_claims: number; approved_claims: number; active_returns: number };
  recent_reports: LostReport[];
  recent_notifications: NotificationItem[];
}

export default function GuestDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<GuestDash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<GuestDash>('/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingBlock label="Memuat dashboard Anda..." />;
  if (error || !data) return <ErrorState message={error || 'Data tidak tersedia'} onRetry={load} />;

  const s = data.stats;
  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`Good day, ${user?.full_name?.split(' ')[0] ?? 'Guest'}`}
        subtitle="Pantau laporan kehilangan, kandidat AI, klaim, dan pengembalian barang Anda di satu tempat."
        actions={
          <Link to="/guest/new">
            <Button variant="gold" icon={<PlusCircle className="h-4 w-4" />}>Report a lost item</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="My reports" value={s.my_reports} icon={<ClipboardList className="h-5 w-5" />} hint={`${s.open_reports} masih diproses`} />
        <StatCard label="Matches found" value={s.matched_reports} icon={<Sparkles className="h-5 w-5" />} tone="gold" hint="Laporan dengan kandidat" />
        <StatCard label="Pending claims" value={s.pending_claims} icon={<CalendarClock className="h-5 w-5" />} tone="amber" hint={`${s.approved_claims} klaim disetujui`} />
        <StatCard label="Returns in progress" value={s.active_returns} icon={<Package className="h-5 w-5" />} tone="green" hint="Pengembalian aktif" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Recent reports"
            subtitle="Laporan kehilangan terbaru Anda"
            action={
              <Link to="/guest/reports" className="text-sm font-medium text-navy-700 hover:text-gold-700 hover:underline">
                View all
              </Link>
            }
          />
          {data.recent_reports.length === 0 ? (
            <EmptyState
              title="Belum ada laporan kehilangan"
              description="Mulai dengan melaporkan barang yang hilang. AI akan mencocokkannya dengan barang temuan di seluruh properti."
              action={
                <Link to="/guest/new">
                  <Button variant="gold" icon={<PlusCircle className="h-4 w-4" />}>Report a lost item</Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recent_reports.map((r) => (
                <li key={r.id}>
                  <Link to={`/guest/reports/${r.id}`} className="flex w-full min-w-0 items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {r.image_signed_url ? <img src={r.image_signed_url} alt={r.item_name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[10px] text-slate-400">No photo</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="min-w-0 flex-1 truncate font-medium text-navy-900">{r.item_name}</p>
                        <Badge tone={reportStatusTone(r.status) as BadgeTone} className="shrink-0">{REPORT_STATUS_LABELS[r.status] ?? r.status}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {r.report_code} · {r.property_name}{r.property_city ? `, ${r.property_city}` : ''} · Lost {formatDate(r.lost_date)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Notifications"
            action={
              <Link to="/notifications" className="text-sm font-medium text-navy-700 hover:underline">
                View all
              </Link>
            }
          />
          {data.recent_notifications.length === 0 ? (
            <EmptyState icon={<Bell className="h-5 w-5" />} title="Belum ada notifikasi" description="Pembaruan tentang laporan dan klaim Anda akan muncul di sini." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recent_notifications.map((n) => (
                <li key={n.id} className="px-5 py-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.is_read ? 'bg-slate-200' : 'bg-gold-500'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-navy-900">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{n.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.created_at)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 card-base flex flex-col items-start justify-between gap-4 bg-gradient-to-r from-navy-900 to-navy-800 p-6 text-white sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-400"><Sparkles className="h-5 w-5" /></div>
          <div>
            <p className="font-display text-lg font-semibold">How AI matching works</p>
            <p className="mt-1 max-w-2xl text-sm text-navy-100">
              Setelah laporan dikirim, AI membandingkan foto (CLIP) dan deskripsi multibahasa Anda dengan barang temuan di seluruh properti. Petugas meninjau kandidat sebelum Anda dapat mengajukan klaim.
            </p>
          </div>
        </div>
        <Link to="/guest/new" className="shrink-0">
          <Button variant="gold" icon={<CheckCircle2 className="h-4 w-4" />}>Start a report</Button>
        </Link>
      </div>
    </div>
  );
}
