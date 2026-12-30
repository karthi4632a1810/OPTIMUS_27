import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { adminOptions } from '@/lib/admin-options';
import { RegistrationDetail } from '@/components/admin/RegistrationDetail';
export default async function RegDetail({ params }: { params: Promise<{ id: string }> }) {
  const u = await requirePage('registrations.view');
  const { id } = await params;
  const o = await adminOptions();
  return <RegistrationDetail id={id} categories={o.categories} workshops={o.workshops.map((w) => ({ ...w, title: w.name }))}
    perms={{ edit: can(u.role, 'registrations.edit'), cancel: can(u.role, 'registrations.cancel'), approve: can(u.role, 'registrations.approve'), verify: can(u.role, 'payments.verify'), record: can(u.role, 'payments.record'), refund: can(u.role, 'refunds.manage') }} />;
}
