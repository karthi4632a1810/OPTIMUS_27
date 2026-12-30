import { db, one, Queryable } from './db';
import { HttpError, AdminUser } from './auth';
import { EventRow, getActiveEvent, registrationWindow } from './event';
import { computeQuote, couponProblem, Quote } from './pricing';
import { findConflicts, SEAT_COUNTS_SQL } from './workshops';
import { audit, regHistory } from './audit';
import { randomToken } from './seed';
import { z } from 'zod';

export const delegateSchema = z.object({
  title: z.enum(['Dr.', 'Mr.', 'Ms.', 'Prof.']),
  full_name: z.string().trim().min(2, 'Enter your full name').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
  mobile: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  whatsapp: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit WhatsApp number').optional().or(z.literal('')),
  city: z.string().trim().min(2, 'Enter your city').max(80),
  state: z.string().trim().min(2, 'Select your state').max(80),
  institution: z.string().trim().min(2, 'Enter your institution or medical college').max(200),
  department: z.string().trim().max(120).optional().or(z.literal('')),
  designation: z.string().trim().max(120).optional().or(z.literal('')),
  medical_reg_no: z.string().trim().max(60).optional().or(z.literal('')),
});

export const registrationSchema = delegateSchema.extend({
  category_id: z.string().uuid('Select a delegate category'),
  include_conference: z.boolean(),
  workshop_ids: z.array(z.string().uuid()).max(12),
  join_waitlist: z.array(z.string().uuid()).optional().default([]),
  coupon_code: z.string().trim().toUpperCase().max(40).optional().or(z.literal('')),
  consent: z.literal(true, { message: 'Please accept the terms to continue' }),
});
export type RegistrationInput = z.infer<typeof registrationSchema>;

export const normaliseMobile = (m: string | undefined | null) => (m ? m.replace(/\D/g, '').slice(-10) : '');

async function pricingContext(q: Queryable, ev: EventRow, categoryId: string | null, couponCode: string | null | undefined, lockCoupon = false) {
  const category = categoryId
    ? await one<any>(q, 'select * from delegate_categories where id = $1 and event_id = $2', [categoryId, ev.id])
    : null;
  let coupon: any = null;
  let couponError: string | null = null;
  if (couponCode) {
    coupon = await one<any>(q, `select * from coupons where event_id = $1 and upper(code) = upper($2) ${lockCoupon ? 'for update' : ''}`, [ev.id, couponCode]);
    couponError = couponProblem(coupon);
    if (couponError) coupon = null;
  }
  const rules = await q.query<any>('select * from discount_rules where event_id = $1 and is_active', [ev.id]);
  return { category, coupon, couponError, rules };
}

/** Public/preview quote — no locking, no writes. */
export async function quote(input: { category_id?: string; include_conference: boolean; workshop_ids: string[]; join_waitlist?: string[]; coupon_code?: string }) {
  const ev = await getActiveEvent();
  const ctx = await pricingContext(db, ev, input.category_id ?? null, input.coupon_code);
  const ws = input.workshop_ids.length
    ? await db.query<any>(`select w.*, ${SEAT_COUNTS_SQL} from workshops w where w.event_id = $1 and w.id = any($2::uuid[])`, [ev.id, input.workshop_ids])
    : [];
  const waitSet = new Set(input.join_waitlist ?? []);
  const q = computeQuote({
    includeConference: input.include_conference,
    category: ctx.category,
    workshops: ws.map((w) => ({ id: w.id, title: w.title, fee: w.fee, waitlisted: waitSet.has(w.id) || w.capacity - w.booked <= 0 })),
    coupon: ctx.coupon,
    rules: ctx.rules,
    tax: { enabled: ev.tax_enabled, percent: ev.tax_percent, label: ev.tax_label },
  });
  return { quote: q, couponError: input.coupon_code ? ctx.couponError : null, conflicts: findConflicts(ws).map(([a, b]) => [a.title, b.title]) };
}

async function nextRegCode(q: Queryable, ev: EventRow) {
  const [{ n }] = await q.query<{ n: number }>(`select nextval('registration_seq')::int as n`);
  return `${ev.reg_id_prefix}-${String(n).padStart(5, '0')}`;
}

