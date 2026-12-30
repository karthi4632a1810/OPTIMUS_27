import { db } from './db';
import { getActiveEvent } from './event';
import { SEAT_COUNTS_SQL } from './workshops';
export async function adminOptions() {
  const ev = await getActiveEvent();
  const categories = await db.query<any>('select id, name, conference_fee from delegate_categories where event_id = $1 order by sort_order, name', [ev.id]);
  const ws = await db.query<any>(`select w.id, w.title, w.starts_at, w.ends_at, w.fee, w.capacity, ${SEAT_COUNTS_SQL} from workshops w where w.event_id = $1 order by w.starts_at, w.title`, [ev.id]);
  const fmt = (d: Date) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: 'numeric', hour12: true }).format(d);
  return {
    event: ev,
    categories,
    workshops: ws.map((w) => ({ ...w, starts_at: new Date(w.starts_at).toISOString(), ends_at: new Date(w.ends_at).toISOString(), name: `${w.title} · ${fmt(new Date(w.starts_at))}` })),
  };
}
