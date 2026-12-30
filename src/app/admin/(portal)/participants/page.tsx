import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { adminOptions } from '@/lib/admin-options';
import { RegistrationsTable } from '@/components/admin/RegistrationsTable';
export default async function Participants() {
  const u = await requirePage('registrations.view');
  const o = await adminOptions();
  return <RegistrationsTable participantsMode preset={{ status: 'confirmed'}} title="Participants" subtitle="Confirmed delegates with payment and attendance status." categories={o.categories} workshops={o.workshops} canCreate={can(u.role, 'registrations.create')} canExport={can(u.role, 'reports.participants')} />;
}
