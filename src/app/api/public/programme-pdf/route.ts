import { handle } from '@/lib/api';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { programmePdf } from '@/lib/pdf';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => {
  const ev = await getActiveEvent();
  const sessions = await db.query(`select * from programme_sessions where event_id = $1 order by session_date, start_time, sort_order`, [ev.id]);
  const pdf = await programmePdf(ev, sessions);
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="scientific-programme.pdf"` } });
});
