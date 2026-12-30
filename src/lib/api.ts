import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { HttpError } from './auth';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function handle<A extends any[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e: any) {
      if (e instanceof HttpError) return json({ error: e.message, details: e.details }, e.status);
      if (e instanceof ZodError)
        return json({ error: 'Please check the highlighted fields.', fields: e.flatten().fieldErrors }, 422);
      if (e?.code === '23505') return json({ error: 'A record with the same unique value already exists.' }, 409);
      if (e?.code === '23503') return json({ error: 'This record is linked to other data and cannot be changed this way.' }, 409);
      if (e?.code === '23514') return json({ error: 'A value is outside the allowed range.' }, 422);
      if (e?.code === 'P0001') return json({ error: e.message }, 409);
      console.error('[api]', e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  };
}

export async function body<T = any>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Invalid request body');
  }
}

/** Basic same-origin check for state-changing admin requests (CSRF defence-in-depth alongside SameSite cookies). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    if (new URL(origin).host !== host) throw new HttpError(403, 'Cross-origin request blocked');
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, 'Cross-origin request blocked');
  }
}
