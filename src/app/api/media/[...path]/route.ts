import { readObject } from '@/lib/storage';
export const dynamic = 'force-dynamic';
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const p = (await params).path.join('/');
  const obj = await readObject(`public/${p}`);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(obj.data), { headers: { 'Content-Type': obj.contentType, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
}
