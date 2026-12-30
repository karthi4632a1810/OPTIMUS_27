import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { listPayments } from '@/lib/admin-queries';
import { recordPayment } from '@/lib/payments';
import { notifySafe } from '@/lib/notify';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request) => {
  await requireApi('payments.view');
  return json(await listPayments(new URL(req.url).searchParams));
});
const schema = z.object({
  registration_id: z.string().uuid(), mode: z.enum(['upi', 'qr', 'bank', 'cash']), amount: z.coerce.number().positive(),
  reference: z.string().trim().max(80).optional().or(z.literal('')), paid_at: z.string().optional().or(z.literal('')), remarks: z.string().max(500).optional().or(z.literal('')),
  screenshot_key: z.string().regex(/^private\/payment-proofs\//).optional().or(z.literal('')),
});
export const POST = handle(async (req: Request) => {
  const u = await requireApi('payments.record');
  const b = schema.parse(await body(req));
  const before = await db.one<any>('select status from registrations where id = $1', [b.registration_id]);
  const p = await recordPayment({ regId: b.registration_id, mode: b.mode, amount: b.amount, reference: b.reference || null, paidAt: b.paid_at ? `${b.paid_at}T12:00:00+05:30` : null, remarks: b.remarks || null, screenshotKey: b.screenshot_key || null }, u);
  const after = await db.one<any>('select status from registrations where id = $1', [b.registration_id]);
  if (before?.status !== 'confirmed' && after?.status === 'confirmed') notifySafe(b.registration_id, 'registration_confirmed');
  return json(p, 201);
});
