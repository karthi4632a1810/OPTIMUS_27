import { db, one } from './db';
import { AdminUser, HttpError } from './auth';
import { scopeIds } from './workshop-admin';
import { getActiveEvent } from './event';

export async function lookup(u: AdminUser, input: { token?: string; q?: string }) {
  const ev = await getActiveEvent();
  let regs: any[] = [];
  if (input.token) {
    const t = input.token.trim().split('/').pop()!.split('?')[0];
    regs = await db.query<any>(`select id from registrations where checkin_token = $1 and event_id = $2`, [t, ev.id]);
  } else if (input.q && input.q.trim().length >= 3) {
    const q = input.q.trim();
    regs = await db.query<any>(
      `select id from registrations where event_id = $1 and (upper(reg_code) = upper($2) or right(regexp_replace(mobile,'\\D','','g'),10) = right(regexp_replace($2,'\\D','','g'),10) or full_name ilike $3)
        order by (upper(reg_code) = upper($2)) desc, created_at limit 10`,
      [ev.id, q, `%${q}%`],
    );
  }
  const scope = scopeIds(u);
  const out = [];
  for (const { id } of regs) {
    const r = await db.one<any>(
      `select r.id, r.reg_code, r.title, r.full_name, r.mobile, r.institution, r.status, r.include_conference, c.name as category, b.payment_status, b.balance_due
         from registrations r join registration_balances b on b.registration_id = r.id left join delegate_categories c on c.id = r.category_id where r.id = $1`, [id]);
    const workshops = await db.query<any>(
      `select w.id, w.title, w.starts_at, w.ends_at, w.venue, rw.status,
              (select checked_in_at from attendance a where a.registration_id = $1 and a.workshop_id = w.id) as checked_in_at
         from registration_workshops rw join workshops w on w.id = rw.workshop_id where rw.registration_id = $1 and rw.status <> 'cancelled' order by w.starts_at`, [id]);
    const conf = await db.one<any>(`select checked_in_at from attendance where registration_id = $1 and workshop_id is null`, [id]);
    out.push({ ...r, conference_checked_in_at: conf?.checked_in_at ?? null, workshops: scope ? workshops.filter((w) => scope.includes(w.id)) : workshops });
  }
  return out;
}

export async function mark(u: AdminUser, registrationId: string, workshopId: string | null, method: 'qr' | 'manual') {
  const scope = scopeIds(u);
  if (scope && (!workshopId || !scope.includes(workshopId))) throw new HttpError(403, 'You can only check in delegates for your assigned workshops');
  return db.tx(async (q) => {
    const r = await one<any>(q, 'select id, status, include_conference, reg_code, full_name from registrations where id = $1', [registrationId]);
    if (!r) throw new HttpError(404, 'Registration not found');
    if (r.status === 'cancelled') throw new HttpError(409, 'This registration is CANCELLED. Do not admit — refer to the registration desk.');
    if (r.status !== 'confirmed') throw new HttpError(409, 'Registration is NOT CONFIRMED (payment pending). Refer the delegate to the registration desk.');
    if (workshopId) {
      const rw = await one<any>(q, `select status from registration_workshops where registration_id = $1 and workshop_id = $2 and status <> 'cancelled'`, [registrationId, workshopId]);
      if (!rw) throw new HttpError(409, 'This delegate is not registered for this workshop.');
      if (rw.status !== 'booked') throw new HttpError(409, 'This delegate is only on the WAITING LIST for this workshop.');
    } else if (!r.include_conference) {
      throw new HttpError(409, 'This delegate registered for workshops only (no conference registration).');
    }
    const existing = await one<any>(q, `select checked_in_at from attendance where registration_id = $1 and workshop_id is not distinct from $2`, [registrationId, workshopId]);
    if (existing) throw new HttpError(409, `Already checked in at ${new Date(existing.checked_in_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}.`, { duplicate: true });
    const [a] = await q.query<any>(`insert into attendance(registration_id, workshop_id, checked_in_by, method) values ($1,$2,$3,$4) returning *`, [registrationId, workshopId, u.id, method]);
    await q.query(`insert into registration_history(registration_id, action, details, actor_id, actor_label) values ($1,'checked_in',$2,$3,$4)`,
      [registrationId, JSON.stringify({ workshop_id: workshopId, method }), u.id, u.name]);
    return a;
  });
}

export async function stats(u: AdminUser) {
  const ev = await getActiveEvent();
  const scope = scopeIds(u);
  const conf = await db.one<any>(
    `select count(*) filter (where status = 'confirmed' and include_conference)::int as expected,
            (select count(*) from attendance a join registrations r2 on r2.id = a.registration_id where r2.event_id = $1 and a.workshop_id is null)::int as checked_in
       from registrations where event_id = $1`, [ev.id]);
  const ws = await db.query<any>(
    `select w.id, w.title, w.starts_at, w.venue, w.capacity,
            (select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = w.id and rw.status='booked' and r.status='confirmed')::int as expected,
            (select count(*) from attendance a where a.workshop_id = w.id)::int as checked_in
       from workshops w where w.event_id = $1 ${scope ? 'and w.id = any($2::uuid[])' : ''} order by w.starts_at, w.title`, scope ? [ev.id, scope] : [ev.id]);
  return { conference: scope ? null : conf, workshops: ws };
}
