import { handleWebhook, verifyWebhookSignature } from '@/lib/razorpay';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get('x-razorpay-signature'))) return new Response('invalid signature', { status: 400 });
  try {
    const r = await handleWebhook(raw, req.headers.get('x-razorpay-event-id'));
    return Response.json(r);
  } catch (e) {
    console.error('[webhook]', e);
    return new Response('error', { status: 500 }); // Razorpay retries
  }
}
