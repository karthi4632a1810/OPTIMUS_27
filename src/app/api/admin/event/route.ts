import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { audit } from '@/lib/audit';
export const dynamic = 'force-dynamic';

const CONTENT = ['name','short_name','edition_label','year','theme','tagline','start_date','end_date','venue_name','venue_address','map_url','map_embed_url','institution_name',
  'organising_department','overview','objectives','target_audience','highlights','welcome_message','welcome_by','welcome_by_designation','logo_url','institution_logo_url',
  'banner_url','brochure_url','programme_pdf_url','registration_opens_at','registration_closes_at','contact_email','contact_phone','contact_whatsapp','contact_address',
  'instagram_url','privacy_policy','cancellation_policy','terms'];
const SETTINGS = ['conference_mandatory_for_workshops','waitlist_enabled','few_seats_threshold','tax_enabled','tax_label','tax_percent','reg_id_prefix','payment_modes',
  'upi_id','upi_payee_name','upi_qr_url','bank_details','notify_email','notify_whatsapp','certificate_min_attendance'];
const BOOL = new Set(['conference_mandatory_for_workshops','waitlist_enabled','tax_enabled','notify_email','notify_whatsapp']);
const NUM = new Set(['year','few_seats_threshold','tax_percent','certificate_min_attendance']);

export const GET = handle(async () => {
  await requireApi(['content.manage', 'settings.manage']);
  return json(await getActiveEvent());
});

export const PATCH = handle(async (req: Request) => {
  const u = await requireApi(['content.manage', 'settings.manage']);
  const b = await body<Record<string, any>>(req);
  const ev = await getActiveEvent();
  const allowed = [...(can(u.role, 'content.manage') ? CONTENT : []), ...(can(u.role, 'settings.manage') ? SETTINGS : [])];
  const sets: string[] = []; const vals: unknown[] = [ev.id];
  for (const k of Object.keys(b)) {
    if (!allowed.includes(k)) throw new HttpError(403, `You cannot change “${k}”`);
    let v = b[k];
    if (BOOL.has(k)) v = !!v;
    else if (NUM.has(k)) { v = Number(v); if (!Number.isFinite(v) || v < 0) throw new HttpError(422, `${k} must be a positive number`); }
    else if (k === 'payment_modes') { const m: Record<string, boolean> = {}; for (const key of ['upi','qr','gateway','bank','cash','complimentary']) m[key] = !!v?.[key]; v = JSON.stringify(m); }
    else if (k === 'reg_id_prefix') { v = String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); if (!v) throw new HttpError(422, 'Prefix is required'); }
    else if (k === 'name' && !String(v ?? '').trim()) throw new HttpError(422, 'Event name is required');
    else if (['registration_opens_at','registration_closes_at'].includes(k)) v = v ? (/[zZ]|[+-]\d{2}:\d{2}$/.test(v) ? v : `${v}:00+05:30`) : null;
    else if (typeof v === 'string') { v = v.trim() || null; if (v && String(v).length > 10000) throw new HttpError(422, `${k} is too long`); }
    if (['map_url','instagram_url','map_embed_url'].includes(k) && v && !/^https:\/\//.test(String(v))) throw new HttpError(422, `${k} must start with https://`);
    vals.push(v); sets.push(`${k} = $${vals.length}`);
  }
  if (b.tax_percent != null && Number(b.tax_percent) > 50) throw new HttpError(422, 'Tax percent looks too high');
  if (!sets.length) return json(ev);
  const [after] = await db.query(`update events set ${sets.join(', ')}, updated_at = now() where id = $1 returning *`, vals);
  await audit(null, u, 'event', ev.id, 'update', Object.fromEntries(Object.keys(b).map((k) => [k, (ev as any)[k]])), b);
  return json(after);
});
