import { db } from './db';

export interface Filters {
  eventId: string;
  from?: string | null; // YYYY-MM-DD (IST)
  to?: string | null;
  categoryId?: string | null;
  workshopId?: string | null;
}

/** Builds an IST date-range predicate on a timestamptz column. */
function range(col: string, f: Filters, params: unknown[]) {
  const parts: string[] = [];
  if (f.from) {
    params.push(f.from);
    parts.push(`${col} >= (($${params.length})::date)::timestamp at time zone 'Asia/Kolkata'`);
  }
  if (f.to) {
    params.push(f.to);
    parts.push(`${col} < ((($${params.length})::date) + 1)::timestamp at time zone 'Asia/Kolkata'`);
  }
  return parts.length ? ' and ' + parts.join(' and ') : '';
}
function dateRange(col: string, f: Filters, params: unknown[]) {
  const parts: string[] = [];
  if (f.from) { params.push(f.from); parts.push(`${col} >= $${params.length}::date`); }
  if (f.to) { params.push(f.to); parts.push(`${col} <= $${params.length}::date`); }
  return parts.length ? ' and ' + parts.join(' and ') : '';
}
function regScope(f: Filters, params: unknown[], alias = 'r') {
  let s = '';
  if (f.categoryId) { params.push(f.categoryId); s += ` and ${alias}.category_id = $${params.length}`; }
  if (f.workshopId) {
    params.push(f.workshopId);
    s += ` and exists(select 1 from registration_workshops x where x.registration_id = ${alias}.id and x.workshop_id = $${params.length} and x.status <> 'cancelled')`;
  }
  return s;
}

/**
 * Separate, non-overlapping measures (no double counting):
 *  - Billed revenue (accrual): price snapshot of non-cancelled registrations.
 *  - Verified collections (cash): payments with status 'verified' only.
 *  - Refunds: processed refunds, never netted inside payments.
 *  - Gateway charges: fee + tax reported by Razorpay on verified payments.
 *  - Other income: income_entries with status 'received'.
 *  - Expenditure: approved expenses (amount) and of that, amount actually paid.
 */
