import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { getRegistrationFull, updateRegistration, findDuplicates } from '@/lib/registrations';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ id: string }> };
export const GET = handle(async (_req: Request, { params }: P) => {
  await requireApi('registrations.view');
  const r = await getRegistrationFull({ id: (await params).id });
  if (!r) throw new HttpError(404, 'Not found');
  const { access_token, ...safe } = r;
  const duplicates = await findDuplicates(db, r.event_id, r.email, r.mobile, r.id);
  const history = await db.query(`select * from registration_history where registration_id = $1 order by created_at desc`, [r.id]);
  const notifications = await db.query(`select * from notification_log where registration_id = $1 order by created_at desc limit 20`, [r.id]);
  return json({ ...safe, duplicates, history, notifications, delegate_link: `/registration/${r.reg_code}?t=${access_token}` });
});
export const PATCH = handle(async (req: Request, { params }: P) => {
  const u = await requireApi('registrations.edit');
  return json(await updateRegistration((await params).id, await body(req), u));
});
