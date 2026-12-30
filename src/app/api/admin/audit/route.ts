import { json, handle } from '@/lib/api';
import { requireApi } from '@/lib/auth';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req: Request) => {
  await requireApi('audit.view');
  const sp = new URL(req.url).searchParams;
  const rows = await db.query(
    `select id, actor_label, entity, entity_id, action, before_data, after_data, created_at from audit_logs
      where ($1::text is null or entity = $1) and ($2::text is null or entity_id = $2) order by id desc limit 300`,
    [sp.get('entity'), sp.get('entity_id')],
  );
  return json({ rows });
});
