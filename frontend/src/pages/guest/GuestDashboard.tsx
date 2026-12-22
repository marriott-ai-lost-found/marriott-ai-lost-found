import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CalendarClock, ChevronRight, ClipboardList, MapPin, Package, PlusCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { LostReport, NotificationItem } from '../../types';
import type { BadgeTone } from '../../lib/format';
import { REPORT_STATUS_LABELS, formatDate, reportStatusTone, timeAgo } from '../../lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, StatCard } from '../../components/ui';
import HeroBanner, { HeroChip } from '../../components/HeroBanner';
import PropertyImage from '../../components/PropertyImage';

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
    <div className="animate-fade-in space-y-6">
      <HeroBanner
        image="/images/hero-resort.jpg"
        eyebrow="Guest Portal · Marriott Lost & Found"
        title={`Good day, ${user?.full_name?.split(' ')[0] ?? 'Guest'}`}
        subtitle="Pantau laporan kehilangan, kandidat AI, klaim, dan pengembalian barang Anda di satu tempat."
        actions={
          <>
            <Link to="/guest/reports">
              <Button variant="outline" className="border-white/25 bg-white/10 text-white hover:border-gold-300 hover:bg-white/20 hover:text-white">My reports</Button>
            </Link>
            <Link to="/guest/new">
              <Button variant="gold" icon={<PlusCircle className="h-4 w-4" />}>Report a lost item</Button>
            </Link>
          </>
        }
      >
        <HeroChip label="Open reports" value={s.open_reports} icon={<ClipboardList className="h-5 w-5" />} />
        <HeroChip label="Matches found" value={s.matched_reports} icon={<Sparkles className="h-5 w-5" />} />
        <HeroChip label="Returns in progress" value={s.active_returns} icon={<Package className="h-5 w-5" />} />
      </HeroBanner>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="My reports" value={s.my_reports} icon={<ClipboardList className="h-5 w-5" />} hint={`${s.open_reports} masih diproses`} />
        <StatCard label="Matches found" value={s.matched_reports} icon={<Sparkles className="h-5 w-5" />} tone="gold" hint="Laporan dengan kandidat" />
        <StatCard label="Pending claims" value={s.pending_claims} icon={<CalendarClock className="h-5 w-5" />} tone="amber" hint={`${s.approved_claims} klaim disetujui`} />
        <StatCard label="Returns in progress" value={s.active_returns} icon={<Package className="h-5 w-5" />} tone="green" hint="Pengembalian aktif" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 overflow-hidden lg:col-span-2">
          <CardHeader
            title="Recent reports"
            subtitle="Laporan kehilangan terbaru Anda"
            action={
              <Link to="/guest/reports" className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:text-gold-700 hover:underline">
                View all <ArrowRight className="h-3.5 w-3.5" />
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
                <li key={r.id} className="group">
                  <Link to={`/guest/reports/${r.id}`} className="flex w-full min-w-0 items-center gap-4 px-5 py-4 transition hover:bg-gold-50/40">
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 shadow-sm sm:h-[68px] sm:w-24">
                      {r.image_signed_url ? (
                        <img src={r.image_signed_url} alt={r.item_name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      ) : (
                        <PropertyImage city={r.property_city} country={r.property_country} className="h-full w-full transition duration-500 group-hover:scale-105" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/40 to-transparent" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="min-w-0 flex-1 truncate font-semibold text-navy-900">{r.item_name}</p>
                        <Badge tone={reportStatusTone(r.status) as BadgeTone} className="shrink-0">{REPORT_STATUS_LABELS[r.status] ?? r.status}</Badge>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        <span className="font-mono">{r.report_code}</span> · {r.property_name}{r.property_city ? `, ${r.property_city}` : ''}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><MapPin className="h-3 w-3" /> Lost {formatDate(r.lost_date)} · {r.category}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-gold-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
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
                      <p className="text-sm font-semibold text-navy-900">{n.title}</p>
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

      <section className="relative isolate overflow-hidden rounded-3xl bg-navy-950 text-white shadow-lifted">
        <img src="/images/hero-suite.jpg" alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 via-navy-950/90 to-navy-950/30" />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950"><Sparkles className="h-5 w-5" /></div>
            <div>
              <p className="font-display text-xl font-semibold sm:text-2xl">How AI matching works</p>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-navy-100/90">
                Setelah laporan dikirim, AI membandingkan foto (<span className="font-medium text-gold-200">CLIP</span>) dan deskripsi multibahasa Anda dengan barang temuan di seluruh properti. Petugas meninjau kandidat sebelum Anda dapat mengajukan klaim.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-navy-200"><ShieldCheck className="h-3.5 w-3.5 text-gold-300" /> AI hanya merekomendasikan — verifikasi tetap oleh petugas hotel.</p>
            </div>
          </div>
          <Link to="/guest/new" className="shrink-0">
            <Button variant="gold" icon={<PlusCircle className="h-4 w-4" />}>Start a report</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
