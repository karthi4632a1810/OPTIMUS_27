import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';
import { can, Permission, Role } from './rbac';

export const SESSION_COOKIE = 'cms_admin_session';
const SESSION_HOURS = Number(process.env.SESSION_HOURS ?? 12);

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  assigned_workshop_ids: string[];
  must_change_password: boolean;
}

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
}

export async function login(email: string, password: string) {
  const user = await db.one<any>('select * from admin_users where email = $1', [email.trim().toLowerCase()]);
  const genericFail = { ok: false as const, error: 'Invalid email or password.' };
  if (!user || !user.is_active) {
    await bcrypt.compare(password, DUMMY_HASH).catch(() => false); // timing equalisation
    return genericFail;
  }
  if (user.locked_until && new Date(user.locked_until) > new Date())
    return { ok: false as const, error: 'Account temporarily locked after repeated failed attempts. Try again in 15 minutes.' };
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    const fails = user.failed_logins + 1;
    await db.query(
      `update admin_users set failed_logins = $2, locked_until = case when $2 >= 5 then now() + interval '15 minutes' else null end where id = $1`,
      [user.id, fails >= 5 ? 5 : fails],
    );
    if (fails >= 5) await db.query('update admin_users set failed_logins = 0 where id = $1', [user.id]);
    return genericFail;
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const h = await headers();
  await db.query(
    `insert into admin_sessions(user_id, token_hash, expires_at, user_agent, ip) values ($1,$2, now() + ($3 || ' hours')::interval, $4, $5)`,
    [user.id, sha256(token), String(SESSION_HOURS), h.get('user-agent')?.slice(0, 200) ?? null, await clientIp()],
  );
  await db.query('update admin_users set failed_logins = 0, locked_until = null, last_login_at = now() where id = $1', [user.id]);
  await db.query(`delete from admin_sessions where expires_at < now()`);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== 'true',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
  return { ok: true as const, user: user as AdminUser };
}

export async function logout() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token) await db.query('delete from admin_sessions where token_hash = $1', [sha256(token)]);
  c.delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const u = await db.one<AdminUser>(
    `select u.id, u.email, u.name, u.role, u.assigned_workshop_ids, u.must_change_password
       from admin_sessions s join admin_users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now() and u.is_active`,
    [sha256(token)],
  );
  return u;
}

/** For server components/pages: redirects to login or shows forbidden. */
export async function requirePage(perm?: Permission): Promise<AdminUser> {
  const u = await currentUser();
  if (!u) redirect('/admin/login');
  if (u.must_change_password) redirect('/admin/change-password');
  if (perm && !can(u.role, perm)) redirect('/admin/forbidden');
  return u;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** For route handlers: throws 401/403 HttpError. */
export async function requireApi(perm?: Permission | Permission[]): Promise<AdminUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Not signed in');
  const perms = perm ? (Array.isArray(perm) ? perm : [perm]) : [];
  if (perms.length && !perms.some((p) => can(u.role, p))) throw new HttpError(403, 'You do not have permission for this action');
  return u;
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export function validatePassword(pw: string) {
  if (pw.length < 10) return 'Password must be at least 10 characters.';
  if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Use upper-case, lower-case letters and a number.';
  return null;
}
