import { json, handle, body } from '@/lib/api';
import { HttpError } from '@/lib/auth';
import { verifyCheckout } from '@/lib/razorpay';
import { notifySafe } from '@/lib/notify';
export const POST = handle(async (req: Request) => {
  const b = await body<{ razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }>(req);
  if (!b.razorpay_order_id || !b.razorpay_payment_id || !b.razorpay_signature) throw new HttpError(400, 'Incomplete payment response');
  const r = await verifyCheckout({ orderId: b.razorpay_order_id, paymentId: b.razorpay_payment_id, signature: b.razorpay_signature });
  if (r.status === 'verified' && !('already' in r)) notifySafe(r.registrationId, 'registration_confirmed');
  return json({ status: r.status });
});
