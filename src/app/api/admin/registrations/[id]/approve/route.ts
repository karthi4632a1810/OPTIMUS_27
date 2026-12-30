import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { approveRegistration } from '@/lib/registrations';
import { notifySafe } from '@/lib/notify';
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('registrations.approve');
  const id = (await params).id;
  const b = await body<{ note?: string }>(req).catch(() => ({} as any));
  await approveRegistration(id, u, b.note);
  notifySafe(id, 'registration_confirmed');
  return json({ ok: true });
});
