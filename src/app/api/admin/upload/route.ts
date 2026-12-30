import { json, handle } from '@/lib/api';
import { requireApi, HttpError } from '@/lib/auth';
import { publicUrl, saveUpload } from '@/lib/storage';
export const POST = handle(async (req: Request) => {
  await requireApi(['content.manage', 'faculty.manage', 'workshops.manage', 'expenses.manage', 'income.manage', 'payments.record', 'settings.manage']);
  const form = await req.formData();
  const file = form.get('file');
  const visibility = form.get('visibility') === 'private' ? 'private' : 'public';
  const folder = String(form.get('folder') ?? 'content');
  if (!(file instanceof File)) throw new HttpError(422, 'No file received');
  const allow = visibility === 'public' && form.get('kind') === 'image' ? ['image/png', 'image/jpeg', 'image/webp'] : undefined;
  const saved = await saveUpload(file, folder, visibility, allow);
  return json({ key: saved.key, url: visibility === 'public' ? publicUrl(saved.key) : saved.key }, 201);
});
