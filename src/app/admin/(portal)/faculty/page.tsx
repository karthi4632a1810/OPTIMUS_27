import { requirePage } from '@/lib/auth';
import { PageHeader } from '@/components/ui';
import { CrudManager } from '@/components/admin/CrudManager';
import { ToastBoundary } from '@/components/admin/ToastBoundary';
export default async function Faculty() {
  await requirePage('faculty.manage');
  return (<><PageHeader title="Faculty management" subtitle="Speakers and workshop faculty shown on the website. Assign faculty to workshops in Workshop Management."/><ToastBoundary><CrudManager entity="faculty"canEdit exportReport="faculty_details" title=""/></ToastBoundary></>);
}
