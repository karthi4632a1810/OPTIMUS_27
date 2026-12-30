'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertTriangle, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/format';

/* -------- fetch helper -------- */
export async function api<T = any>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { 'Content-Type': 'application/json', ...(rest.headers ?? {}) } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: 'no-store',
  });
  if (res.status === 401) { window.location.href = '/admin/login'; throw new Error('Session expired'); }
  const ct = res.headers.get('content-type') ?? '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = typeof data === 'object'? (data.fields ? Object.entries(data.fields).map(([k, v]) => `${k}: ${(v as string[]).join(', ')}`).join('; ') : data.error) : 'Request failed';
    throw new Error(msg || 'Request failed');
  }
  return data as T;
}

/** Downloads a file from an authenticated endpoint (GET or POST JSON). */
export async function download(url: string, body?: unknown) {
  const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json'}, body: JSON.stringify(body) } : {});
  if (!res.ok) {
    let m = 'Download failed';
    try { m = (await res.json()).error ?? m; } catch {}
    throw new Error(m);
  }
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') ?? '';
  const name = /filename="([^"]+)"/.exec(cd)?.[1] ?? 'download';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* -------- toasts -------- */
type ToastT = { id: number; tone: 'ok'| 'err'; msg: string };
const ToastCtx = createContext<{ ok: (m: string) => void; err: (m: string) => void }>({ ok: () => {}, err: () => {} });
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastT[]>([]);
  const push = useCallback((tone: ToastT['tone'], msg: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, tone, msg }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), tone === 'err'? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={{ ok: (m) => push('ok', m), err: (m) => push('err', m) }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] grid w-[min(92vw,380px)] gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm backdrop-blur-xl', t.tone === 'ok'? 'border-[#02B7FD]/45 bg-[#0F0B26]/95 text-white': 'border-[#FC2C9C]/55 bg-[#2A0A26]/95 text-[#FFE4F2]')}>
            {t.tone === 'ok'? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF]"/> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF85DC]"/>}
            <span className="flex-1">{t.msg}</span>
            <button onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))} aria-label="Dismiss"><X className="h-4 w-4 opacity-70"/></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* -------- modal -------- */
export function Modal({ open, onClose, title, children, footer, size = 'md'}: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm'| 'md'| 'lg'| 'xl'}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape'&& onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open || !mounted) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl'}[size];
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#04020E]/80 p-0 backdrop-blur-md sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={cn('flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#B537FF]/45 bg-[#0F0B26] text-slate-600 sm:rounded-2xl', w)}>
        <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#140E32] px-6 py-4">
          <h2 className="font-display text-base font-bold text-white sm:text-lg">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white" aria-label="Close"><X className="h-5 w-5"/></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 bg-[#0A071E] px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-4 w-4 animate-spin', className)} />;
}

export function Field({ label, children, hint, required, className }: { label: string; children: ReactNode; hint?: string; required?: boolean; className?: string }) {
  return <label className={cn('block', className)}><span className="label">{label}{required && <span className="text-rose-500"> *</span>}</span>{children}{hint && <span className="help block">{hint}</span>}</label>;
}

export function Pagination({ page, pageSize, total, onPage, onSize }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onSize?: (s: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-sm text-slate-400 sm:flex-row">
      <div>{total ? <>Showing <b>{(page - 1) * pageSize + 1}</b>–<b>{Math.min(page * pageSize, total)}</b> of <b>{total}</b></> : 'No records'}</div>
      <div className="flex items-center gap-2">
        {onSize && <select className="input input-sm w-auto" value={pageSize} onChange={(e) => onSize(Number(e.target.value))} aria-label="Rows per page">{[25, 50, 100, 200].map((n) => <option key={n} value={n}>{n} / page</option>)}</select>}
        <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span className="tabular-nums">{page} / {pages}</span>
        <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function DateRange({ from, to, onChange }: { from: string; to: string; onChange: (f: string, t: string) => void }) {
  const preset = (days: number | 'all') => {
    if (days === 'all') return onChange('', '');
    const t = new Date();
    const f = new Date(Date.now() - (days - 1) * 86400000);
    const k = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata'}).format(d);
    onChange(k(f), k(t));
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input type="date" aria-label="From date" className="input input-sm w-auto" value={from} onChange={(e) => onChange(e.target.value, to)} />
      <span className="text-xs text-slate-400">to</span>
      <input type="date" aria-label="To date" className="input input-sm w-auto" value={to} onChange={(e) => onChange(from, e.target.value)} />
      <div className="flex rounded-lg border border-white/15 bg-[#0D0924] p-0.5 text-xs">
        {([['Today', 1], ['7d', 7], ['30d', 30], ['All', 'all']] as const).map(([l, v]) => <button key={l} className="rounded-md px-2 py-1 font-medium text-slate-400 transition hover:bg-white/10 hover:text-white" onClick={() => preset(v)}>{l}</button>)}
      </div>
    </div>
  );
}

/** Uploads a file to /api/admin/upload and returns its URL (public) or key (private). */
export function UploadButton({ value, onChange, visibility = 'public', kind = 'image', folder = 'content', label = 'Upload'}: { value: string | null; onChange: (v: string | null) => void; visibility?: 'public'| 'private'; kind?: 'image'| 'file'; folder?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const t = useToast();
  return (
    <div className="flex items-center gap-3">
      {value && kind === 'image'&& visibility === 'public'&& (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-12 w-12 rounded-lg border border-white/15 object-cover"/>
      )}
      {value && (kind === 'file'|| visibility === 'private') && <a className="text-xs font-medium text-royal underline" href={visibility === 'private'|| value.startsWith('private/') ? `/api/admin/files?key=${encodeURIComponent(value)}`: value} target="_blank" rel="noreferrer">View file</a>}
      <label className="btn-outline btn-sm cursor-pointer">
        {busy ? <Spinner /> : null}{value ? 'Replace': label}
        <input type="file" className="sr-only" accept={kind === 'image'? 'image/png,image/jpeg,image/webp': 'image/png,image/jpeg,image/webp,application/pdf'}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            try {
              const fd = new FormData();
              fd.set('file', f); fd.set('visibility', visibility); fd.set('kind', kind); fd.set('folder', folder);
              const r = await api<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
              onChange(r.url);
            } catch (er: any) { t.err(er.message); } finally { setBusy(false); e.target.value = ''; }
          }} />
      </label>
      {value && <button type="button" className="text-xs text-slate-400 hover:text-rose-600" onClick={() => onChange(null)}>Remove</button>}
    </div>
  );
}

export function Confirm({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose, withReason, reasonLabel = 'Reason'}: {
  open: boolean; title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: (reason: string) => Promise<void> | void; onClose: () => void; withReason?: boolean; reasonLabel?: string;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setReason(''); }, [open]);
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" footer={<>
      <button className="btn-outline" onClick={onClose}>Close</button>
      <button className={danger ? 'btn-danger': 'btn-primary'} disabled={busy || (withReason && reason.trim().length < 3)} onClick={async () => { setBusy(true); try { await onConfirm(reason.trim()); } finally { setBusy(false); } }}>{busy && <Spinner />}{confirmLabel}</button>
    </>}>
      <div className="text-sm text-slate-600">{message}</div>
      {withReason && <Field label={reasonLabel} className="mt-4" required><textarea className="input min-h-[80px]" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
    </Modal>
  );
}
