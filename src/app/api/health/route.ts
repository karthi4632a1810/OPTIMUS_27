import { db, isTestDatabase } from '@/lib/db';
import { json } from '@/lib/api';
import { razorpayConfigured } from '@/lib/razorpay';
import { storageMode } from '@/lib/storage';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    await db.query('select 1');
    return json({ ok: true, database: isTestDatabase() ? 'embedded-test' : 'postgres', storage: storageMode(), razorpay: razorpayConfigured() ? 'configured' : 'not-configured' });
  } catch (e) {
    return json({ ok: false }, 503);
  }
}
