'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Loader2 } from 'lucide-react';
export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const router = useRouter();
  const [f, setF] = useState({ current: '', next: '', confirm: ''});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (f.next !== f.confirm) return setErr('New passwords do not match');
    setBusy(true);
    const r = await fetch('/api/admin/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json'}, body: JSON.stringify({ current: f.current, next: f.next }) });
    const j = await r.json();
    if (!r.ok) { setErr(j.error); setBusy(false); return; }
    router.push(j.next); router.refresh();
  }
  return (
    <form onSubmit={submit} className="neon-panel rounded-[24px] p-8">
      <div className="mb-6 flex items-center gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]"><KeyRound className="h-5 w-5"/></div><div><h1 className="font-display text-xl font-bold text-white">Change password</h1><p className="text-sm text-slate-500">{forced ? 'Set a personal password before continuing.': 'Update your password.'}</p></div></div>
      {err && <div role="alert" className="mb-4 rounded-xl border border-[#FC2C9C]/45 bg-[#FC2C9C]/10 px-4 py-3 text-sm text-[#FF9BD1]">{err}</div>}
      {(['current', 'next', 'confirm'] as const).map((k) => (
        <div key={k} className="mb-4"><label className="label" htmlFor={k}>{k === 'current'? 'Current password': k === 'next'? 'New password': 'Confirm new password'}</label>
          <input id={k} type="password" className="input" autoComplete={k === 'current'? 'current-password': 'new-password'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required /></div>
      ))}
      <p className="mb-4 text-xs text-slate-500">At least 10 characters with upper-case, lower-case letters and a number.</p>
      <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin"/>}Save password</button>
    </form>
  );
}
