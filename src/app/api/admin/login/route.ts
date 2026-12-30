import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { login } from '@/lib/auth';
import { firstAllowedPath } from '@/lib/rbac';
import { rateLimit } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';
const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });
export const POST = handle(async (req: Request) => {
  await rateLimit(req, 'login', 10, 15 * 60);
  const b = schema.parse(await body(req));
  const r = await login(b.email, b.password);
  if (!r.ok) return json({ error: r.error }, 401);
  await audit(null, r.user, 'auth', r.user.id, 'login');
  return json({ ok: true, next: r.user.must_change_password ? '/admin/change-password' : firstAllowedPath(r.user.role) });
});
