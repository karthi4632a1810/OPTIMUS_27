import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { adminOptions } from '@/lib/admin-options';
import { RegistrationsTable } from '@/components/admin/RegistrationsTable';
export default async function Registrations() {
  const u = await requirePage('registrations.view');
  const o = await adminOptions();
  return <RegistrationsTable title="All registrations" subtitle="Search, filter, sort and export every registration." categories={o.categories} workshops={o.workshops} canCreate={can(u.role, 'registrations.create')} canExport={can(u.role, 'reports.participants')} />;
}
