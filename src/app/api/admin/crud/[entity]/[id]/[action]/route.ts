import { json, handle, body } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { entity, runAction } from '@/lib/crud-server';
export const POST = handle(async (req: Request, { params }: { params: Promise<{ entity: string; id: string; action: string }> }) => {
  const u = await requireApi();
  const p = await params;
  const b = await body<Record<string, unknown>>(req).catch(() => ({}));
  return json(await runAction(entity(p.entity), p.id, p.action, b, u));
});
