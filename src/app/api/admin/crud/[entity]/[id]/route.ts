import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { entity, updateEntity, deleteEntity } from '@/lib/crud-server';
type P = { params: Promise<{ entity: string; id: string }> };
export const PATCH = handle(async (req: Request, { params }: P) => {
  const u = await requireApi();
  const p = await params;
  return json(await updateEntity(entity(p.entity), p.id, await body(req), u));
});
export const DELETE = handle(async (_req: Request, { params }: P) => {
  const u = await requireApi();
  const p = await params;
  await deleteEntity(entity(p.entity), p.id, u);
  return json({ ok: true });
});
