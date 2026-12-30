import { db, Queryable } from './db';
import type { EventRow } from './event';
import { registrationWindow } from './event';

export interface WorkshopRow {
  id: string;
  event_id: string;
  code: string | null;
  title: string;
  speciality: string | null;
  tier: 'major' | 'minor';
  slug: string;
  summary: string | null;
  description: string | null;
  image_url: string | null;
  faculty_names: string | null;
  coordinator_names: string | null;
  starts_at: string;
  ends_at: string;
  venue: string | null;
  fee: number;
  capacity: number;
  is_open: boolean;
  waitlist_enabled: boolean;
  is_published: boolean;
  sort_order: number;
  booked: number;
  waitlisted: number;
}

import { WorkshopStatus, WORKSHOP_STATUS_LABEL, overlaps, findConflicts } from './workshop-shared';
export { WORKSHOP_STATUS_LABEL, overlaps, findConflicts };
export type { WorkshopStatus };

/** Booked seats count only bookings of non-cancelled registrations. */
export const SEAT_COUNTS_SQL = `
  coalesce((select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id
            where rw.workshop_id = w.id and rw.status = 'booked' and r.status <> 'cancelled'), 0)::int as booked,
  coalesce((select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id
            where rw.workshop_id = w.id and rw.status = 'waitlisted' and r.status <> 'cancelled'), 0)::int as waitlisted`;

export async function listWorkshops(eventId: string, opts: { publishedOnly?: boolean; ids?: string[] } = {}, q?: Queryable) {
  const where = ['w.event_id = $1'];
  const params: unknown[] = [eventId];
  if (opts.publishedOnly) where.push('w.is_published');
  if (opts.ids) {
    params.push(opts.ids);
    where.push(`w.id = any($${params.length}::uuid[])`);
  }
  return (q ?? db).query<WorkshopRow>(
    `select w.*, ${SEAT_COUNTS_SQL} from workshops w where ${where.join(' and ')} order by w.starts_at, w.sort_order, w.title`,
    params,
  );
}

export function seatsLeft(w: Pick<WorkshopRow, 'capacity' | 'booked'>) {
  return Math.max(0, w.capacity - w.booked);
}

export function workshopStatus(w: WorkshopRow, ev: EventRow): WorkshopStatus {
  if (!w.is_open || !registrationWindow(ev).open || new Date(w.starts_at) < new Date()) return 'closed';
  const left = seatsLeft(w);
  if (left <= 0) return 'sold_out';
  if (left <= Math.max(ev.few_seats_threshold, Math.ceil(w.capacity * 0.1))) return 'few';
  return 'open';
}

