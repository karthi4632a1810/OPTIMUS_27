import { db } from './db';
import { budgetRows } from './excel';

export async function financeTables(eventId: string, from: string | null, to: string | null) {
  const P = [eventId, from, to];
  const payDate = `(coalesce(p.paid_at,p.verified_at,p.created_at) at time zone 'Asia/Kolkata')::date`;
  const inRange = `($2::date is null or ${payDate} >= $2::date) and ($3::date is null or ${payDate} <= $3::date)`;
  const daily = await db.query<any>(
    `select ${payDate}::text as day, count(*)::int as n, sum(p.amount) as total, sum(p.gateway_fee + p.gateway_tax) as charges
       from payments p join registrations r on r.id = p.registration_id where r.event_id = $1 and p.status = 'verified' and p.amount > 0 and ${inRange} group by 1 order by 1 desc`, P);
  const byMode = await db.query<any>(
    `select p.mode, count(*)::int as n, sum(p.amount) as total from payments p join registrations r on r.id = p.registration_id
      where r.event_id = $1 and p.status = 'verified' and p.amount > 0 and ${inRange} group by 1 order by 3 desc`, P);
  const byCategory = await db.query<any>(
    `select coalesce(c.name,'—') as name, count(*)::int as n, sum(r.conference_fee) as conference, sum(r.workshop_total) as workshops,
            sum(r.auto_discount + r.coupon_discount + r.waiver_amount) as discounts, sum(r.total_payable) as billed, sum(b.net_paid) as collected, sum(b.balance_due) as outstanding
       from registrations r join registration_balances b on b.registration_id = r.id left join delegate_categories c on c.id = r.category_id
      where r.event_id = $1 and r.status <> 'cancelled' and ($2::date is null or (r.created_at at time zone 'Asia/Kolkata')::date >= $2::date) and ($3::date is null or (r.created_at at time zone 'Asia/Kolkata')::date <= $3::date)
      group by 1 order by billed desc`, P);
  const byWorkshop = await db.query<any>(
    `select w.title, w.starts_at, w.capacity, count(rw.id) filter (where rw.status='booked' and r.status<>'cancelled')::int as booked,
            coalesce(sum(rw.fee) filter (where rw.status='booked' and r.status<>'cancelled'),0) as billed
       from workshops w left join registration_workshops rw on rw.workshop_id = w.id left join registrations r on r.id = rw.registration_id
      where w.event_id = $1 group by w.id order by billed desc, w.starts_at`, [eventId]);
  const pending = await db.query<any>(
    `select r.id, r.reg_code, r.full_name, r.mobile, r.total_payable, b.net_paid, b.balance_due, b.payment_status from registrations r join registration_balances b on b.registration_id = r.id
      where r.event_id = $1 and r.status <> 'cancelled' and b.balance_due > 0 order by b.balance_due desc limit 50`, [eventId]);
  const refunds = await db.query<any>(
    `select rf.refund_code, rf.amount, rf.reason, rf.status, rf.created_at, r.reg_code, r.full_name from refunds rf join registrations r on r.id = rf.registration_id where r.event_id = $1 order by rf.created_at desc limit 50`, [eventId]);
  const budget = await budgetRows(eventId);
  return { daily, byMode, byCategory, byWorkshop, pending, refunds, budget };
}
