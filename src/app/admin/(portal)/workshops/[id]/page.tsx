import { requirePage } from '@/lib/auth';
import { assertWorkshopScope } from '@/lib/workshop-admin';
import { redirect } from 'next/navigation';
import { WorkshopParticipants } from '@/components/admin/WorkshopParticipants';
export default async function WP({ params }: { params: Promise<{ id: string }> }) {
  const u = await requirePage('workshops.view');
  const { id } = await params;
  try { assertWorkshopScope(u, id); } catch { redirect('/admin/forbidden'); }
  return <WorkshopParticipants id={id} back />;
}
