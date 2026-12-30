import { handle } from '@/lib/api';
import { HttpError } from '@/lib/auth';
import { delegateRegistration } from '@/lib/delegate';
import { paymentReceiptPdf } from '@/lib/pdf';
import { getActiveEvent } from '@/lib/event';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
  const reg = await delegateRegistration(req, (await params).code);
  if (!reg.payments.some((p: any) => p.status === 'verified')) throw new HttpError(409, 'A receipt is available after your payment has been verified.');
  const pdf = await paymentReceiptPdf(reg, await getActiveEvent());
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${reg.reg_code}-receipt.pdf"`, 'Cache-Control': 'no-store' } });
});
