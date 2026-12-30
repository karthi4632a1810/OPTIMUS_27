import { requirePage } from '@/lib/auth';
import { adminOptions } from '@/lib/admin-options';
import { UsersManager } from '@/components/admin/UsersManager';
export default async function Users() {
  const u = await requirePage('users.manage');
  const o = await adminOptions();
  return <UsersManager workshops={o.workshops} me={u.id} />;
}
