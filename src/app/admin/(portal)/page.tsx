import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { Dashboard } from '@/components/admin/Dashboard';
export default async function AdminHome() {
  const u = await requirePage('dashboard.view');
  const ev = await getActiveEvent();
  const cats = await db.query<any>('select id, name from delegate_categories where event_id = $1 order by sort_order', [ev.id]);
  const ws = await db.query<any>(`select id, title || '· '|| to_char(starts_at at time zone 'Asia/Kolkata','DD Mon HH12AM') as title from workshops where event_id = $1 order by starts_at`, [ev.id]);
  return <Dashboard categories={cats} workshops={ws} showFinance={can(u.role, 'finance.view')} />;
}
