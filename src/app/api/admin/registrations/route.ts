import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { listRegistrations, regParamsFrom } from '@/lib/admin-queries';
import { createRegistration } from '@/lib/registrations';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request) => {
  await requireApi('registrations.view');
  return json(await listRegistrations(regParamsFrom(new URL(req.url).searchParams)));
});
export const POST = handle(async (req: Request) => {
  const u = await requireApi('registrations.create');
  const b = await body<any>(req);
  const reg = await createRegistration({ ...b, consent: true }, u);
  return json({ id: reg.id, code: reg.reg_code, duplicate: reg.duplicate_flag }, 201);
});
