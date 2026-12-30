import { json, handle } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { assertWorkshopScope, workshopParticipants } from '@/lib/workshop-admin';
import { db } from '@/lib/db';
import { SEAT_COUNTS_SQL } from '@/lib/workshops';
export const dynamic = 'force-dynamic';
export const GET = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('workshops.view');
  const id = (await params).id;
  assertWorkshopScope(u, id);
  const workshop = await db.one(`select w.*, ${SEAT_COUNTS_SQL} from workshops w where w.id = $1`, [id]);
  return json({ workshop, rows: await workshopParticipants(id) });
});
