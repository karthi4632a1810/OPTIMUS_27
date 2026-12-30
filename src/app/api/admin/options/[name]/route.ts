import { json, handle } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { optionsFor } from '@/lib/crud-server';
export const dynamic = 'force-dynamic';
export const GET = handle(async (_req: Request, { params }: { params: Promise<{ name: string }> }) => {
  await requireApi();
  const n = (await params).name;
  if (!['workshops', 'expense_categories', 'sponsors'].includes(n)) throw new HttpError(404, 'Unknown');
  return json({ options: await optionsFor(n as any) });
});
