import { notFound } from 'next/navigation';
import { CalendarDays, CheckCircle2, Clock, Download, FileText, Hourglass, MapPin, QrCode, Receipt, ShieldCheck, Smartphone, KeyRound } from 'lucide-react';
import { getRegistrationFull } from '@/lib/registrations';
import { programme } from '@/lib/public-data';
import { enabledPaymentModes, getActiveEvent } from '@/lib/event';
import { formatINR, fmtDate, fmtDateTime, fmtTime, PAYMENT_MODE_LABEL } from '@/lib/format';
import { Stepper } from '@/components/register/Stepper';
import { PaymentPanel } from '@/components/register/PaymentPanel';
import { PayBadge, RegBadge, LedgerBadge } from '@/components/ui';
import { GlassCard, GradientText, NeonBadge } from '@/components/glass';
import { ScrollReveal, Stagger, StaggerItem } from '@/components/motion';
import { SavedSessions } from '@/components/public/SavedSessions';
import { razorpayIsTestKey } from '@/lib/razorpay';
import crypto from 'node:crypto';

export const metadata = { title: 'Your registration', robots: { index: false } };

export default async function RegistrationPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string; new?: string }> }) {
  const { code } = await params;
  const { t = '', new: isNew } = await searchParams;
  const reg = await getRegistrationFull({ code });
  const ok = reg && t.length === reg.access_token.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(reg.access_token));
  if (!reg || !ok) notFound();
  const ev = await getActiveEvent();
  const sessions = await programme(ev.id);
  const due = Number(reg.balance_due);
  const awaiting = reg.payments.filter((p: any) => p.status === 'awaiting_verification');
  const pendingProof = awaiting.reduce((s: number, p: any) => s + Number(p.amount), 0);
  const needsPayment = reg.status !== 'cancelled'&& due - pendingProof > 0.001;
  const step = reg.status === 'confirmed'|| (!needsPayment && reg.status !== 'cancelled') ? 5 : 4;
  const q = `?t=${encodeURIComponent(t)}`;
  const hasVerified = reg.payments.some((p: any) => p.status === 'verified');
  const active = reg.workshops.filter((w: any) => w.status !== 'cancelled');

  return (
    <>
      <div className="relative pb-10 pt-32 sm:pt-40">
        <div className="hero-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="absolute left-1/2 top-0 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-[linear-gradient(135deg,rgba(252,44,156,.45),transparent)] blur-[110px]" aria-hidden />
        <div className="container-x relative">
          <div className="mx-auto max-w-5xl">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Your registration</div>
              <div className="flex flex-wrap items-center gap-2"><RegBadge s={reg.status} /><PayBadge s={reg.payment_status} /></div>
            </div>
            <div className="neon-panel rounded-[26px] p-6 sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    {reg.status === 'confirmed'? 'Registration confirmed': reg.status === 'cancelled'? 'Registration cancelled': needsPayment ? 'Complete your payment': 'Payment under verification'}
                  </h1>
                  <div className="mt-3 font-mono text-sm font-bold text-[#00F0FF]">Registration ID: {reg.reg_code}</div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-[#02B7FD]/35 bg-[#0A0620]/75 p-4 text-sm">
                  <div className="text-right">
                    <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE600]">Pending balance</div>
                    <div className="font-display text-2xl font-bold tabular-nums text-white">{formatINR(due)}</div>
                  </div>
                  <span className="text-slate-400">/</span>
                  <div className="text-right">
                    <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Total payable</div>
                    <div className="font-display text-2xl font-bold tabular-nums text-white">{formatINR(reg.total_payable)}</div>
                  </div>
                </div>
              </div>
              <div className="mt-6"><Stepper current={step} /></div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-x relative z-10 pb-20">
        {isNew && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[rgba(52,211,153,.4)] bg-[rgba(16,185,129,.12)] p-4 text-sm text-[#A7F3D0]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]"/>
            <div><b>Registration {reg.reg_code} created.</b> Bookmark this page — the link is private to you and also sent to {reg.email}. {needsPayment ? 'Your seats are held; please complete payment below.': ''}</div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="card overflow-hidden">
              <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Registration ID</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">{reg.reg_code}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">Registration <RegBadge s={reg.status} /><span className="ml-2">Payment</span> <PayBadge s={reg.payment_status} /></div>
                </div>
                <div className="text-sm sm:text-right">
                  <div className="font-semibold text-white">{reg.title} {reg.full_name}</div>
                  <div className="text-slate-500">{reg.category_name}</div>
                  <div className="text-slate-500">{reg.institution}</div>
                </div>
              </div>
              <div className="p-6">
                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Registered items</div>
                <Stagger className="space-y-3" gap={0.08}>
                  {reg.include_conference && (
                    <StaggerItem><div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                      <div><div className="font-medium text-white">Conference registration</div><div className="text-xs text-slate-500">{fmtDate(ev.start_date)} – {fmtDate(ev.end_date)} · {ev.venue_name}</div></div>
                      <div className="tabular-nums text-white">{formatINR(reg.conference_fee)}</div>
                    </div></StaggerItem>
                  )}
                  {active.map((w: any) => (
                    <StaggerItem key={w.id}><div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                      <div><div className="font-medium text-white">{w.title}{w.status === 'waitlisted'&& <span className=" badge ml-2 bg-midnight text-[#FCD34D] ring-1 ring-[#FCD34D]/40">Waiting list #{w.waitlist_position}</span>}</div>
                        <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500"><span className="flex items-center gap-1"><CalendarDays className="h-3 w-3"/>{fmtDate(w.starts_at, { weekday: 'short', day: '2-digit', month: 'short'})}</span><span className="flex items-center gap-1"><Clock className="h-3 w-3"/>{fmtTime(w.starts_at)} – {fmtTime(w.ends_at)}</span>{w.venue && <span className="flex items-center gap-1"><MapPin className="h-3 w-3"/>{w.venue}</span>}</div></div>
                      <div className="tabular-nums text-white">{w.status === 'waitlisted'? '—': formatINR(w.fee)}</div>
                    </div></StaggerItem>
                  ))}
                </Stagger>
              </div>
            </div>

            {needsPayment && (
              <ScrollReveal>
                <PaymentPanel code={reg.reg_code} token={t} due={due - pendingProof} modes={enabledPaymentModes(ev)}
                  upi={{ id: ev.upi_id, payee: ev.upi_payee_name, qr: ev.upi_qr_url }} bank={ev.bank_details} gatewayTest={razorpayIsTestKey()}
                  gatewayConfiguredButDisabled={!!ev.payment_modes?.gateway && !enabledPaymentModes(ev).includes('gateway')} />
              </ScrollReveal>
            )}
            {awaiting.length > 0 && (
              <div className="card flex items-start gap-4 border-[rgba(153,70,253,.4)] p-5">
                <Hourglass className="mt-0.5 h-5 w-5 shrink-0 text-[#D3AEFF]"/>
                <div className="text-sm text-slate-500"><div className="font-semibold text-white">Payment awaiting verification</div><p>We received {awaiting.length === 1 ? 'your payment details': `${awaiting.length} payment submissions`} for {formatINR(pendingProof)}. The finance team will verify {awaiting.length === 1 ? 'it': 'them'} and your registration will be confirmed by email. This usually takes 1–2 working days.</p></div>
              </div>
            )}

            {reg.payments.filter((p: any) => p.status !== 'created').length > 0 && (
              <div className="card p-6">
                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Payment history</div>
                <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Transaction</th><th>Date</th><th>Mode</th><th className="text-right">Amount</th><th>Status</th></tr></thead><tbody>
                  {reg.payments.filter((p: any) => p.status !== 'created').map((p: any) => (
                    <tr key={p.id}><td className="font-mono text-xs text-white">{p.txn_code}</td><td className="text-slate-500">{fmtDateTime(p.paid_at ?? p.created_at)}</td><td className="text-slate-500">{PAYMENT_MODE_LABEL[p.mode]}</td><td className="text-right tabular-nums text-white">{formatINR(p.amount)}</td><td><LedgerBadge s={p.status} />{p.status === 'rejected'&& p.remarks && <div className="mt-1 text-xs text-rose-700">{p.remarks}</div>}</td></tr>
                  ))}
                </tbody></table></div>
              </div>
            )}
          </div>

          <aside className="space-y-6">
            <div className="neon-panel overflow-hidden rounded-[24px] p-6">
              <div className="rounded-2xl border border-[#FC2C9C]/40 bg-[linear-gradient(100deg,rgba(153,70,253,.3),rgba(252,44,156,.22),rgba(2,183,253,.16))] px-5 py-4 text-white">
                <div className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF9BD1]">Payment summary</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums">{formatINR(reg.total_payable)}</div>
              </div>
              <dl className="mt-5 grid gap-2.5 text-sm">
                {reg.include_conference && <Row l="Conference registration fee"v={formatINR(reg.conference_fee)} />}
                <Row l="Workshop charges"v={formatINR(reg.workshop_total)} />
                {Number(reg.auto_discount) > 0 && <Row l="Discounts"v={`– ${formatINR(reg.auto_discount)}`} green />}
                {Number(reg.coupon_discount) > 0 && <Row l={`Coupon ${reg.coupon_code}`} v={`– ${formatINR(reg.coupon_discount)}`} green />}
                {Number(reg.waiver_amount) > 0 && <Row l="Complimentary waiver"v={`– ${formatINR(reg.waiver_amount)}`} green />}
                {Number(reg.tax_amount) > 0 && <Row l={ev.tax_label ?? 'Tax'} v={formatINR(reg.tax_amount)} />}
                <div className="my-1 border-t border-white/10"/>
                <Row l="Total payable"v={formatINR(reg.total_payable)} bold />
                <Row l="Amount already paid"v={formatINR(reg.net_paid)} />
                <Row l="Pending balance"v={formatINR(reg.balance_due)} bold accent />
              </dl>
            </div>

            <SavedSessions sessions={sessions} />
            {reg.status !== 'cancelled'&& (
              <div className="card p-6 text-center">
                <div className="mb-3 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400"><QrCode className="h-4 w-4 text-[#02B7FD]"/>Check-in QR code</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/public/registrations/${reg.reg_code}/qr${q}`} alt={`Check-in QR code for ${reg.reg_code}`} className="mx-auto h-48 w-48 rounded-2xl border border-white/15 bg-white p-2"/>
                <p className="mt-3 text-xs text-slate-500">{reg.status === 'confirmed'? 'Show this at the registration desk and workshop halls.': 'Your QR code becomes valid for entry once the registration is confirmed.'}</p>
                <a href={`/api/public/registrations/${reg.reg_code}/qr${q}&download=1`} className="btn-outline btn-sm mt-3">Download QR</a>
              </div>
            )}
            <div className="card grid gap-2 p-6">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Downloads</div>
              <a href={`/api/public/registrations/${reg.reg_code}/acknowledgement${q}`} className="btn-outline justify-start"><FileText className="h-4 w-4 text-[#69D8FF]"/>Registration acknowledgement (PDF)</a>
              {hasVerified ? <a href={`/api/public/registrations/${reg.reg_code}/receipt${q}`} className="btn-outline justify-start"><Receipt className="h-4 w-4 text-[#69D8FF]"/>Payment receipt (PDF)</a>
                : <div className="flex items-center gap-2 rounded-xl border border-dashed border-white/15 px-4 py-2.5 text-sm text-slate-400"><Download className="h-4 w-4"/>Receipt available after payment verification</div>}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

function Row({ l, v, bold, green, accent }: { l: string; v: string; bold?: boolean; green?: boolean; accent?: boolean }) {
  return <div className={`flex justify-between gap-4 ${bold ? 'font-semibold': ''}`}><dt className={bold ? 'text-white': 'text-slate-500'}>{l}</dt><dd className={`tabular-nums ${green ? 'text-emerald-700': accent ? 'text-[#69D8FF]': 'text-white'}`}>{v}</dd></div>;
}
