import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { entity, assertView, listEntity, createEntity } from '@/lib/crud-server';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ entity: string }> };
export const GET = handle(async (req: Request, { params }: P) => {
  const u = await requireApi();
  const e = entity((await params).entity);
  assertView(e, u);
  return json({ rows: await listEntity(e, new URL(req.url).searchParams) });
});
export const POST = handle(async (req: Request, { params }: P) => {
  const u = await requireApi();
  return json(await createEntity(entity((await params).entity), await body(req), u), 201);
});
