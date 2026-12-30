import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { PaymentsLedger } from '@/components/admin/PaymentsLedger';
export default async function Payments() {
  const u = await requirePage('payments.view');
  return <PaymentsLedger perms={{ verify: can(u.role, 'payments.verify'), record: can(u.role, 'payments.record'), refund: can(u.role, 'refunds.manage'), export: can(u.role, 'reports.finance') }} />;
}
