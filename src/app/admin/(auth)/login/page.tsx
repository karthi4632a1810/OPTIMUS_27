import { Suspense } from 'react';
import { isTestDatabase, db } from '@/lib/db';
import { LoginForm } from '@/components/admin/LoginForm';

export const dynamic = 'force-dynamic';

export default async function Login() {
  let hint: string | null = null;
  if (isTestDatabase()) {
    const u = await db.one<any>(`select email, must_change_password from admin_users where role = 'super_admin'order by created_at limit 1`);
    if (u?.must_change_password) hint = `first sign-in uses the seed account ${u.email} with the password from SEED_ADMIN_PASSWORD (default “ChangeMe@2027”). You will be asked to change it immediately.`;
  }
  return <Suspense><LoginForm hint={hint} /></Suspense>;
}