export async function findDuplicates(q: Queryable, eventId: string, email: string, mobile: string, excludeId?: string) {
  return q.query<any>(
    `select id, reg_code, full_name, email, mobile, status from registrations
      where event_id = $1 and status <> 'cancelled' and (lower(email) = lower($2) or right(regexp_replace(mobile,'\\D','','g'),10) = $3)
        ${excludeId ? 'and id <> $4' : ''}`,
    excludeId ? [eventId, email, normaliseMobile(mobile), excludeId] : [eventId, email, normaliseMobile(mobile)],
  );
}

/**
 * Locks the chosen workshops (SELECT ... FOR UPDATE) and decides booked vs waitlisted.
 * Because the lock is held until COMMIT, concurrent registrations for the same workshop are
 * serialised and can never push bookings above capacity.
 */
async function allocateSeats(q: Queryable, ev: EventRow, workshopIds: string[], waitlistOptIn: Set<string>, opts: { admin: boolean; excludeRegistrationId?: string }) {
  if (!workshopIds.length) return [];
  const ids = [...new Set(workshopIds)].sort();
  const locked = await q.query<any>(`select * from workshops where id = any($1::uuid[]) order by id for update`, [ids]);
  if (locked.length !== ids.length || locked.some((w) => w.event_id !== ev.id)) throw new HttpError(422, 'One or more selected workshops are not available.');
  const conflicts = findConflicts(locked);
  if (conflicts.length)
    throw new HttpError(422, `Workshop timings overlap: “${conflicts[0][0].title}” and “${conflicts[0][1].title}”. Please choose only one of them.`);
  const result: { w: any; status: 'booked' | 'waitlisted'; position: number | null }[] = [];
  for (const w of locked) {
    if (!opts.admin && (!w.is_open || !w.is_published)) throw new HttpError(422, `Registration for “${w.title}” is closed.`);
    const [{ booked }] = await q.query<{ booked: number }>(
      `select count(*)::int as booked from registration_workshops rw join registrations r on r.id = rw.registration_id
        where rw.workshop_id = $1 and rw.status = 'booked' and r.status <> 'cancelled' ${opts.excludeRegistrationId ? 'and r.id <> $2' : ''}`,
      opts.excludeRegistrationId ? [w.id, opts.excludeRegistrationId] : [w.id],
    );
    if (booked < w.capacity) {
      result.push({ w, status: 'booked', position: null });
    } else if (ev.waitlist_enabled && w.waitlist_enabled && (waitlistOptIn.has(w.id) || opts.admin)) {
      const [{ pos }] = await q.query<{ pos: number }>(
        `select coalesce(max(waitlist_position),0)::int + 1 as pos from registration_workshops where workshop_id = $1 and status = 'waitlisted'`,
        [w.id],
      );
      result.push({ w, status: 'waitlisted', position: pos });
    } else {
      throw new HttpError(409, `Sorry — “${w.title}” is now sold out${ev.waitlist_enabled && w.waitlist_enabled ? '. You can join its waiting list instead.' : '.'}`, { soldOut: w.id });
    }
  }
  return result;
}

