import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError, hashPassword, validatePassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
export const dynamic = 'force-dynamic';
const ROLES = ['super_admin', 'event_coordinator', 'finance_admin', 'workshop_coordinator', 'checkin_staff', 'management_viewer'] as const;
export const GET = handle(async () => {
  await requireApi('users.manage');
  return json({ rows: await db.query(`select id, email, name, role, assigned_workshop_ids, is_active, last_login_at, created_at, must_change_password from admin_users order by created_at`) });
});
const schema = z.object({ email: z.string().trim().toLowerCase().email(), name: z.string().trim().min(2).max(120), role: z.enum(ROLES), password: z.string(), assigned_workshop_ids: z.array(z.string().uuid()).optional() });
export const POST = handle(async (req: Request) => {
  const u = await requireApi('users.manage');
  const b = schema.parse(await body(req));
  const problem = validatePassword(b.password);
  if (problem) throw new HttpError(422, problem);
  const [row] = await db.query<any>(
    `insert into admin_users(email, name, role, password_hash, assigned_workshop_ids, must_change_password) values ($1,$2,$3,$4,$5,true) returning id, email, name, role`,
    [b.email, b.name, b.role, await hashPassword(b.password), b.assigned_workshop_ids ?? []],
  );
  await audit(null, u, 'admin_user', row.id, 'create', undefined, row);
  return json(row, 201);
});
