import { db } from './db';
import { EventRow } from './event';
import { listWorkshops, seatsLeft, workshopStatus } from './workshops';
import type { PublicWorkshop } from '@/components/public/WorkshopCard';

export async function publicWorkshops(ev: EventRow): Promise<PublicWorkshop[]> {
  const ws = await listWorkshops(ev.id, { publishedOnly: true });
  return ws.map((w) => ({
    id: w.id, slug: w.slug, title: w.title, speciality: w.speciality, tier: w.tier, summary: w.summary, image_url: w.image_url, faculty_names: w.faculty_names,
    starts_at: new Date(w.starts_at).toISOString(), ends_at: new Date(w.ends_at).toISOString(), venue: w.venue, fee: Number(w.fee), capacity: w.capacity,
    available: seatsLeft(w), status: workshopStatus(w, ev), waitlist: ev.waitlist_enabled && w.waitlist_enabled,
  }));
}
export const programme = (eventId: string) =>
  db.query<any>(`select id, session_date, to_char(start_time,'HH24:MI') as start_time, to_char(end_time,'HH24:MI') as end_time, title, speaker, venue, session_type, description
                   from programme_sessions where event_id = $1 order by session_date, start_time, sort_order`, [eventId]);
export const faculty = (eventId: string, featuredOnly = false) =>
  db.query<any>(`select * from faculty where event_id = $1 and is_published ${featuredOnly ? 'and is_featured' : ''} order by sort_order, name`, [eventId]);
export const committee = (eventId: string) => db.query<any>(`select * from committee_members where event_id = $1 order by sort_order, name`, [eventId]);
export const sponsors = (eventId: string) => db.query<any>(`select * from sponsors where event_id = $1 and is_published order by sort_order, name`, [eventId]);
export const faqs = (eventId: string) => db.query<any>(`select * from faqs where event_id = $1 order by sort_order`, [eventId]);
export const gallery = (eventId: string) => db.query<any>(`select * from gallery_images where event_id = $1 order by sort_order`, [eventId]);
export const categories = (eventId: string) => db.query<any>(`select * from delegate_categories where event_id = $1 and is_active order by sort_order, name`, [eventId]);
