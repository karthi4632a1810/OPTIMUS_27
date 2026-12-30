import { json, handle } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { stats } from '@/lib/checkin';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => json(await stats(await requireApi(['checkin.perform', 'attendance.view']))));
