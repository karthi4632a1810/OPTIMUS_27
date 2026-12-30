'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, Loader2, ShieldCheck } from 'lucide-react';
import { GlassCard, GradientText, NeonBadge } from '@/components/glass';
import { PageTransition } from '@/components/motion';
import { BRAND_MARK } from '@/lib/brand';

export function LoginForm({ hint }: { hint: string | null }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json'}, body: JSON.stringify({ email, password }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Sign-in failed');
      const next = sp.get('next');
      router.push(j.next === '/admin/change-password'? j.next : next && next.startsWith('/') && !next.startsWith('//') ? next : j.next);
      router.refresh();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }
  return (
    <div className="w-full max-w-md">
      <PageTransition>
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BRAND_MARK} alt="OPTIMUS '27 logo" className="logo-glow mx-auto mb-4 h-20 w-auto object-contain"/>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">Administrator sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Authorised organising-committee staff only</p>
        </div>

        <GlassCard className="relative overflow-hidden p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[linear-gradient(135deg,rgba(252,44,156,.4),transparent)] blur-2xl" aria-hidden />
          <div className="relative">
            {hint && <div className="mb-5 flex gap-2 rounded-xl border border-[rgba(251,191,36,.4)] bg-[rgba(245,158,11,.12)] p-3 text-xs text-[#FCD34D]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0"/><span><b>Test mode:</b> {hint}</span></div>}
            {err && <div role="alert" className="mb-4 rounded-xl border border-[rgba(251,113,133,.45)] bg-[rgba(244,63,94,.12)] px-4 py-3 text-sm text-[#FDA4AF]">{err}</div>}
            <form onSubmit={submit} className="grid gap-4">
              <div>
                <label className="label" htmlFor="email">Email</label>
                <div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500"/><input id="email" type="email" autoComplete="username" className="input pl-9" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <div className="relative"><Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500"/><input id="password" type="password" autoComplete="current-password" className="input pl-9" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              </div>
              <button className="btn-primary mt-2 w-full py-3" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin"/>}Sign in</button>
            </form>
            <a href="/" className="mt-5 block text-center text-xs text-slate-500 transition hover:text-white">← Back to the event website</a>
          </div>
        </GlassCard>
      </PageTransition>
    </div>
  );
}
