import { json, handle } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { notifyRegistration } from '@/lib/notify';
import { db } from '@/lib/db';
import { regHistory } from '@/lib/audit';
export const POST = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('registrations.edit');
  const id = (await params).id;
  await notifyRegistration(id, 'resend_confirmation');
  await regHistory(db, id, 'confirmation_resent', {}, u);
  const log = await db.query(`select channel, status, detail from notification_log where registration_id = $1 order by created_at desc limit 2`, [id]);
  return json({ ok: true, log });
});
