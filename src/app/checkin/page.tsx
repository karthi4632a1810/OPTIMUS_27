import { currentUser } from '@/lib/auth';
import { stats } from '@/lib/checkin';
import { CheckinPortal } from '@/components/admin/CheckinPortal';
export const dynamic = 'force-dynamic';
export default async function Checkin({ searchParams }: { searchParams: Promise<{ workshop?: string; token?: string }> }) {
  const u = (await currentUser())!;
  const sp = await searchParams;
  const s = await stats(u);
  return <CheckinPortal userName={u.name} initialSession={sp.workshop ?? (s.conference ? 'conference': s.workshops[0]?.id ?? '')} initialToken={sp.token ?? null} sessions={[...(s.conference ? [{ id: 'conference', title: 'Conference (main registration)'}] : []), ...s.workshops.map((w) => ({ id: w.id, title: w.title, starts_at: w.starts_at }))]} />;
}
