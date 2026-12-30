import { db, one } from './db';
import { HttpError } from './auth';
import { hmacHex, nextTxnCode, safeEqual } from './payments';
import { regHistory } from './audit';
import { refreshStatus } from './registrations';
import { round2 } from './format';

/**
 * Razorpay integration (server-side only).
 * Flow: create order on server → Checkout on client → verify HMAC signature on server →
 * fetch payment from Razorpay API and confirm it is captured for the right order & amount →
 * mark verified. The webhook independently confirms payments (idempotent), so a delegate who
 * closes the browser after paying is still confirmed. Client-side success alone never marks a payment paid.
 */

const KEY_ID = () => process.env.RAZORPAY_KEY_ID ?? '';
const KEY_SECRET = () => process.env.RAZORPAY_KEY_SECRET ?? '';
export const razorpayConfigured = () => !!(KEY_ID() && KEY_SECRET());
export const razorpayIsTestKey = () => KEY_ID().startsWith('rzp_test_');

async function rzp(path: string, init: RequestInit = {}) {
  if (!razorpayConfigured()) throw new HttpError(503, 'Online payment is not enabled. Configure Razorpay keys (see README › Payments).');
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${KEY_ID()}:${KEY_SECRET()}`).toString('base64'),
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('[razorpay]', path, res.status, data);
    throw new HttpError(502, data?.error?.description ?? 'Payment gateway error. Please try again.');
  }
  return data;
}

export async function createOrderForRegistration(regId: string) {
  const reg = await db.one<any>(
    `select r.*, b.balance_due from registrations r join registration_balances b on b.registration_id = r.id where r.id = $1`,
    [regId],
  );
  if (!reg || reg.status === 'cancelled') throw new HttpError(404, 'Registration not found');
  const due = round2(Number(reg.balance_due));
  if (due <= 0) throw new HttpError(409, 'Nothing is due for this registration.');
  const txn = await db.tx((q) => nextTxnCode(q));
  const order = await rzp('/orders', {
    method: 'POST',
    body: JSON.stringify({
      amount: Math.round(due * 100),
      currency: 'INR',
      receipt: txn,
      notes: { registration_id: reg.id, reg_code: reg.reg_code, txn_code: txn },
    }),
  });
  await db.query(
    `insert into payments(txn_code, registration_id, mode, amount, status, gateway, gateway_order_id, submitted_by)
     values ($1,$2,'gateway',$3,'created','razorpay',$4,'gateway')`,
    [txn, reg.id, due, order.id],
  );
  return {
    keyId: KEY_ID(),
    orderId: order.id as string,
    amount: order.amount as number,
    currency: 'INR',
    name: reg.full_name as string,
    email: reg.email as string,
    contact: reg.mobile as string,
    txn,
  };
}

/** Called after Checkout returns. Signature check + server-side fetch of the payment. */
export async function verifyCheckout(args: { orderId: string; paymentId: string; signature: string }) {
  const expected = hmacHex(KEY_SECRET(), `${args.orderId}|${args.paymentId}`);
  if (!safeEqual(expected, args.signature)) throw new HttpError(400, 'Payment signature could not be verified.');
  const payment = await rzp(`/payments/${encodeURIComponent(args.paymentId)}`);
  return applyGatewayPayment(payment, 'checkout');
}

export async function applyGatewayPayment(payment: any, source: 'checkout' | 'webhook') {
  return db.tx(async (q) => {
    const p = await one<any>(q, 'select * from payments where gateway_order_id = $1 for update', [payment.order_id]);
    if (!p) throw new HttpError(404, 'Unknown order');
    if (p.status === 'verified') return { registrationId: p.registration_id, status: 'verified', already: true };
    const amountOk = Math.round(Number(p.amount) * 100) === Number(payment.amount) && payment.currency === 'INR';
    if (payment.status === 'captured' && amountOk) {
      await q.query(
        `update payments set status = 'verified', gateway_payment_id = $2, gateway_fee = $3, gateway_tax = $4, paid_at = to_timestamp($5), verified_at = now(),
                remarks = $6, updated_at = now() where id = $1`,
        [p.id, payment.id, round2(Number(payment.fee ?? 0) / 100), round2(Number(payment.tax ?? 0) / 100), Number(payment.created_at ?? Date.now() / 1000),
          `Razorpay ${payment.method ?? ''} · confirmed via ${source}`],
      );
      await regHistory(q, p.registration_id, 'payment_verified', { txn: p.txn_code, amount: p.amount, gateway_payment_id: payment.id, source }, null, 'Razorpay');
      await refreshStatus(q, p.registration_id);
      return { registrationId: p.registration_id, status: 'verified' };
    }
    if (payment.status === 'failed') {
      await q.query(`update payments set status = 'failed', gateway_payment_id = coalesce(gateway_payment_id, $2), remarks = $3, updated_at = now() where id = $1 and status = 'created'`,
        [p.id, payment.id, payment.error_description ?? 'Payment failed']);
      return { registrationId: p.registration_id, status: 'failed' };
    }
    // authorized but not captured yet (manual capture accounts) or amount mismatch — leave for webhook / review
    if (!amountOk) await q.query(`update payments set remarks = $2, updated_at = now() where id = $1`, [p.id, `Amount mismatch reported by gateway (${payment.amount} paise)`]);
    return { registrationId: p.registration_id, status: 'pending' };
  });
}

export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  return safeEqual(hmacHex(secret, rawBody), signature);
}

export async function handleWebhook(rawBody: string, eventId: string | null) {
  const evt = JSON.parse(rawBody);
  const id = eventId ?? `${evt.event}:${evt.payload?.payment?.entity?.id ?? evt.payload?.refund?.entity?.id ?? evt.created_at}`;
  const inserted = await db.query(
    `insert into webhook_events(provider, event_id, event_type, payload) values ('razorpay',$1,$2,$3) on conflict (provider, event_id) do nothing returning id`,
    [id, evt.event, rawBody],
  );
  if (!inserted.length) return { duplicate: true };
  const payment = evt.payload?.payment?.entity;
  if ((evt.event === 'payment.captured' || evt.event === 'order.paid' || evt.event === 'payment.failed') && payment?.order_id) {
    await applyGatewayPayment(payment, 'webhook').catch((e) => {
      if (!(e instanceof HttpError && e.status === 404)) throw e;
    });
  }
  if (evt.event?.startsWith('refund.')) {
    const rf = evt.payload?.refund?.entity;
    if (rf?.id)
      await db.query(`update refunds set status = $2, processed_at = case when $2 = 'processed' then now() else processed_at end where gateway_refund_id = $1`,
        [rf.id, evt.event === 'refund.processed' ? 'processed' : evt.event === 'refund.failed' ? 'failed' : 'initiated']);
  }
  await db.query(`update webhook_events set processed_at = now() where provider = 'razorpay' and event_id = $1`, [id]);
  return { ok: true };
}

export async function createGatewayRefund(gatewayPaymentId: string, amount: number, notes: Record<string, string>) {
  return rzp(`/payments/${encodeURIComponent(gatewayPaymentId)}/refund`, {
    method: 'POST',
    body: JSON.stringify({ amount: Math.round(amount * 100), notes }),
  });
}
