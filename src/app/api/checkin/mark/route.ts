import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { mark } from '@/lib/checkin';
const schema = z.object({ registration_id: z.string().uuid(), workshop_id: z.string().uuid().nullable(), method: z.enum(['qr', 'manual']) });
export const POST = handle(async (req: Request) => {
  const u = await requireApi('checkin.perform');
  const b = schema.parse(await body(req));
  return json(await mark(u, b.registration_id, b.workshop_id, b.method), 201);
});
