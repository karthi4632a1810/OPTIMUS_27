import { db } from './db';
import { getActiveEvent } from './event';

const SORTS: Record<string, string> = {
  created_at: 'r.created_at',
  name: 'lower(r.full_name)',
  reg_code: 'r.reg_code',
  total: 'r.total_payable',
  paid: 'b.net_paid',
  pending: 'b.balance_due',
  institution: 'lower(r.institution)',
  category: 'c.name',
};

export interface RegListParams {
  q?: string | null;
  status?: string | null;
  paymentStatus?: string | null;
  categoryId?: string | null;
  workshopId?: string | null;
  attendance?: string | null; // 'in' | 'out'
  duplicates?: boolean;
  from?: string | null;
  to?: string | null;
  sort?: string | null;
  dir?: string | null;
  page?: number;
  pageSize?: number;
}

export function regParamsFrom(sp: URLSearchParams): RegListParams {
  return {
    q: sp.get('q'), status: sp.get('status'), paymentStatus: sp.get('payment_status'), categoryId: sp.get('category_id'), workshopId: sp.get('workshop_id'),
    attendance: sp.get('attendance'), duplicates: sp.get('duplicates') === '1', from: sp.get('from'), to: sp.get('to'), sort: sp.get('sort'), dir: sp.get('dir'),
    page: Number(sp.get('page') ?? 1), pageSize: Number(sp.get('page_size') ?? 25),
  };
}

export async function listRegistrations(p: RegListParams) {
  const ev = await getActiveEvent();
  const params: unknown[] = [ev.id];
  const w = ['r.event_id = $1'];
  const add = (sql: string, v: unknown) => { params.push(v); w.push(sql.replace('?', `$${params.length}`)); };
  if (p.q) {
    params.push(`%${p.q.trim()}%`);
    const i = params.length;
    w.push(`(r.full_name ilike $${i} or r.reg_code ilike $${i} or r.mobile ilike $${i} or r.email ilike $${i} or r.institution ilike $${i})`);
  }
  if (p.status) add('r.status = ?', p.status);
  if (p.paymentStatus) add('b.payment_status = ?', p.paymentStatus);
  if (p.categoryId) add('r.category_id = ?::uuid', p.categoryId);
  if (p.workshopId) add(`exists(select 1 from registration_workshops x where x.registration_id = r.id and x.workshop_id = ?::uuid and x.status <> 'cancelled')`, p.workshopId);
  if (p.attendance === 'in') w.push('exists(select 1 from attendance a where a.registration_id = r.id)');
  if (p.attendance === 'out') w.push('not exists(select 1 from attendance a where a.registration_id = r.id)');
  if (p.duplicates) w.push('r.duplicate_flag');
  if (p.from) add(`r.created_at >= (?::date)::timestamp at time zone 'Asia/Kolkata'`, p.from);
  if (p.to) add(`r.created_at < (?::date + 1)::timestamp at time zone 'Asia/Kolkata'`, p.to);
  const sort = SORTS[p.sort ?? ''] ?? 'r.created_at';
  const dir = p.dir === 'asc' ? 'asc' : 'desc';
  const size = Math.min(Math.max(p.pageSize ?? 25, 5), 200);
  const page = Math.max(p.page ?? 1, 1);
  const where = w.join(' and ');
  const [{ n }] = await db.query<{ n: number }>(
    `select count(*)::int as n from registrations r join registration_balances b on b.registration_id = r.id where ${where}`,
    params,
  );
  const rows = await db.query<any>(
    `select r.id, r.reg_code, r.created_at, r.title, r.full_name, r.mobile, r.email, r.institution, r.department, r.status, r.duplicate_flag, r.source,
            c.name as category, r.total_payable, b.net_paid, b.balance_due, b.payment_status,
            (select string_agg(w.title || case when rw.status = 'waitlisted' then ' (WL)' else '' end, ', ' order by w.starts_at)
               from registration_workshops rw join workshops w on w.id = rw.workshop_id where rw.registration_id = r.id and rw.status <> 'cancelled') as workshops,
            exists(select 1 from attendance a where a.registration_id = r.id) as checked_in
       from registrations r join registration_balances b on b.registration_id = r.id left join delegate_categories c on c.id = r.category_id
      where ${where} order by ${sort} ${dir} nulls last, r.created_at desc limit ${size} offset ${(page - 1) * size}`,
    params,
  );
  return { rows, total: n, page, pageSize: size };
}

export async function listPayments(sp: URLSearchParams) {
  const ev = await getActiveEvent();
  const params: unknown[] = [ev.id];
  const w = [`r.event_id = $1`, `p.status <> 'created'`];
  const add = (sql: string, v: unknown) => { params.push(v); w.push(sql.replace('?', `$${params.length}`)); };
  const q = sp.get('q');
  if (q) { params.push(`%${q}%`); const i = params.length; w.push(`(p.txn_code ilike $${i} or r.reg_code ilike $${i} or r.full_name ilike $${i} or p.reference ilike $${i} or p.gateway_payment_id ilike $${i} or r.mobile ilike $${i})`); }
  if (sp.get('status')) add('p.status = ?', sp.get('status'));
  if (sp.get('mode')) add('p.mode = ?', sp.get('mode'));
  if (sp.get('from')) add(`p.created_at >= (?::date)::timestamp at time zone 'Asia/Kolkata'`, sp.get('from'));
  if (sp.get('to')) add(`p.created_at < (?::date + 1)::timestamp at time zone 'Asia/Kolkata'`, sp.get('to'));
  const size = Math.min(Number(sp.get('page_size') ?? 25), 200);
  const page = Math.max(Number(sp.get('page') ?? 1), 1);
  const where = w.join(' and ');
  const [{ n }] = await db.query<{ n: number }>(`select count(*)::int as n from payments p join registrations r on r.id = p.registration_id where ${where}`, params);
  const rows = await db.query<any>(
    `select p.*, r.reg_code, r.full_name, r.id as registration_id, r.total_payable, b.balance_due, b.payment_status, u.name as verified_by_name,
            (select coalesce(sum(amount),0) from refunds f where f.payment_id = p.id and f.status <> 'failed') as refunded
       from payments p join registrations r on r.id = p.registration_id join registration_balances b on b.registration_id = r.id
       left join admin_users u on u.id = p.verified_by where ${where}
      order by case when p.status = 'awaiting_verification' then 0 else 1 end, p.created_at desc limit ${size} offset ${(page - 1) * size}`,
    params,
  );
  const [summary] = await db.query<any>(
    `select count(*) filter (where p.status='awaiting_verification')::int as awaiting, coalesce(sum(p.amount) filter (where p.status='awaiting_verification'),0) as awaiting_amount,
            coalesce(sum(p.amount) filter (where p.status='verified'),0) as verified_amount, count(*) filter (where p.status='failed')::int as failed
       from payments p join registrations r on r.id = p.registration_id where r.event_id = $1`, [ev.id]);
  return { rows, total: n, page, pageSize: size, summary };
}
