import { z } from 'zod';
import { json, handle, body } from '@/lib/api';
import { quote } from '@/lib/registrations';
const schema = z.object({
  category_id: z.string().uuid().optional(),
  include_conference: z.boolean(),
  workshop_ids: z.array(z.string().uuid()).max(12),
  join_waitlist: z.array(z.string().uuid()).optional(),
  coupon_code: z.string().trim().max(40).optional(),
});
export const POST = handle(async (req: Request) => json(await quote(schema.parse(await body(req)))));
