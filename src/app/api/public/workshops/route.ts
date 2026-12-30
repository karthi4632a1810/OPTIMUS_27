import { json, handle } from '@/lib/api';
import { getActiveEvent } from '@/lib/event';
import { listWorkshops, seatsLeft, workshopStatus } from '@/lib/workshops';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => {
  const ev = await getActiveEvent();
  const ws = await listWorkshops(ev.id, { publishedOnly: true });
  return json({
    workshops: ws.map((w) => ({
      id: w.id, slug: w.slug, title: w.title, speciality: w.speciality, tier: w.tier, summary: w.summary, image_url: w.image_url,
      faculty_names: w.faculty_names, starts_at: w.starts_at, ends_at: w.ends_at, venue: w.venue, fee: w.fee, capacity: w.capacity,
      available: seatsLeft(w), waitlist: ev.waitlist_enabled && w.waitlist_enabled, status: workshopStatus(w, ev),
    })),
  });
});
