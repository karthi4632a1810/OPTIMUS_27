'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { AlertTriangle, Building2, CreditCard, Loader2, QrCode, ShieldCheck, Smartphone, Upload } from 'lucide-react';
import { cn, formatINR } from '@/lib/format';
import { GlassCard, GradientText } from '@/components/glass';

declare global { interface Window { Razorpay?: any } }

const META: Record<string, { label: string; icon: any; hint: string }> = {
  gateway: { label: 'Pay online', icon: CreditCard, hint: 'Cards, UPI, net banking, wallets — confirmed instantly'},
  upi: { label: 'UPI', icon: Smartphone, hint: 'Pay to our UPI ID, then submit the reference'},
  qr: { label: 'QR code', icon: QrCode, hint: 'Scan with any UPI app, then submit the reference'},
  bank: { label: 'Bank transfer', icon: Building2, hint: 'NEFT / RTGS / IMPS, then submit the UTR'},
};

export function PaymentPanel({ code, token, due, modes, upi, bank, gatewayTest, gatewayConfiguredButDisabled }: {
  code: string; token: string; due: number; modes: string[]; upi: { id: string | null; payee: string | null; qr: string | null }; bank: string | null; gatewayTest: boolean; gatewayConfiguredButDisabled: boolean;
}) {
  const router = useRouter();
  const usable = modes.filter((m) => m !== 'cash');
  const [mode, setMode] = useState(usable[0] ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [amount, setAmount] = useState(String(due));
  const [ref, setRef] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const upiLink = upi.id ? `upi://pay?pa=${encodeURIComponent(upi.id)}&pn=${encodeURIComponent(upi.payee ?? '')}&am=${Number(amount || due).toFixed(2)}&cu=INR&tn=${encodeURIComponent(code)}`: null;

  useEffect(() => {
    if (mode === 'qr'&& !upi.qr && upiLink) QRCode.toDataURL(upiLink, { margin: 1, width: 360, color: { dark: '#0D0417', light: '#ffffff'} }).then(setQr).catch(() => setQr(null));
  }, [mode, upiLink, upi.qr]);

  async function payOnline() {
    setBusy(true); setErr(null);
    try {
      if (!window.Razorpay) {
        await new Promise<void>((res, rej) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => res(); s.onerror = () => rej(new Error('Could not load the payment window. Check your connection.')); document.body.appendChild(s); });
      }
      const r = await fetch('/api/public/payments/razorpay/order', { method: 'POST', headers: { 'Content-Type': 'application/json'}, body: JSON.stringify({ code, token }) });
      const o = await r.json();
      if (!r.ok) throw new Error(o.error);
      const rzp = new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: 'INR', name: 'Conference registration', description: code,
        prefill: { name: o.name, email: o.email, contact: o.contact }, notes: { reg_code: code }, theme: { color: '#FD6535'},
        handler: async (resp: any) => {
          setBusy(true);
          const v = await fetch('/api/public/payments/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json'}, body: JSON.stringify(resp) });
          const j = await v.json();
          if (!v.ok) { setErr(j.error ?? 'We could not verify the payment yet. If money was debited, it will be confirmed automatically.'); setBusy(false); return; }
          setOk(j.status === 'verified'? 'Payment verified. Updating your registration…': 'Payment received and is being confirmed by the gateway. This page will update shortly.');
          router.refresh();
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on('payment.failed', (e: any) => { setErr(e?.error?.description ?? 'Payment failed. No amount has been confirmed.'); setBusy(false); });
      rzp.open();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }

  async function submitManual(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!file) return setErr('Please attach the payment screenshot.');
    if (!/^[A-Za-z0-9\-/ ]{6,60}$/.test(ref.trim())) return setErr('Enter the transaction reference / UTR (6–60 letters or digits).');
    setBusy(true);
    const fd = new FormData();
    fd.set('code', code); fd.set('token', token); fd.set('mode', mode); fd.set('amount', amount); fd.set('reference', ref.trim()); if (file) fd.set('screenshot', file);
    try {
      const r = await fetch('/api/public/payments/manual', { method: 'POST', body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setOk(`Payment details submitted (${j.txn}). Your registration will be confirmed after verification.`);
      router.refresh();
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  if (!usable.length)
    return <div className="neon-panel rounded-[24px] p-6 text-sm text-slate-500">Payment options are being configured. Please contact the organising committee to complete your payment.</div>;

  return (
    <div className="neon-panel overflow-hidden rounded-[24px]">
      <div className="border-b border-white/10 bg-[linear-gradient(100deg,rgba(2,183,253,.14),rgba(153,70,253,.16)_55%,rgba(252,44,156,.12))] p-6">
        <div className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFE600]">Step 5 of 6</div>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2"><h2 className="font-display text-2xl font-bold tracking-tight text-white">Payment</h2><div className="text-right"><div className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Amount due</div><div className="font-display text-2xl font-bold tabular-nums text-[#00F0FF]">{formatINR(due)}</div></div></div>
      </div>
      <div className="p-6">
        <div className="grid gap-2.5 sm:grid-cols-4" role="tablist">
          {usable.map((m) => { const M = META[m]; return (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(null); }} className={cn('glow-hover flex items-center gap-2 rounded-xl border px-3.5 py-3 text-left font-display text-xs font-bold uppercase tracking-[0.06em] transition sm:flex-col sm:items-start', mode === m ? 'border-[#02B7FD]/65 bg-[linear-gradient(135deg,rgba(153,70,253,.28),rgba(2,183,253,.18))] text-white': 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white')}>
              <M.icon className={cn('h-5 w-5', mode === m ? 'text-[#00F0FF]' : 'text-slate-400')}/>{M.label}
            </button>); })}
        </div>
        <p className="mt-3 text-xs text-slate-500">{META[mode]?.hint}</p>
        {gatewayConfiguredButDisabled && (
          <div className="mt-4 flex gap-2 rounded-xl border border-[#FFE600]/40 bg-[#FFE600]/10 p-3 text-xs text-[#FFF073]"><AlertTriangle className="h-4 w-4 shrink-0"/>Online card/net-banking payment is not active on this server yet (payment gateway keys not configured). Please use UPI, QR or bank transfer.</div>
        )}

        {err && <div role="alert" className="mt-4 flex gap-2 rounded-xl border border-[#FC2C9C]/45 bg-[#FC2C9C]/10 p-3 text-sm text-[#FF9BD1]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>{err}</div>}
        {ok && <div role="status" className="mt-4 rounded-xl border border-[#00E5A0]/45 bg-[#00E5A0]/10 p-3 text-sm text-[#6EF7CC]">{ok}</div>}

        {mode === 'gateway'&& (
          <div className="mt-6">
            {gatewayTest && <div className="mb-3 rounded-lg border border-[#FFE600]/40 bg-[#FFE600]/10 px-3 py-2 text-xs font-semibold text-[#FFF073]">TEST MODE — Razorpay test keys are configured. No real money will be charged and test payments are not real revenue.</div>}
            <button className="btn-primary w-full py-3 text-[13px]" onClick={payOnline} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin"/> : <ShieldCheck className="h-4 w-4"/>} Pay {formatINR(due)} securely</button>
            <p className="mt-3 text-center text-xs text-slate-500">Processed by Razorpay. Your registration is confirmed only after the payment is verified on our server.</p>
          </div>
        )}

        {(mode === 'upi'|| mode === 'qr'|| mode === 'bank') && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#B537FF]/35 bg-[#0A0620]/80 p-5">
              {mode === 'upi'&& (upi.id ? <>
                <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE600]">Pay to UPI ID</div>
                <div className="mt-1.5 break-all font-mono text-lg font-bold text-[#00F0FF]">{upi.id}</div>
                {upi.payee && <div className="text-sm text-slate-500">{upi.payee}</div>}
                <div className="mt-3 text-sm text-slate-500">Amount: <b className="text-white">{formatINR(Number(amount || due))}</b> · Note: <b className="text-white">{code}</b></div>
                {upiLink && <a href={upiLink} className="btn-dark btn-sm mt-4 md:hidden">Open UPI app</a>}
              </> : <p className="text-sm text-slate-500">UPI ID not configured.</p>)}
              {mode === 'qr'&& (<div className="text-center">
                <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE600]">Scan with any UPI app</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {upi.qr ? <img src={upi.qr} alt="UPI QR code" className="mx-auto mt-3 h-52 w-52 rounded-xl bg-white p-2"/> : qr ? <img src={qr} alt="UPI QR code" className="mx-auto mt-3 h-52 w-52 rounded-xl bg-white p-2"/> : <p className="mt-3 text-sm text-slate-500">QR code not configured.</p>}
                <div className="mt-2 text-sm text-slate-500">Amount: <b className="text-white">{formatINR(Number(amount || due))}</b> · Note: <b className="text-white">{code}</b></div>
              </div>)}
              {mode === 'bank'&& (<><div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE600]">Bank account</div><pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#D8F3FF]">{bank ?? 'Bank details not configured.'}</pre><div className="mt-3 text-sm text-slate-500">Please mention <b className="text-white">{code}</b> in the transfer remarks.</div></>)}
            </div>
            <form onSubmit={submitManual} className="grid content-start gap-4">
              <div><label className="label" htmlFor="amt">Amount paid (₹)</label><input id="amt" className="input" type="number" min={1} max={due} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /><p className="help">Partial payments are accepted; the balance stays pending.</p></div>
              <div><label className="label" htmlFor="ref">Transaction reference / UTR number</label><input id="ref" className="input font-mono" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. 4123 5678 9012" required /></div>
              <div><label className="label" htmlFor="shot">Payment screenshot</label>
                <label htmlFor="shot" className="glow-hover flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#02B7FD]/45 bg-[#0A0620]/60 px-4 py-3 text-sm text-slate-500 hover:text-white"><Upload className="h-4 w-4 shrink-0 text-[#00F0FF]"/><span className="truncate">{file ? file.name : 'Choose image or PDF (max 5 MB)'}</span></label>
                <input id="shot" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </div>
              <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin"/>}Submit for verification</button>
              <p className="text-xs text-slate-500">Your payment stays “Awaiting verification” until the finance team checks it against the bank statement.</p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
