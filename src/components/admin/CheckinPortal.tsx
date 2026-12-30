'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, CameraOff, CheckCircle2, Search, XCircle, ScanLine, Users } from 'lucide-react';
import { cn, fmtTime, fmtDateTime, PAYMENT_STATUS_LABEL } from '@/lib/format';
import { api, Spinner } from './kit';

type Session = { id: string; title: string; starts_at?: string };

export function CheckinPortal({ sessions, initialSession, initialToken, userName }: { sessions: Session[]; initialSession: string; initialToken: string | null; userName: string }) {
  const [session, setSession] = useState(initialSession);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; title: string; detail?: string } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const scanner = useRef<any>(null);
  const lastScan = useRef<{ t: string; at: number }>({ t: '', at: 0 });

  const loadStats = useCallback(() => api('/api/checkin/stats').then(setStats).catch(() => {}), []);
  useEffect(() => { loadStats(); const h = setInterval(loadStats, 15000); return () => clearInterval(h); }, [loadStats]);

  const lookup = useCallback(async (body: { token?: string; q?: string }) => {
    setBusy(true);
    try { const r = await api('/api/checkin/lookup', { method: 'POST', json: body }); setResults(r.results); if (!r.results.length) setFlash({ ok: false, title: 'No registration found', detail: body.token ? 'This QR code is not valid for this event.': 'Try the registration ID or mobile number.'}); return r.results; }
    catch (e: any) { setFlash({ ok: false, title: e.message }); return []; } finally { setBusy(false); }
  }, []);

  const mark = useCallback(async (reg: any, method: 'qr'| 'manual') => {
    const wid = session === 'conference'? null : session;
    try {
      await api('/api/checkin/mark', { method: 'POST', json: { registration_id: reg.id, workshop_id: wid, method } });
      setFlash({ ok: true, title: `Checked in: ${reg.title ?? ''} ${reg.full_name}`, detail: `${reg.reg_code} · ${sessions.find((s) => s.id === session)?.title}`});
      navigator.vibrate?.(80);
      loadStats();
      const r = await api('/api/checkin/lookup', { method: 'POST', json: { q: reg.reg_code } }); setResults(r.results);
    } catch (e: any) { setFlash({ ok: false, title: e.message, detail: `${reg.reg_code} · ${reg.full_name}`}); navigator.vibrate?.([60, 60, 60]); }
  }, [session, sessions, loadStats]);

  // QR scan → lookup → auto check-in when exactly one confirmed match
  const onScan = useCallback(async (text: string) => {
    const now = Date.now();
    if (text === lastScan.current.t && now - lastScan.current.at < 4000) return;
    lastScan.current = { t: text, at: now };
    const res = await lookup({ token: text });
    if (res.length === 1) await mark(res[0], 'qr');
  }, [lookup, mark]);

  useEffect(() => { if (initialToken) onScan(initialToken); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const startScan = async () => {
    setScanning(true);
    const { Html5Qrcode } = await import('html5-qrcode');
    await new Promise((r) => setTimeout(r, 50));
    try {
      const s = new Html5Qrcode('qr-reader');
      scanner.current = s;
      await s.start({ facingMode: 'environment'}, { fps: 10, qrbox: { width: 240, height: 240 } }, (t: string) => onScan(t), () => {});
    } catch (e: any) { setFlash({ ok: false, title: 'Camera unavailable', detail: 'Allow camera access in the browser, or use manual search below.'}); setScanning(false); }
  };
  const stopScan = async () => { try { await scanner.current?.stop(); scanner.current?.clear(); } catch {} scanner.current = null; setScanning(false); };
  useEffect(() => () => { scanner.current?.stop().catch(() => {}); }, []);
  useEffect(() => { if (!flash) return; const h = setTimeout(() => setFlash(null), flash.ok ? 3500 : 6000); return () => clearTimeout(h); }, [flash]);

  const cur = session === 'conference'? stats?.conference : stats?.workshops?.find((w: any) => w.id === session);

  return (
    <div className="mx-auto max-w-xl pb-10">
      <header className="sticky top-0 z-20 bg-midnight px-4 pb-4 pt-4 text-white">
        <div className="flex items-center justify-between"><Link href="/admin" className="flex items-center gap-1 text-sm text-slate-300"><ArrowLeft className="h-4 w-4"/>Admin</Link><span className="text-xs text-slate-400">{userName}</span></div>
        <h1 className="mt-2 flex items-center gap-2 text-lg font-bold"><ScanLine className="h-5 w-5 text-gold"/>Delegate check-in</h1>
        <select aria-label="Session" className="mt-3 w-full rounded-xl border-0 bg-white/10 px-3 py-2.5 text-sm text-white ring-1 ring-white/20 [&>option]:text-midnight" value={session} onChange={(e) => { setSession(e.target.value); setResults(null); }}>
          {sessions.map((s) => <option key={s.id} value={s.id}>{s.title}{s.starts_at ? `— ${fmtDateTime(s.starts_at)}`: ''}</option>)}
        </select>
        {cur && <div className="mt-3 flex items-center gap-3 text-sm"><Users className="h-4 w-4 text-cyan"/><span><b className="text-xl tabular-nums">{cur.checked_in}</b> <span className="text-slate-400">of {cur.expected} checked in</span></span>
          <div className="h-1.5 flex-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan" style={{ width: `${cur.expected ? Math.min(100, (cur.checked_in / cur.expected) * 100) : 0}%`}} /></div></div>}
      </header>

      {flash && (
        <div role="status" className={cn('mx-4 mt-4 flex items-start gap-3 rounded-2xl p-4 text-white', flash.ok ? 'bg-emerald-600': 'bg-rose-600')}>
          {flash.ok ? <CheckCircle2 className="h-7 w-7 shrink-0"/> : <XCircle className="h-7 w-7 shrink-0"/>}
          <div><div className="font-bold">{flash.title}</div>{flash.detail && <div className="text-sm opacity-90">{flash.detail}</div>}</div>
        </div>
      )}

      <div className="px-4 pt-4">
        <div className="card overflow-hidden">
          <div id="qr-reader" className={cn('w-full bg-black', !scanning && 'hidden')} />
          <div className="p-4">{scanning ? <button className="btn-outline w-full" onClick={stopScan}><CameraOff className="h-4 w-4"/>Stop camera</button>
            : <button className="btn-primary w-full py-3 text-base" onClick={startScan}><Camera className="h-5 w-5"/>Scan QR code</button>}
            <p className="mt-2 text-center text-xs text-slate-500">Scanning checks the delegate in automatically when the registration is confirmed.</p></div>
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 3) lookup({ q }); }}>
          <div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400"/><input className="input pl-9" inputMode="search" placeholder="Registration ID, mobile or name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <button className="btn-dark" disabled={busy}>{busy ? <Spinner /> : 'Find'}</button>
        </form>
        <div className="mt-4 space-y-3">
          {results?.map((r) => {
            const wsHere = session === 'conference'? null : r.workshops.find((w: any) => w.id === session);
            const already = session === 'conference'? r.conference_checked_in_at : wsHere?.checked_in_at;
            const eligible = r.status === 'confirmed'&& (session === 'conference'? r.include_conference : wsHere?.status === 'booked');
            return (
              <div key={r.id} className="card p-4">
                <div className="flex items-start justify-between gap-3"><div><div className="font-mono text-sm font-bold text-royal">{r.reg_code}</div><div className="text-lg font-semibold">{r.title} {r.full_name}</div><div className="text-sm text-slate-500">{r.category} · {r.institution}</div><div className="text-xs text-slate-400">{r.mobile}</div></div>
                  <span className={cn('badge', r.status === 'confirmed'? 'bg-emerald-50 text-emerald-700': r.status === 'cancelled'? 'bg-rose-50 text-rose-700': 'bg-amber-50 text-amber-800')}>{r.status}</span></div>
                <div className="mt-2 text-xs text-slate-500">Payment: {PAYMENT_STATUS_LABEL[r.payment_status]}</div>
                {r.workshops.length > 0 && <ul className="mt-2 space-y-1 text-xs">{r.workshops.map((w: any) => <li key={w.id} className={cn('flex justify-between rounded-lg px-2 py-1', w.id === session ? 'bg-royal-50 font-semibold text-royal': 'text-slate-600')}><span>{w.title} · {fmtTime(w.starts_at)}{w.status === 'waitlisted'&& '(waitlist)'}</span><span>{w.checked_in_at ? '✓ '+ fmtTime(w.checked_in_at) : ''}</span></li>)}</ul>}
                {already ? <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-center text-sm font-semibold text-emerald-700">Already checked in at {fmtTime(already)}</div>
                  : <button className={cn('mt-3 w-full py-3', eligible ? 'btn-primary': 'btn-outline')} onClick={() => mark(r, 'manual')}>{eligible ? 'Check in': 'Attempt check-in'}</button>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
