import crypto from 'node:crypto';
import { db, one, Queryable } from './db';
import { HttpError, AdminUser } from './auth';
import { audit, regHistory } from './audit';
import { refreshStatus } from './registrations';
import { round2 } from './format';

export async function nextTxnCode(q: Queryable) {
  const [{ n }] = await q.query<{ n: number }>(`select nextval('payment_seq')::int as n`);
  return `TXN-${String(n).padStart(6, '0')}`;
}

async function balance(q: Queryable, regId: string) {
  return one<any>(q, 'select * from registration_balances where registration_id = $1', [regId]);
}

/** Delegate-submitted UPI / QR / bank transfer proof — always pending until a finance admin verifies it. */
export async function submitManualPayment(args: { regId: string; mode: string; amount: number; reference: string; screenshotKey: string | null }) {
  if (!['upi', 'qr', 'bank'].includes(args.mode)) throw new HttpError(422, 'Unsupported payment mode');
  return db.tx(async (q) => {
    const reg = await one<any>(q, 'select * from registrations where id = $1 for update', [args.regId]);
    if (!reg || reg.status === 'cancelled') throw new HttpError(404, 'Registration not found');
    const b = await balance(q, args.regId);
    const pendingProofs = await one<{ s: number }>(q, `select coalesce(sum(amount),0) as s from payments where registration_id = $1 and status = 'awaiting_verification'`, [args.regId]);
    const due = round2(Number(b.balance_due) - Number(pendingProofs!.s));
    if (due <= 0) throw new HttpError(409, 'There is no outstanding balance (or a payment is already awaiting verification).');
    if (args.amount <= 0 || args.amount > due + 0.001) throw new HttpError(422, `Amount must be between ₹1 and the outstanding balance of ₹${due}.`);
    const dupRef = await one(q, `select 1 from payments where lower(reference) = lower($1) and status in ('awaiting_verification','verified')`, [args.reference]);
    if (dupRef) throw new HttpError(409, 'This transaction reference has already been submitted.');
    const code = await nextTxnCode(q);
    const [p] = await q.query<any>(
      `insert into payments(txn_code, registration_id, mode, amount, reference, screenshot_url, status, submitted_by)
       values ($1,$2,$3,$4,$5,$6,'awaiting_verification','delegate') returning *`,
      [code, args.regId, args.mode, round2(args.amount), args.reference, args.screenshotKey],
    );
    await regHistory(q, args.regId, 'payment_submitted', { txn: code, mode: args.mode, amount: p.amount, reference: args.reference }, null);
    return p;
  });
}

export async function verifyPayment(paymentId: string, decision: 'verify' | 'reject', remarks: string | null, actor: AdminUser, amountOverride?: number) {
  return db.tx(async (q) => {
    const p = await one<any>(q, 'select * from payments where id = $1 for update', [paymentId]);
    if (!p) throw new HttpError(404, 'Payment not found');
    if (p.status !== 'awaiting_verification') throw new HttpError(409, `Payment is already ${p.status.replace('_', ' ')}`);
    if (decision === 'reject' && !remarks) throw new HttpError(422, 'Please give a reason for rejecting this payment.');
    const amount = decision === 'verify' && amountOverride != null ? round2(amountOverride) : Number(p.amount);
    await q.query(
      `update payments set status = $2, amount = $3, verified_by = $4, verified_at = now(), paid_at = coalesce(paid_at, created_at), remarks = coalesce($5, remarks), updated_at = now() where id = $1`,
      [paymentId, decision === 'verify' ? 'verified' : 'rejected', amount, actor.id, remarks],
    );
    await regHistory(q, p.registration_id, decision === 'verify' ? 'payment_verified' : 'payment_rejected', { txn: p.txn_code, amount, remarks }, actor);
    await audit(q, actor, 'payment', paymentId, decision, { status: p.status, amount: p.amount }, { status: decision === 'verify' ? 'verified' : 'rejected', amount, remarks });
    await refreshStatus(q, p.registration_id);
    return { registrationId: p.registration_id as string };
  });
}

