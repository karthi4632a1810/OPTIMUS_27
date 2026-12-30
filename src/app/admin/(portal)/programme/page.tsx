import { requirePage } from '@/lib/auth';
import { PageHeader } from '@/components/ui';
import { CrudManager } from '@/components/admin/CrudManager';
export default async function ProgrammeAdmin() {
  await requirePage('programme.manage');
  return (<><PageHeader title="Scientific programme" subtitle="Sessions appear on the public programme page by date and time. The programme PDF is generated automatically from these records." actions={<a className="btn-outline" href="/api/public/programme-pdf">Preview programme PDF</a>} /><CrudManager entity="programme"canEdit title=""/></>);
}
