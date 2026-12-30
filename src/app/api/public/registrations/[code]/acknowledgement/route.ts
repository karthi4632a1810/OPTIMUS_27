import { handle } from '@/lib/api';
import { delegateRegistration } from '@/lib/delegate';
import { registrationAcknowledgementPdf } from '@/lib/pdf';
import { getActiveEvent } from '@/lib/event';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
  const reg = await delegateRegistration(req, (await params).code);
  const ev = await getActiveEvent();
  const pdf = await registrationAcknowledgementPdf(reg, ev, new URL(req.url).origin);
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${reg.reg_code}-acknowledgement.pdf"`, 'Cache-Control': 'no-store' } });
});
