import crypto from 'node:crypto';
import { db } from './db';
import { HttpError, currentUser } from './auth';
import { getRegistrationFull } from './registrations';
import { can } from './rbac';

function tokenOk(a: string, b: string) {
  const A = Buffer.from(a ?? ''), B = Buffer.from(b ?? '');
  return A.length === B.length && A.length > 0 && crypto.timingSafeEqual(A, B);
}

/** Delegate self-service access: registration code + secret access token (from the confirmation link). Admins with view rights also pass. */
export async function delegateRegistration(req: Request, code: string) {
  const token = new URL(req.url).searchParams.get('t') ?? '';
  const reg = await getRegistrationFull({ code });
  if (!reg) throw new HttpError(404, 'Registration not found');
  if (tokenOk(token, reg.access_token)) return reg;
  const u = await currentUser();
  if (u && can(u.role, 'registrations.view')) return reg;
  throw new HttpError(404, 'Registration not found');
}

export async function delegateRegistrationBasic(code: string, token: string) {
  const reg = await db.one<any>('select id, reg_code, access_token, status from registrations where reg_code = $1', [code]);
  if (!reg || !tokenOk(token, reg.access_token)) throw new HttpError(404, 'Registration not found');
  if (reg.status === 'cancelled') throw new HttpError(409, 'This registration has been cancelled.');
  return reg;
}
