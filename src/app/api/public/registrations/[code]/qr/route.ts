import QRCode from 'qrcode';
import { handle } from '@/lib/api';
import { delegateRegistration } from '@/lib/delegate';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
  const reg = await delegateRegistration(req, (await params).code);
  const png = await QRCode.toBuffer(`${new URL(req.url).origin}/checkin/r/${reg.checkin_token}`, { margin: 1, width: 480, color: { dark: '#08182E', light: '#FFFFFF' } });
  const dl = new URL(req.url).searchParams.get('download');
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store', ...(dl ? { 'Content-Disposition': `attachment; filename="${reg.reg_code}-checkin-qr.png"` } : {}) } });
});