export async function financeSummary(f: Filters) {
  const p1: unknown[] = [f.eventId];
  const billed = await db.one<any>(
    `select coalesce(sum(conference_fee),0) as registration_revenue, coalesce(sum(workshop_total),0) as workshop_revenue,
            coalesce(sum(auto_discount + coupon_discount),0) as discounts, coalesce(sum(waiver_amount),0) as waivers,
            coalesce(sum(tax_amount),0) as tax_billed, coalesce(sum(total_payable),0) as net_billed, count(*)::int as registrations
       from registrations r where r.event_id = $1 and r.status <> 'cancelled' ${range('r.created_at', f, p1)} ${regScope(f, p1)}`,
    p1,
  );
  const p2: unknown[] = [f.eventId];
  const coll = await db.one<any>(
    `select coalesce(sum(p.amount),0) as collected, coalesce(sum(p.gateway_fee + p.gateway_tax),0) as gateway_charges, count(*)::int as n
       from payments p join registrations r on r.id = p.registration_id
      where r.event_id = $1 and p.status = 'verified' ${range('coalesce(p.paid_at, p.verified_at, p.created_at)', f, p2)} ${regScope(f, p2)}`,
    p2,
  );
  const p3: unknown[] = [f.eventId];
  const ref = await db.one<any>(
    `select coalesce(sum(rf.amount),0) as refunds from refunds rf join registrations r on r.id = rf.registration_id
      where r.event_id = $1 and rf.status = 'processed' ${range('rf.processed_at', f, p3)} ${regScope(f, p3)}`,
    p3,
  );
  const p4: unknown[] = [f.eventId];
  const inc = await db.one<any>(
    `select coalesce(sum(amount) filter (where source_type = 'sponsorship'),0) as sponsorship,
            coalesce(sum(amount) filter (where source_type <> 'sponsorship'),0) as other_income
       from income_entries where event_id = $1 and status = 'received' ${dateRange('received_date', f, p4)}`,
    p4,
  );
  const p5: unknown[] = [f.eventId];
  const exp = await db.one<any>(
    `select coalesce(sum(amount) filter (where approval_status = 'approved'),0) as approved_expenses,
            coalesce(sum(amount_paid) filter (where approval_status = 'approved'),0) as expenses_paid,
            coalesce(sum(amount) filter (where approval_status = 'pending'),0) as pending_approval
       from expenses where event_id = $1 ${dateRange('expense_date', f, p5)}`,
    p5,
  );
  const p6: unknown[] = [f.eventId];
  const out = await db.one<any>(
    `select coalesce(sum(b.balance_due),0) as outstanding, count(*) filter (where b.balance_due > 0)::int as outstanding_count
       from registrations r join registration_balances b on b.registration_id = r.id
      where r.event_id = $1 and r.status <> 'cancelled' ${regScope(f, p6)}`,
    p6,
  );
  const collected = Number(coll!.collected);
  const gross = collected + Number(inc!.sponsorship) + Number(inc!.other_income);
  const refunds = Number(ref!.refunds);
  const gw = Number(coll!.gateway_charges);
  return {
    registrationRevenue: Number(billed!.registration_revenue),
    workshopRevenue: Number(billed!.workshop_revenue),
    discounts: Number(billed!.discounts),
    waivers: Number(billed!.waivers),
    taxBilled: Number(billed!.tax_billed),
    netBilled: Number(billed!.net_billed),
    verifiedCollections: collected,
    sponsorship: Number(inc!.sponsorship),
    otherIncome: Number(inc!.other_income),
    grossCollected: gross,
    outstanding: Number(out!.outstanding),
    outstandingCount: out!.outstanding_count,
    refunds,
    gatewayCharges: gw,
    approvedExpenses: Number(exp!.approved_expenses),
    expensesPaid: Number(exp!.expenses_paid),
    expensesPendingApproval: Number(exp!.pending_approval),
    netIncome: gross - refunds - gw - Number(exp!.approved_expenses),
    availableBalance: gross - refunds - gw - Number(exp!.expenses_paid),
  };
}

