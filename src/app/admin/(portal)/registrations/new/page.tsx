import { requirePage } from '@/lib/auth';
import { adminOptions } from '@/lib/admin-options';
import { ManualRegistration } from '@/components/admin/ManualRegistration';
export default async function NewReg() {
  await requirePage('registrations.create');
  const o = await adminOptions();
  return <ManualRegistration categories={o.categories} workshops={o.workshops.map((w) => ({ ...w, title: w.title }))} conferenceMandatory={o.event.conference_mandatory_for_workshops} />;
}
