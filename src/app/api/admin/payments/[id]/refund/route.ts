import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { recordRefund } from '@/lib/payments';
const schema = z.object({ amount: z.coerce.number().positive(), reason: z.string().trim().min(3, 'Enter a reason').max(500), via_gateway: z.boolean().optional() });
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('refunds.manage');
  const b = schema.parse(await body(req));
  return json(await recordRefund({ paymentId: (await params).id, amount: b.amount, reason: b.reason, viaGateway: !!b.via_gateway }, u), 201);
});
