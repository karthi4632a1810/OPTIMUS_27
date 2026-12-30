import { handle } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { readObject } from '@/lib/storage';
export const dynamic = 'force-dynamic';
/** Streams private documents (payment screenshots, invoices) to authorised admins only. */
export const GET = handle(async (req: Request) => {
  const key = new URL(req.url).searchParams.get('key') ?? '';
  const folder = key.split('/')[1];
  if (folder === 'payment-proofs') await requireApi(['payments.view']);
  else await requireApi(['expenses.view', 'finance.view']);
  const obj = await readObject(key);
  if (!obj) throw new HttpError(404, 'File not found');
  return new Response(new Uint8Array(obj.data), { headers: { 'Content-Type': obj.contentType, 'Cache-Control': 'private, no-store', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff' } });
});
