import bcrypt from 'bcryptjs';
import { json, handle, body } from '@/lib/api';
import { currentUser, HttpError, hashPassword, validatePassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { firstAllowedPath } from '@/lib/rbac';
import { audit } from '@/lib/audit';
export const POST = handle(async (req: Request) => {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Not signed in');
  const b = await body<{ current: string; next: string }>(req);
  const row = await db.one<any>('select password_hash from admin_users where id = $1', [u.id]);
  if (!(await bcrypt.compare(b.current ?? '', row.password_hash))) throw new HttpError(422, 'Current password is incorrect');
  const problem = validatePassword(b.next ?? '');
  if (problem) throw new HttpError(422, problem);
  if (b.next === b.current) throw new HttpError(422, 'Choose a new password different from the current one');
  await db.query('update admin_users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1', [u.id, await hashPassword(b.next)]);
  await audit(null, u, 'auth', u.id, 'password_changed');
  return json({ ok: true, next: firstAllowedPath(u.role) });
});
