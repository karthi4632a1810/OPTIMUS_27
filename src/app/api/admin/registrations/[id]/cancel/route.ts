import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { cancelRegistration } from '@/lib/registrations';
import { notifySafe } from '@/lib/notify';
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('registrations.cancel');
  const b = await body<{ reason: string }>(req);
  if (!b.reason?.trim()) throw new HttpError(422, 'Please enter a cancellation reason');
  const r = await cancelRegistration((await params).id, b.reason.trim(), u);
  for (const id of r.promoted) notifySafe(id, 'waitlist_promoted');
  return json({ ok: true, promoted: r.promoted.length });
});
