import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { HttpError } from './auth';

/**
 * File storage.
 *  - Supabase Storage when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set
 *    (bucket "public-assets" = public; bucket "private-docs" = private, served only via signed URLs).
 *  - Otherwise local disk under ./data/uploads (test mode).
 * Stored keys: "public/<path>" or "private/<path>". Public keys resolve to a URL; private keys are
 * only streamed through authenticated admin routes (or the delegate's own tokenised link).
 */

const SB_URL = () => process.env.SUPABASE_URL?.replace(/\/$/, '');
const SB_KEY = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = () => !!(SB_URL() && SB_KEY());
const PUBLIC_BUCKET = process.env.SUPABASE_PUBLIC_BUCKET ?? 'public-assets';
const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET ?? 'private-docs';
const LOCAL_ROOT = () => {
  if (process.env.UPLOAD_DIR) return path.resolve(process.cwd(), process.env.UPLOAD_DIR);
  const isServerless = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT || process.env.NETLIFY);
  return isServerless ? path.join(os.tmpdir(), 'uploads') : path.resolve(process.cwd(), 'data/uploads');
};

const ALLOWED: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  'image/png': { ext: 'png', magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/jpeg': { ext: 'jpg', magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/webp': { ext: 'webp', magic: (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' },
  'application/pdf': { ext: 'pdf', magic: (b) => b.subarray(0, 5).toString() === '%PDF-' },
};
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function saveUpload(file: File, folder: string, visibility: 'public' | 'private', allow: string[] = Object.keys(ALLOWED)) {
  if (!file || typeof file.arrayBuffer !== 'function') throw new HttpError(422, 'No file received');
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, 'File is larger than 5 MB');
  const buf = Buffer.from(await file.arrayBuffer());
  const type = Object.keys(ALLOWED).find((t) => allow.includes(t) && ALLOWED[t].magic(buf));
  if (!type) throw new HttpError(415, `Unsupported file type. Allowed: ${allow.map((a) => ALLOWED[a]?.ext.toUpperCase()).join(', ')}`);
  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '').replace(/\.\./g, '');
  const name = `${safeFolder}/${new Date().toISOString().slice(0, 10)}/${crypto.randomBytes(12).toString('hex')}.${ALLOWED[type].ext}`;
  if (useSupabase()) {
    const bucket = visibility === 'public' ? PUBLIC_BUCKET : PRIVATE_BUCKET;
    const res = await fetch(`${SB_URL()}/storage/v1/object/${bucket}/${name}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${SB_KEY()}`, apikey: SB_KEY()!, 'Content-Type': type, 'x-upsert': 'false' },
      body: buf,
    });
    if (!res.ok) {
      console.error('[storage]', res.status, await res.text());
      throw new HttpError(502, 'File upload failed');
    }
  } else {
    const full = path.join(LOCAL_ROOT(), visibility, name);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, buf);
  }
  return { key: `${visibility}/${name}`, contentType: type };
}

/** Public URL for public keys (stored directly in content fields). */
export function publicUrl(key: string) {
  if (!key.startsWith('public/')) throw new Error('not a public key');
  const rel = key.slice('public/'.length);
  return useSupabase() ? `${SB_URL()}/storage/v1/object/public/${PUBLIC_BUCKET}/${rel}` : `/api/media/${rel}`;
}

const MIME_BY_EXT: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf' };

/** Reads a stored object (local mode) or fetches it from Supabase with the service key. */
export async function readObject(key: string): Promise<{ data: Buffer; contentType: string } | null> {
  if (!/^(public|private)\/[a-z0-9/_.-]+$/i.test(key) || key.includes('..')) return null;
  const ext = key.split('.').pop()!.toLowerCase();
  const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream';
  const [vis, ...rest] = key.split('/');
  const rel = rest.join('/');
  if (useSupabase()) {
    const bucket = vis === 'public' ? PUBLIC_BUCKET : PRIVATE_BUCKET;
    const res = await fetch(`${SB_URL()}/storage/v1/object/authenticated/${bucket}/${rel}`, { headers: { Authorization: `Bearer ${SB_KEY()}`, apikey: SB_KEY()! } });
    if (!res.ok) return null;
    return { data: Buffer.from(await res.arrayBuffer()), contentType };
  }
  try {
    return { data: await fs.readFile(path.join(LOCAL_ROOT(), vis, rel)), contentType };
  } catch {
    return null;
  }
}

export const storageMode = () => (useSupabase() ? 'supabase' : 'local');
