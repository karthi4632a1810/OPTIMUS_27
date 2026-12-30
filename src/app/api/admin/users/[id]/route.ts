import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError, hashPassword, validatePassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
const ROLES = ['super_admin', 'event_coordinator', 'finance_admin', 'workshop_coordinator', 'checkin_staff', 'management_viewer'] as const;
const schema = z.object({ name: z.string().trim().min(2).max(120).optional(), role: z.enum(ROLES).optional(), is_active: z.boolean().optional(), password: z.string().optional(), assigned_workshop_ids: z.array(z.string().uuid()).optional() });
export const PATCH = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('users.manage');
  const id = (await params).id;
  const b = schema.parse(await body(req));
  const before = await db.one<any>('select id, email, name, role, is_active, assigned_workshop_ids from admin_users where id = $1', [id]);
  if (!before) throw new HttpError(404, 'User not found');
  if (id === u.id && (b.is_active === false || (b.role && b.role !== 'super_admin'))) throw new HttpError(422, 'You cannot deactivate or demote your own account');
  if (before.role === 'super_admin' && ((b.role && b.role !== 'super_admin') || b.is_active === false)) {
    const [{ n }] = await db.query<any>(`select count(*)::int as n from admin_users where role='super_admin' and is_active and id <> $1`, [id]);
    if (n === 0) throw new HttpError(422, 'At least one active Super Admin is required');
  }
  if (b.name) await db.query('update admin_users set name = $2 where id = $1', [id, b.name]);
  if (b.role) await db.query('update admin_users set role = $2 where id = $1', [id, b.role]);
  if (b.assigned_workshop_ids) await db.query('update admin_users set assigned_workshop_ids = $2 where id = $1', [id, b.assigned_workshop_ids]);
  if (b.is_active !== undefined) {
    await db.query('update admin_users set is_active = $2 where id = $1', [id, b.is_active]);
    if (!b.is_active) await db.query('delete from admin_sessions where user_id = $1', [id]);
  }
  if (b.password) {
    const p = validatePassword(b.password);
    if (p) throw new HttpError(422, p);
    await db.query('update admin_users set password_hash = $2, must_change_password = true, failed_logins = 0, locked_until = null where id = $1', [id, await hashPassword(b.password)]);
    await db.query('delete from admin_sessions where user_id = $1', [id]);
  }
  await db.query('update admin_users set updated_at = now() where id = $1', [id]);
  await audit(null, u, 'admin_user', id, 'update', before, { ...b, password: b.password ? '[reset]' : undefined });
  return json({ ok: true });
});