export async function createRegistration(raw: unknown, actor: AdminUser | null) {
  const input = registrationSchema.parse(raw);
  const isAdmin = !!actor;
  const created = await db.tx(async (q) => {
    const ev = await getActiveEvent(q);
    if (!isAdmin) {
      const win = registrationWindow(ev);
      if (!win.open) throw new HttpError(422, win.reason!);
    }
    if (!input.include_conference && input.workshop_ids.length === 0) throw new HttpError(422, 'Select the conference registration and/or at least one workshop.');
    if (ev.conference_mandatory_for_workshops && input.workshop_ids.length > 0 && !input.include_conference)
      throw new HttpError(422, 'Conference registration is required to book workshops for this event.');

    const ctx = await pricingContext(q, ev, input.category_id, input.coupon_code, true);
    if (!ctx.category || !ctx.category.is_active) throw new HttpError(422, 'Select a valid delegate category.');
    if (ctx.category.requires_medical_reg && !input.medical_reg_no) throw new HttpError(422, 'Medical registration number is required for this category.');
    if (input.coupon_code && ctx.couponError) throw new HttpError(422, ctx.couponError);

    const dups = await findDuplicates(q, ev.id, input.email, input.mobile);
    const exact = dups.find((d) => d.email.toLowerCase() === input.email.toLowerCase() && normaliseMobile(d.mobile) === normaliseMobile(input.mobile));
    if (exact && !isAdmin)
      throw new HttpError(409, `A registration already exists for this email and mobile number (${exact.reg_code}). Please check your confirmation email or contact the organisers to add workshops.`);

    const alloc = await allocateSeats(q, ev, input.workshop_ids, new Set(input.join_waitlist), { admin: isAdmin });
    const qt = computeQuote({
      includeConference: input.include_conference,
      category: ctx.category,
      workshops: alloc.map((a) => ({ id: a.w.id, title: a.w.title, fee: a.w.fee, waitlisted: a.status === 'waitlisted' })),
      coupon: ctx.coupon,
      rules: ctx.rules,
      tax: { enabled: ev.tax_enabled, percent: ev.tax_percent, label: ev.tax_label },
    });

    const regCode = await nextRegCode(q, ev);
    const [reg] = await q.query<any>(
      `insert into registrations (event_id, reg_code, access_token, checkin_token, title, full_name, email, mobile, whatsapp, city, state, institution,
         department, designation, medical_reg_no, category_id, include_conference, status, conference_fee, workshop_total, auto_discount, coupon_id, coupon_code,
         coupon_discount, tax_amount, total_payable, source, duplicate_flag, consent_at, created_by, confirmed_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,now(),$29, case when $18 = 'confirmed' then now() end)
       returning *`,
      [ev.id, regCode, randomToken(), randomToken(18), input.title, input.full_name, input.email, input.mobile, input.whatsapp || null, input.city, input.state,
        input.institution, input.department || null, input.designation || null, input.medical_reg_no || null, input.category_id, input.include_conference,
        qt.total <= 0 && alloc.some((a) => a.status === 'booked') || (qt.total <= 0 && input.include_conference) ? 'confirmed' : 'pending',
        qt.conferenceFee, qt.workshopTotal, qt.autoDiscount, ctx.coupon?.id ?? null, ctx.coupon?.code ?? null, qt.couponDiscount, qt.tax, qt.total,
        isAdmin ? 'manual' : 'online', dups.length > 0, actor?.id ?? null],
    );
    for (const a of alloc)
      await q.query(
        `insert into registration_workshops(registration_id, workshop_id, fee, status, waitlist_position) values ($1,$2,$3,$4,$5)`,
        [reg.id, a.w.id, a.w.fee, a.status, a.position],
      );
    if (ctx.coupon) await q.query('update coupons set used_count = used_count + 1 where id = $1', [ctx.coupon.id]);
    await regHistory(q, reg.id, 'created', {
      source: reg.source, total_payable: qt.total, workshops: alloc.map((a) => ({ title: a.w.title, status: a.status })), duplicate_of: dups.map((d) => d.reg_code),
    }, actor);
    if (actor) await audit(q, actor, 'registration', reg.id, 'create_manual', undefined, { reg_code: reg.reg_code });
    return reg;
  });
  return created;
}

/** Recompute the billed snapshot from currently-booked workshops (used after edits / waitlist promotion). */
export async function recalcRegistration(q: Queryable, regId: string) {
  const reg = await one<any>(q, 'select * from registrations where id = $1 for update', [regId]);
  if (!reg) throw new HttpError(404, 'Registration not found');
  const ev = await one<EventRow>(q, 'select * from events where id = $1', [reg.event_id]);
  const category = reg.category_id ? await one<any>(q, 'select * from delegate_categories where id = $1', [reg.category_id]) : null;
  const coupon = reg.coupon_id ? await one<any>(q, 'select * from coupons where id = $1', [reg.coupon_id]) : null;
  const rules = await q.query<any>('select * from discount_rules where event_id = $1 and is_active', [reg.event_id]);
  const rws = await q.query<any>(
    `select rw.*, w.title from registration_workshops rw join workshops w on w.id = rw.workshop_id where rw.registration_id = $1 and rw.status <> 'cancelled'`,
    [regId],
  );
  // Conference fee stays at the price frozen at registration time; workshop fees use the stored per-booking fee.
  const qt = computeQuote({
    includeConference: reg.include_conference,
    category: category ? { conference_fee: reg.conference_fee, early_bird_fee: null, early_bird_until: null } : null,
    workshops: rws.map((r) => ({ id: r.workshop_id, title: r.title, fee: r.fee, waitlisted: r.status === 'waitlisted' })),
    coupon,
    rules,
    tax: { enabled: ev!.tax_enabled, percent: ev!.tax_percent, label: ev!.tax_label },
    complimentary: reg.is_complimentary,
  });
  await q.query(
    `update registrations set conference_fee=$2, workshop_total=$3, auto_discount=$4, coupon_discount=$5, waiver_amount=$6, tax_amount=$7, total_payable=$8, updated_at=now() where id=$1`,
    [regId, qt.conferenceFee, qt.workshopTotal, qt.autoDiscount, qt.couponDiscount, qt.waiver, qt.tax, qt.total],
  );
  await refreshStatus(q, regId);
  return qt;
}

