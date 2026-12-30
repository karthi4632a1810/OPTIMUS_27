import { json, handle, body } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { setComplimentary } from '@/lib/registrations';
import { getActiveEvent } from '@/lib/event';
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await requireApi('payments.record');
  const ev = await getActiveEvent();
  if (!ev.payment_modes?.complimentary) throw new HttpError(422, 'Complimentary registration is disabled in Settings › Payment modes');
  const b = await body<{ reason: string }>(req);
  if (!b.reason?.trim()) throw new HttpError(422, 'Enter the reason / approval reference for the complimentary registration');
  await setComplimentary((await params).id, u, b.reason.trim());
  return json({ ok: true });
});
