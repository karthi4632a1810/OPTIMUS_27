import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { WorkshopManager } from '@/components/admin/WorkshopManager';
export default async function Workshops() {
  const u = await requirePage('workshops.view');
  const ev = await getActiveEvent();
  const faculty = await db.query<any>(`select id, coalesce(title || ' ', '') || name as name from faculty where event_id = $1 order by name`, [ev.id]);
  return <WorkshopManager canManage={can(u.role, 'workshops.manage')} faculty={faculty} />;
}