/** Confirmed = fully paid, complimentary, zero-fee, or manually approved. */
export async function refreshStatus(q: Queryable, regId: string) {
  const r = await one<any>(
    q,
    `select r.status, r.approved_manually, r.is_complimentary, r.total_payable, b.net_paid
       from registrations r join registration_balances b on b.registration_id = r.id where r.id = $1`,
    [regId],
  );
  if (!r || r.status === 'cancelled') return;
  const confirmed = r.is_complimentary || r.approved_manually || Number(r.net_paid) >= Number(r.total_payable) - 0.001;
  const next = confirmed ? 'confirmed' : 'pending';
  if (next !== r.status) {
    await q.query(`update registrations set status = $2, confirmed_at = case when $2 = 'confirmed' then coalesce(confirmed_at, now()) else confirmed_at end, updated_at = now() where id = $1`, [regId, next]);
    await regHistory(q, regId, next === 'confirmed' ? 'confirmed' : 'reverted_to_pending', {}, null, 'System');
  }
  return next;
}

/** Moves waitlisted bookings into freed seats (FIFO), inside the caller's transaction. */
export async function promoteWaitlist(q: Queryable, workshopId: string, actor: AdminUser | null) {
  const w = await one<any>(q, 'select * from workshops where id = $1 for update', [workshopId]);
  if (!w) return [];
  const promoted: string[] = [];
  for (;;) {
    const [{ booked }] = await q.query<{ booked: number }>(
      `select count(*)::int as booked from registration_workshops rw join registrations r on r.id = rw.registration_id
        where rw.workshop_id = $1 and rw.status = 'booked' and r.status <> 'cancelled'`,
      [workshopId],
    );
    if (booked >= w.capacity) break;
    const next = await one<any>(
      q,
      `select rw.* from registration_workshops rw join registrations r on r.id = rw.registration_id
        where rw.workshop_id = $1 and rw.status = 'waitlisted' and r.status <> 'cancelled' order by rw.waitlist_position nulls last, rw.created_at limit 1 for update of rw`,
      [workshopId],
    );
    if (!next) break;
    await q.query(`update registration_workshops set status = 'booked', waitlist_position = null, updated_at = now() where id = $1`, [next.id]);
    await regHistory(q, next.registration_id, 'waitlist_promoted', { workshop: w.title }, actor, actor ? actor.name : 'System');
    await recalcRegistration(q, next.registration_id);
    promoted.push(next.registration_id);
  }
  return promoted;
}

export async function cancelRegistration(regId: string, reason: string, actor: AdminUser) {
  return db.tx(async (q) => {
    const reg = await one<any>(q, 'select * from registrations where id = $1 for update', [regId]);
    if (!reg) throw new HttpError(404, 'Registration not found');
    if (reg.status === 'cancelled') throw new HttpError(409, 'Registration is already cancelled');
    const rws = await q.query<any>(`select * from registration_workshops where registration_id = $1 and status <> 'cancelled'`, [regId]);
    await q.query(`update registrations set status = 'cancelled', cancelled_at = now(), cancel_reason = $2, updated_at = now() where id = $1`, [regId, reason]);
    await q.query(`update registration_workshops set status = 'cancelled', updated_at = now() where registration_id = $1 and status <> 'cancelled'`, [regId]);
    await regHistory(q, regId, 'cancelled', { reason }, actor);
    await audit(q, actor, 'registration', regId, 'cancel', { status: reg.status }, { status: 'cancelled', reason });
    const promoted: string[] = [];
    for (const rw of rws.filter((r) => r.status === 'booked')) promoted.push(...(await promoteWaitlist(q, rw.workshop_id, actor)));
    return { promoted };
  });
}

