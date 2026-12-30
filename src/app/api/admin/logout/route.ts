import { json, handle } from '@/lib/api';
import { logout } from '@/lib/auth';
export const POST = handle(async () => { await logout(); return json({ ok: true }); });
