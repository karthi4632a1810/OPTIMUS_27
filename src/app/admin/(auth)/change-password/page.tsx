import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { ChangePasswordForm } from '@/components/admin/ChangePasswordForm';
export default async function ChangePassword() {
  const u = await currentUser();
  if (!u) redirect('/admin/login');
  return <ChangePasswordForm forced={u.must_change_password} />;
}
