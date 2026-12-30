import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { lookup } from '@/lib/checkin';
export const POST = handle(async (req: Request) => {
  const u = await requireApi('checkin.perform');
  return json({ results: await lookup(u, await body(req)) });
});