export const editSchema = delegateSchema.partial().extend({
  category_id: z.string().uuid().optional(),
  include_conference: z.boolean().optional(),
  workshop_ids: z.array(z.string().uuid()).optional(),
  admin_notes: z.string().max(2000).optional().or(z.literal('')),
});

export async function updateRegistration(regId: string, raw: unknown, actor: AdminUser) {
  const input = editSchema.parse(raw);
  return db.tx(async (q) => {
    const before = await one<any>(q, 'select * from registrations where id = $1 for update', [regId]);
    if (!before) throw new HttpError(404, 'Registration not found');
    if (before.status === 'cancelled') throw new HttpError(409, 'Cancelled registrations cannot be edited');
    const ev = await one<EventRow>(q, 'select * from events where id = $1', [before.event_id]);
    const fields = ['title', 'full_name', 'email', 'mobile', 'whatsapp', 'city', 'state', 'institution', 'department', 'designation', 'medical_reg_no', 'admin_notes'] as const;
    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const f of fields) {
      const v = (input as any)[f];
      if (v !== undefined && (v || null) !== before[f]) {
        changes[f] = { from: before[f], to: v || null };
        await q.query(`update registrations set ${f} = $2 where id = $1`, [regId, v || null]);
      }
    }
    if (input.category_id && input.category_id !== before.category_id) {
      const cat = await one<any>(q, 'select * from delegate_categories where id = $1 and event_id = $2', [input.category_id, before.event_id]);
      if (!cat) throw new HttpError(422, 'Invalid category');
      changes.category = { from: before.category_id, to: cat.name };
      await q.query('update registrations set category_id = $2, conference_fee = $3 where id = $1', [regId, cat.id, cat.conference_fee]);
    }
    if (input.include_conference !== undefined && input.include_conference !== before.include_conference) {
      changes.include_conference = { from: before.include_conference, to: input.include_conference };
      const cat = await one<any>(q, 'select * from delegate_categories where id = $1', [input.category_id ?? before.category_id]);
      await q.query('update registrations set include_conference = $2, conference_fee = $3 where id = $1', [regId, input.include_conference, cat?.conference_fee ?? 0]);
    }
    const freed: string[] = [];
    if (input.workshop_ids) {
      const current = await q.query<any>(`select * from registration_workshops where registration_id = $1 and status <> 'cancelled'`, [regId]);
      const want = new Set(input.workshop_ids);
      const have = new Set(current.map((c) => c.workshop_id));
      const toAdd = input.workshop_ids.filter((id) => !have.has(id));
      const toRemove = current.filter((c) => !want.has(c.workshop_id));
      if (ev!.conference_mandatory_for_workshops && input.workshop_ids.length && !(input.include_conference ?? before.include_conference))
        throw new HttpError(422, 'Conference registration is required to book workshops.');
      if (toAdd.length) {
        // validate conflicts across the final selection
        const all = await q.query<any>('select id, title, starts_at, ends_at from workshops where id = any($1::uuid[])', [input.workshop_ids]);
        const c = findConflicts(all);
        if (c.length) throw new HttpError(422, `Workshop timings overlap: “${c[0][0].title}” and “${c[0][1].title}”.`);
        const alloc = await allocateSeats(q, ev!, toAdd, new Set(), { admin: true });
        for (const a of alloc) {
          await q.query(
            `insert into registration_workshops(registration_id, workshop_id, fee, status, waitlist_position) values ($1,$2,$3,$4,$5)
             on conflict (registration_id, workshop_id) do update set status = excluded.status, fee = excluded.fee, waitlist_position = excluded.waitlist_position, updated_at = now()`,
            [regId, a.w.id, a.w.fee, a.status, a.position],
          );
        }
        changes.workshops_added = { from: null, to: alloc.map((a) => `${a.w.title} (${a.status})`) };
      }
      for (const r of toRemove) {
        await q.query(`update registration_workshops set status = 'cancelled', updated_at = now() where id = $1`, [r.id]);
        if (r.status === 'booked') freed.push(r.workshop_id);
      }
      if (toRemove.length) changes.workshops_removed = { from: toRemove.map((r) => r.workshop_id), to: null };
    }
    await q.query('update registrations set updated_at = now() where id = $1', [regId]);
    await recalcRegistration(q, regId);
    for (const wid of freed) await promoteWaitlist(q, wid, actor);
    if (Object.keys(changes).length) {
      await regHistory(q, regId, 'edited', changes, actor);
      await audit(q, actor, 'registration', regId, 'edit', undefined, changes);
    }
    return { changes };
  });
}

