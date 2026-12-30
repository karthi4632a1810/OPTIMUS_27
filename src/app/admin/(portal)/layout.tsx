import { requirePage } from '@/lib/auth';
import { ADMIN_NAV, can } from '@/lib/rbac';
import { getActiveEvent } from '@/lib/event';
import { isTestDatabase } from '@/lib/db';
import { AdminShell } from '@/components/admin/AdminShell';
export const metadata = { title: 'Admin', robots: { index: false } };
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const u = await requirePage();
  const ev = await getActiveEvent();
  const nav = ADMIN_NAV.filter((n) => can(u.role, n.perm)).map(({ href, label, icon }) => ({ href, label, icon }));
  return <AdminShell nav={nav} user={{ name: u.name, email: u.email, role: u.role }} eventName={ev.name} testMode={isTestDatabase()}>{children}</AdminShell>;
}
