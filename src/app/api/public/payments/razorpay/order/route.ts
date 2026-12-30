import { json, handle, body } from '@/lib/api';
import { delegateRegistrationBasic } from '@/lib/delegate';
import { createOrderForRegistration } from '@/lib/razorpay';
import { rateLimit } from '@/lib/ratelimit';
export const POST = handle(async (req: Request) => {
  await rateLimit(req, 'rzporder', 15, 10 * 60);
  const b = await body<{ code: string; token: string }>(req);
  const reg = await delegateRegistrationBasic(b.code, b.token);
  return json(await createOrderForRegistration(reg.id));
});