export async function approveRegistration(regId: string, actor: AdminUser, note?: string) {
  return db.tx(async (q) => {
    const r = await one<any>(q, 'select * from registrations where id = $1 for update', [regId]);
    if (!r) throw new HttpError(404, 'Registration not found');
    if (r.status === 'cancelled') throw new HttpError(409, 'Cancelled registrations cannot be approved');
    await q.query(`update registrations set approved_manually = true, approved_by = $2, updated_at = now() where id = $1`, [regId, actor.id]);
    await regHistory(q, regId, 'approved', { note: note ?? null }, actor);
    await audit(q, actor, 'registration', regId, 'approve', { status: r.status }, { approved_manually: true, note });
    await refreshStatus(q, regId);
  });
}

export async function setComplimentary(regId: string, actor: AdminUser, reason: string) {
  return db.tx(async (q) => {
    const r = await one<any>(q, 'select * from registrations where id = $1 for update', [regId]);
    if (!r) throw new HttpError(404, 'Registration not found');
    await q.query(`update registrations set is_complimentary = true, updated_at = now() where id = $1`, [regId]);
    await recalcRegistration(q, regId);
    const [{ n }] = await q.query<{ n: number }>(`select nextval('payment_seq')::int as n`);
    await q.query(
      `insert into payments(txn_code, registration_id, mode, amount, status, remarks, submitted_by, created_by, verified_by, verified_at, paid_at)
       values ($1,$2,'complimentary',0,'verified',$3,'admin',$4,$4,now(),now())`,
      [`TXN-${String(n).padStart(6, '0')}`, regId, reason, actor.id],
    );
    await regHistory(q, regId, 'complimentary', { reason }, actor);
    await audit(q, actor, 'registration', regId, 'complimentary', { total_payable: r.total_payable }, { is_complimentary: true, reason });
    await refreshStatus(q, regId);
  });
}

export async function getRegistrationFull(where: { id?: string; code?: string }) {
  const r = await db.one<any>(
    `select r.*, c.name as category_name, b.amount_received, b.amount_refunded, b.net_paid, b.balance_due, b.payment_status,
            e.name as event_name, e.start_date, e.end_date, e.venue_name, e.venue_address
       from registrations r join registration_balances b on b.registration_id = r.id
       left join delegate_categories c on c.id = r.category_id join events e on e.id = r.event_id
      where ${where.id ? 'r.id = $1' : 'r.reg_code = $1'}`,
    [where.id ?? where.code],
  );
  if (!r) return null;
  const workshops = await db.query<any>(
    `select rw.*, w.title, w.speciality, w.starts_at, w.ends_at, w.venue, w.code,
            exists(select 1 from attendance a where a.registration_id = rw.registration_id and a.workshop_id = rw.workshop_id) as attended
       from registration_workshops rw join workshops w on w.id = rw.workshop_id where rw.registration_id = $1 order by w.starts_at`,
    [r.id],
  );
  const payments = await db.query<any>(
    `select p.*, u.name as verified_by_name from payments p left join admin_users u on u.id = p.verified_by where p.registration_id = $1 order by p.created_at`,
    [r.id],
  );
  const refunds = await db.query<any>('select * from refunds where registration_id = $1 order by created_at', [r.id]);
  const attendance = await db.query<any>(
    `select a.*, w.title from attendance a left join workshops w on w.id = a.workshop_id where a.registration_id = $1 order by a.checked_in_at`,
    [r.id],
  );
  return { ...r, workshops, payments, refunds, attendance };
}