/** Finance admin records money received directly (cash at desk, bank transfer seen in statement, etc.). */
export async function recordPayment(args: { regId: string; mode: string; amount: number; reference: string | null; paidAt: string | null; remarks: string | null; screenshotKey?: string | null }, actor: AdminUser) {
  if (!['upi', 'qr', 'bank', 'cash'].includes(args.mode)) throw new HttpError(422, 'Unsupported payment mode for manual entry');
  return db.tx(async (q) => {
    const reg = await one<any>(q, 'select * from registrations where id = $1 for update', [args.regId]);
    if (!reg) throw new HttpError(404, 'Registration not found');
    if (reg.status === 'cancelled') throw new HttpError(409, 'Cannot record a payment against a cancelled registration');
    if (!(args.amount > 0)) throw new HttpError(422, 'Enter an amount greater than zero');
    const b = await balance(q, args.regId);
    if (args.amount > Number(b.balance_due) + 0.001) throw new HttpError(422, `Amount exceeds the outstanding balance (₹${b.balance_due}).`);
    const code = await nextTxnCode(q);
    const [p] = await q.query<any>(
      `insert into payments(txn_code, registration_id, mode, amount, reference, screenshot_url, status, submitted_by, created_by, verified_by, verified_at, paid_at, remarks)
       values ($1,$2,$3,$4,$5,$6,'verified','admin',$7,$7,now(),coalesce($8::timestamptz, now()),$9) returning *`,
      [code, args.regId, args.mode, round2(args.amount), args.reference, args.screenshotKey ?? null, actor.id, args.paidAt, args.remarks],
    );
    await regHistory(q, args.regId, 'payment_recorded', { txn: code, mode: args.mode, amount: p.amount }, actor);
    await audit(q, actor, 'payment', p.id, 'record', undefined, { txn: code, mode: args.mode, amount: p.amount, registration: reg.reg_code });
    await refreshStatus(q, args.regId);
    return p;
  });
}

export async function recordRefund(args: { paymentId: string; amount: number; reason: string; viaGateway: boolean }, actor: AdminUser) {
  const p = await db.one<any>('select * from payments where id = $1', [args.paymentId]);
  if (!p) throw new HttpError(404, 'Payment not found');
  if (p.status !== 'verified') throw new HttpError(409, 'Only verified payments can be refunded');
  const [{ refunded }] = await db.query<{ refunded: number }>(`select coalesce(sum(amount),0) as refunded from refunds where payment_id = $1 and status <> 'failed'`, [p.id]);
  const max = round2(Number(p.amount) - Number(refunded));
  if (!(args.amount > 0) || args.amount > max + 0.001) throw new HttpError(422, `Refund must be between ₹1 and ₹${max}.`);
  let gatewayRefundId: string | null = null;
  let status: 'processed' | 'initiated' = 'processed';
  if (args.viaGateway) {
    if (p.mode !== 'gateway' || !p.gateway_payment_id) throw new HttpError(422, 'Gateway refunds are only possible for online gateway payments');
    const { createGatewayRefund } = await import('./razorpay');
    const r = await createGatewayRefund(p.gateway_payment_id, args.amount, { reason: args.reason, txn: p.txn_code });
    gatewayRefundId = r.id;
    status = r.status === 'processed' ? 'processed' : 'initiated';
  }
  return db.tx(async (q) => {
    const [{ n }] = await q.query<{ n: number }>(`select nextval('payment_seq')::int as n`);
    const [rf] = await q.query<any>(
      `insert into refunds(refund_code, payment_id, registration_id, amount, reason, method, gateway_refund_id, status, processed_at, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8, case when $8 = 'processed' then now() end, $9) returning *`,
      [`RFD-${String(n).padStart(6, '0')}`, p.id, p.registration_id, round2(args.amount), args.reason, args.viaGateway ? 'gateway' : 'manual', gatewayRefundId, status, actor.id],
    );
    await regHistory(q, p.registration_id, 'refund_recorded', { refund: rf.refund_code, amount: rf.amount, reason: args.reason, status }, actor);
    await audit(q, actor, 'refund', rf.id, 'create', undefined, rf);
    await refreshStatus(q, p.registration_id);
    return rf;
  });
}

export function hmacHex(secret: string, data: string) {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}
export function safeEqual(a: string, b: string) {
  const A = Buffer.from(a), B = Buffer.from(b);
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}
