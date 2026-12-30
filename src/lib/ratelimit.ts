import { HttpError } from './auth';
const g = globalThis as unknown as { __rl?: Map<string, number[]> };
const store: Map<string, number[]> = (g.__rl ??= new Map());
/** Simple in-memory sliding-window limiter (per instance). Put a CDN/WAF limit in front for multi-instance deployments. */
export async function rateLimit(req: Request, bucket: string, max: number, windowSec: number) {
  if (process.env.DISABLE_RATE_LIMIT === 'true') return; // load-testing only — never in production
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const hits = (store.get(key) ?? []).filter((t) => now - t < windowSec * 1000);
  if (hits.length >= max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
  hits.push(now);
  store.set(key, hits);
}
