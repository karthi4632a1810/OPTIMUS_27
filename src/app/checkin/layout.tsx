import { requirePage } from '@/lib/auth';
import { ToastProvider } from '@/components/admin/kit';
export const metadata = { title: 'Check-in', robots: { index: false } };
export default async function L({ children }: { children: React.ReactNode }) {
  await requirePage('checkin.perform');
  return <ToastProvider><div className="min-h-screen bg-neutral-bg">{children}</div></ToastProvider>;
}
