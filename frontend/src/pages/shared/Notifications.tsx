import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { NotificationItem, Paged } from '../../types';
import { cn, timeAgo } from '../../lib/format';
import { Button, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, Pagination } from '../../components/ui';

export default function NotificationsPage() {
  const [data, setData] = useState<Paged<NotificationItem> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<Paged<NotificationItem>>('/notifications', { page, per_page: 12 }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat notifikasi');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = async (n: NotificationItem) => {
    if (n.is_read) return;
    try {
      await api.patch(`/notifications/${n.id}/read`);
      setData((d) => d ? { ...d, items: d.items.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)), unread: Math.max(0, (d as any).unread - 1) } as any : d);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Gagal menandai notifikasi', 'error');
    }
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      toast.push('Semua notifikasi ditandai sudah dibaca.', 'success');
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Gagal menandai notifikasi', 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Inbox · Status updates"
        title="Notifications"
        subtitle="Semua pembaruan aktivitas laporan, matching, klaim, dan pengembalian Anda."
        actions={<Button variant="outline" icon={<CheckCheck className="h-4 w-4" />} onClick={markAll}>Mark all as read</Button>}
      />
      <Card>
        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<Bell className="h-5 w-5" />} title="Belum ada notifikasi" description="Notifikasi akan muncul ketika ada aktivitas pada laporan atau klaim Anda." />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.items.map((n) => (
                <li key={n.id}>
                  <button onClick={() => markRead(n)} className={cn('flex w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-slate-50', !n.is_read && 'bg-gold-50/40')}>
                    <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', n.is_read ? 'bg-slate-200' : 'bg-gold-500')} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-navy-900">{n.title}</span>
                        <span className="text-xs text-slate-400">{timeAgo(n.created_at)}</span>
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-slate-600">{n.message}</span>
                      {n.report_code && <span className="mt-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{n.report_code}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} perPage={data.per_page} total={data.total} onChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
