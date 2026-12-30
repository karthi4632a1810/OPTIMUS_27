import { json, handle, body } from '@/lib/api';
import { createRegistration } from '@/lib/registrations';
import { notifySafe } from '@/lib/notify';
import { rateLimit } from '@/lib/ratelimit';
export const POST = handle(async (req: Request) => {
  await rateLimit(req, 'register', 10, 10 * 60);
  const reg = await createRegistration(await body(req), null);
  notifySafe(reg.id, reg.status === 'confirmed' ? 'registration_confirmed' : 'registration_received');
  return json({ code: reg.reg_code, token: reg.access_token, status: reg.status, total: reg.total_payable }, 201);
});
