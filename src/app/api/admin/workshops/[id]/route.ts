import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { saveWorkshop } from '@/lib/workshop-admin';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
type P = { params: Promise<{ id: string }> };
export const PATCH = handle(async (req: Request, { params }: P) => json(await saveWorkshop((await params).id, await body(req), await requireApi('workshops.manage'))));
export const DELETE = handle(async (_req: Request, { params }: P) => {
  const u = await requireApi('workshops.manage');
  const id = (await params).id;
  const used = await db.one<any>('select count(*)::int as n from registration_workshops where workshop_id = $1', [id]);
  if (used!.n > 0) throw new HttpError(409, 'This workshop has bookings. Close registration and unpublish it instead of deleting.');
  const before = await db.one('select * from workshops where id = $1', [id]);
  await db.query('delete from workshops where id = $1', [id]);
  await audit(null, u, 'workshop', id, 'delete', before);
  return json({ ok: true });
});
