import { z } from 'zod';
import { db } from './db';
import { AdminUser, HttpError } from './auth';
import { WORKSHOP_SCOPED_ROLES } from './rbac';
import { getActiveEvent } from './event';
import { audit } from './audit';
import { promoteWaitlist } from './registrations';
import { SEAT_COUNTS_SQL } from './workshops';

export function scopeIds(u: AdminUser): string[] | null {
  return WORKSHOP_SCOPED_ROLES.includes(u.role) ? u.assigned_workshop_ids ?? [] : null;
}
export function assertWorkshopScope(u: AdminUser, workshopId: string) {
  const s = scopeIds(u);
  if (s && !s.includes(workshopId)) throw new HttpError(403, 'This workshop is not assigned to you');
}

export const workshopSchema = z.object({
  code: z.string().trim().max(20).optional().or(z.literal('')),
  title: z.string().trim().min(2).max(160),
  speciality: z.string().trim().max(120).optional().or(z.literal('')),
  tier: z.enum(['major', 'minor']),
  summary: z.string().trim().max(400).optional().or(z.literal('')),
  description: z.string().trim().max(6000).optional().or(z.literal('')),
  image_url: z.string().regex(/^(\/api\/media\/|https:\/\/)/).optional().or(z.literal('')).nullable(),
  faculty_names: z.string().trim().max(400).optional().or(z.literal('')),
  coordinator_names: z.string().trim().max(400).optional().or(z.literal('')),
  starts_at: z.string().min(10),
  ends_at: z.string().min(10),
  venue: z.string().trim().max(200).optional().or(z.literal('')),
  fee: z.coerce.number().min(0).max(1000000),
  capacity: z.coerce.number().int().min(0).max(5000),
  is_open: z.boolean(),
  waitlist_enabled: z.boolean(),
  is_published: z.boolean(),
  sort_order: z.coerce.number().int().optional(),
  faculty_ids: z.array(z.string().uuid()).optional(),
});

const ist = (s: string) => (/[zZ]|[+-]\d{2}:\d{2}$/.test(s) ? s : `${s.length === 16 ? s + ':00' : s}+05:30`);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 70);

export async function listAdminWorkshops(u: AdminUser) {
  const ev = await getActiveEvent();
  const s = scopeIds(u);
  return db.query<any>(
    `select w.*, ${SEAT_COUNTS_SQL},
            (select count(*) from attendance a where a.workshop_id = w.id)::int as attended,
            coalesce((select sum(rw.fee) from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = w.id and rw.status='booked' and r.status<>'cancelled'),0) as revenue,
            coalesce((select array_agg(faculty_id) from workshop_faculty wf where wf.workshop_id = w.id), '{}') as faculty_ids
       from workshops w where w.event_id = $1 ${s ? 'and w.id = any($2::uuid[])' : ''} order by w.starts_at, w.sort_order, w.title`,
    s ? [ev.id, s] : [ev.id],
  );
}

export async function saveWorkshop(id: string | null, raw: unknown, u: AdminUser) {
  const b = workshopSchema.parse(raw);
  const ev = await getActiveEvent();
  const starts = ist(b.starts_at), ends = ist(b.ends_at);
  if (new Date(ends) <= new Date(starts)) throw new HttpError(422, 'End time must be after start time');
  return db.tx(async (q) => {
    let before: any = null;
    if (id) {
      before = (await q.query('select * from workshops where id = $1 for update', [id]))[0];
      if (!before) throw new HttpError(404, 'Workshop not found');
      const [{ booked }] = await q.query<any>(`select count(*)::int as booked from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = $1 and rw.status='booked' and r.status<>'cancelled'`, [id]);
      if (b.capacity < booked) throw new HttpError(422, `Capacity cannot be lower than the ${booked} seats already booked.`);
      if (booked > 0 && Number(b.fee) !== Number(before.fee))
        await audit(q, u, 'workshop', id, 'fee_changed_with_bookings', { fee: before.fee }, { fee: b.fee, note: 'Existing bookings keep their original fee' });
    }
    let slug = slugify(`${b.title}-${starts.slice(0, 10)}-${starts.slice(11, 13)}`);
    const clash = await q.query('select id from workshops where event_id = $1 and slug = $2 and ($3::uuid is null or id <> $3::uuid)', [ev.id, slug, id]);
    if (clash.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const vals = [b.code || null, b.title, b.speciality || null, b.tier, b.summary || null, b.description || null, b.image_url || null, b.faculty_names || null,
      b.coordinator_names || null, starts, ends, b.venue || null, b.fee, b.capacity, b.is_open, b.waitlist_enabled, b.is_published, b.sort_order ?? 0];
    let row: any;
    if (id) {
      [row] = await q.query(
        `update workshops set code=$2,title=$3,speciality=$4,tier=$5,summary=$6,description=$7,image_url=$8,faculty_names=$9,coordinator_names=$10,starts_at=$11,ends_at=$12,
           venue=$13,fee=$14,capacity=$15,is_open=$16,waitlist_enabled=$17,is_published=$18,sort_order=$19,updated_at=now() where id=$1 returning *`, [id, ...vals]);
    } else {
      [row] = await q.query(
        `insert into workshops(code,title,speciality,tier,summary,description,image_url,faculty_names,coordinator_names,starts_at,ends_at,venue,fee,capacity,is_open,waitlist_enabled,is_published,sort_order,event_id,slug)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) returning *`, [...vals, ev.id, slug]);
    }
    if (b.faculty_ids) {
      await q.query('delete from workshop_faculty where workshop_id = $1', [row.id]);
      for (const f of b.faculty_ids) await q.query('insert into workshop_faculty(workshop_id, faculty_id) values ($1,$2) on conflict do nothing', [row.id, f]);
    }
    await audit(q, u, 'workshop', row.id, id ? 'update' : 'create', before ?? undefined, row);
    if (id && before && b.capacity > before.capacity) await promoteWaitlist(q, row.id, u);
    return row;
  });
}

export async function workshopParticipants(id: string) {
  return db.query<any>(
    `select r.id, r.reg_code, r.title, r.full_name, r.mobile, r.email, r.institution, c.name as category, rw.status, rw.waitlist_position, rw.fee, b.payment_status, r.status as reg_status,
            (select checked_in_at from attendance a where a.registration_id = r.id and a.workshop_id = rw.workshop_id) as checked_in_at
       from registration_workshops rw join registrations r on r.id = rw.registration_id join registration_balances b on b.registration_id = r.id
       left join delegate_categories c on c.id = r.category_id
      where rw.workshop_id = $1 and rw.status <> 'cancelled' and r.status <> 'cancelled'
      order by rw.status, rw.waitlist_position nulls first, r.full_name`, [id]);
}