export async function dashboardData(f: Filters) {
  const P = () => [f.eventId] as unknown[];
  let p = P();
  const counts = await db.one<any>(
    `select count(*)::int as total,
            count(*) filter (where (r.created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date)::int as today,
            count(*) filter (where r.status = 'confirmed')::int as confirmed,
            count(*) filter (where r.status = 'pending')::int as pending,
            count(*) filter (where r.status = 'cancelled')::int as cancelled
       from registrations r where r.event_id = $1 ${range('r.created_at', f, p)} ${regScope(f, p)}`,
    p,
  );
  p = P();
  const seats = await db.one<any>(
    `select coalesce(sum(booked),0)::int as bookings, coalesce(sum(greatest(capacity - booked,0)),0)::int as available, coalesce(sum(waitlisted),0)::int as waitlisted
       from (select w.capacity,
                    (select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = w.id and rw.status = 'booked' and r.status <> 'cancelled') as booked,
                    (select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = w.id and rw.status = 'waitlisted' and r.status <> 'cancelled') as waitlisted
               from workshops w where w.event_id = $1 and w.is_published) s`,
    p,
  );
  p = P();
  const checkins = await db.one<any>(
    `select count(distinct a.registration_id)::int as n from attendance a join registrations r on r.id = a.registration_id where r.event_id = $1 ${regScope(f, p)}`,
    p,
  );
  const fin = await financeSummary(f);

  p = P();
  const dailyRegs = await db.query<any>(
    `select to_char((r.created_at at time zone 'Asia/Kolkata')::date,'YYYY-MM-DD') as day, count(*)::int as registrations,
            count(*) filter (where r.status = 'confirmed')::int as confirmed
       from registrations r where r.event_id = $1 ${range('r.created_at', f, p)} ${regScope(f, p)} group by 1 order by 1`,
    p,
  );
  p = P();
  const dailyRevenue = await db.query<any>(
    `select to_char((coalesce(p.paid_at,p.verified_at,p.created_at) at time zone 'Asia/Kolkata')::date,'YYYY-MM-DD') as day, coalesce(sum(p.amount),0) as revenue
       from payments p join registrations r on r.id = p.registration_id
      where r.event_id = $1 and p.status = 'verified' ${range('coalesce(p.paid_at,p.verified_at,p.created_at)', f, p)} ${regScope(f, p)} group by 1 order by 1`,
    p,
  );
  p = P();
  const byCategory = await db.query<any>(
    `select coalesce(c.name,'—') as name, count(*)::int as value from registrations r left join delegate_categories c on c.id = r.category_id
      where r.event_id = $1 and r.status <> 'cancelled' ${range('r.created_at', f, p)} ${regScope(f, p)} group by 1 order by 2 desc`,
    p,
  );
  p = P();
  const validWorkshopId = f.workshopId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(f.workshopId) ? f.workshopId : null;
  const wsFilter = validWorkshopId ? `and w.id = $${p.push(validWorkshopId)}::uuid` : '';
  const byWorkshop = await db.query<any>(
    `select w.title || ' · ' || to_char(w.starts_at at time zone 'Asia/Kolkata','DD Mon HH12AM') as name, w.capacity,
            count(r.id) filter (where rw.status = 'booked')::int as booked, count(r.id) filter (where rw.status = 'waitlisted')::int as waitlisted
       from workshops w left join registration_workshops rw on rw.workshop_id = w.id
       left join registrations r on r.id = rw.registration_id and r.status <> 'cancelled' ${range('r.created_at', f, p)} ${regScope(f, p)}
      where w.event_id = $1 ${wsFilter}
      group by w.id order by booked desc, w.starts_at limit 25`,
    p,
  );
  p = P();
  const paymentStatus = await db.query<any>(
    `select b.payment_status as name, count(*)::int as value from registrations r join registration_balances b on b.registration_id = r.id
      where r.event_id = $1 and r.status <> 'cancelled' ${range('r.created_at', f, p)} ${regScope(f, p)} group by 1 order by 2 desc`,
    p,
  );
  p = P();
  const pInc: unknown[] = [f.eventId];
  const incomeVsExp = await db.query<any>(
    `with inc as (
        select to_char((coalesce(p.paid_at,p.verified_at,p.created_at) at time zone 'Asia/Kolkata')::date,'YYYY-MM-DD') as day, sum(p.amount) as income
          from payments p join registrations r on r.id = p.registration_id where r.event_id = $1 and p.status = 'verified' group by 1
        union all
        select to_char(received_date,'YYYY-MM-DD'), sum(amount) from income_entries where event_id = $1 and status = 'received' group by 1
      ), ex as (
        select to_char(expense_date,'YYYY-MM-DD') as day, sum(amount) as expense from expenses where event_id = $1 and approval_status = 'approved' group by 1
      ), days as (select day from inc union select day from ex)
      select d.day, coalesce((select sum(income) from inc where inc.day = d.day),0) as income, coalesce((select sum(expense) from ex where ex.day = d.day),0) as expense
        from days d where ($2::text is null or d.day >= $2) and ($3::text is null or d.day <= $3) order by d.day`,
    [...pInc, f.from ?? null, f.to ?? null],
  );
  p = P();
  const byInstitution = await db.query<any>(
    `select coalesce(nullif(trim(r.institution),''),'—') as name, count(*)::int as value from registrations r
      where r.event_id = $1 and r.status <> 'cancelled' ${range('r.created_at', f, p)} ${regScope(f, p)} group by 1 order by 2 desc limit 10`,
    p,
  );
  return { counts, seats, checkins: checkins!.n, fin, dailyRegs, dailyRevenue, byCategory, byWorkshop, paymentStatus, incomeVsExp, byInstitution };
}
