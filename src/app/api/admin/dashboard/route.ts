import { json, handle } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { getActiveEvent } from '@/lib/event';
import { dashboardData, financeSummary } from '@/lib/finance';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request) => {
  await requireApi(['dashboard.view', 'finance.view']);
  const sp = new URL(req.url).searchParams;
  const ev = await getActiveEvent();
  const f = { eventId: ev.id, from: sp.get('from') || null, to: sp.get('to') || null, categoryId: sp.get('category_id') || null, workshopId: sp.get('workshop_id') || null };
  if (sp.get('scope') === 'finance') return json(await financeSummary(f));
  return json(await dashboardData(f));
});
