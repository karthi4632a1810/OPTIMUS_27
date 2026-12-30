import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { verifyPayment } from '@/lib/payments';
import { notifySafe } from '@/lib/notify';
import { db } from '@/lib/db';
const schema = z.object({ decision: z.enum(['verify', 'reject']), remarks: z.string().max(500).optional().or(z.literal('')), amount: z.coerce.number().positive().optional() });
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('payments.verify');
  const b = schema.parse(await body(req));
  const r = await verifyPayment((await params).id, b.decision, b.remarks || null, u, b.amount);
  const reg = await db.one<any>('select status from registrations where id = $1', [r.registrationId]);
  if (b.decision === 'verify' && reg?.status === 'confirmed') notifySafe(r.registrationId, 'registration_confirmed');
  return json({ ok: true });
});
