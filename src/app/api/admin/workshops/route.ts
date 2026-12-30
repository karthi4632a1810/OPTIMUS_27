import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { listAdminWorkshops, saveWorkshop } from '@/lib/workshop-admin';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => json({ rows: await listAdminWorkshops(await requireApi('workshops.view')) }));
export const POST = handle(async (req: Request) => json(await saveWorkshop(null, await body(req), await requireApi('workshops.manage')), 201));
