'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, Check, Clock, Info, Loader2, Lock, MapPin, Tag, Users, X } from 'lucide-react';
import { cn, formatINR, fmtDate, fmtTime, istDateKey } from '@/lib/format';
import { INDIAN_STATES } from '@/lib/india';
import { overlaps } from '@/lib/workshop-shared';
import { Stepper } from './Stepper';
import { GlassButton, GradientText } from '@/components/glass';
import { NeonBadge } from '@/components/glass';
import { ScrollReveal } from '@/components/motion';

type W = { id: string; title: string; speciality: string | null; tier: string; starts_at: string; ends_at: string; venue: string | null; fee: number; capacity: number; available: number; status: string; waitlist: boolean };
type Cat = { id: string; name: string; description: string | null; fee: number; requires_medical_reg: boolean };
type Quote = { lines: { label: string; amount: number; note?: string }[]; total: number; conferenceFee: number; workshopTotal: number; autoDiscount: number; couponDiscount: number; tax: number; waitlistedTotal: number };

const MOBILE = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DRAFT_KEY = 'reg-draft-v1';

export function RegistrationWizard(props: {
  categories: Cat[]; workshops: W[]; conferenceMandatory: boolean; preselect: string | null; open: boolean; closedReason: string | null; eventName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [d, setD] = useState({ title: 'Dr.', full_name: '', email: '', mobile: '', whatsapp: '', sameWa: true, city: '', state: 'Tamil Nadu', institution: '', department: '', designation: '', medical_reg_no: ''});
  const [categoryId, setCategoryId] = useState('');
  const [includeConf, setIncludeConf] = useState(true);
  const [selected, setSelected] = useState<string[]>(props.preselect ? [props.preselect] : []);
  const [waitlist, setWaitlist] = useState<string[]>([]);
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [ws, setWs] = useState(props.workshops);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) setD((x) => ({ ...x, ...JSON.parse(raw) }));
    } catch {}
    if (props.preselect) {
      const w = props.workshops.find((x) => x.id === props.preselect);
      if (w && w.status === 'sold_out') setWaitlist([w.id]);
    }
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {}
  }, [d]);

  useEffect(() => {
    if (step !== 2) return;
    fetch('/api/public/workshops', { cache: 'no-store'}).then((r) => r.json()).then((j) => j.workshops && setWs(j.workshops)).catch(() => {});
  }, [step]);

  const mustIncludeConf = props.conferenceMandatory && selected.length > 0;
  const effectiveConf = includeConf || mustIncludeConf;
  const cat = props.categories.find((c) => c.id === categoryId);
  const selectedWs = ws.filter((w) => selected.includes(w.id));
  const days = useMemo(() => [...new Set(ws.map((w) => istDateKey(w.starts_at)))].sort(), [ws]);

  function set<K extends keyof typeof d>(k: K, v: (typeof d)[K]) { setD((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: ''})); }

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (d.full_name.trim().length < 2) e.full_name = 'Enter your full name';
      if (!EMAIL.test(d.email.trim())) e.email = 'Enter a valid email address';
      if (!MOBILE.test(d.mobile.trim())) e.mobile = 'Enter a valid 10-digit Indian mobile number';
      if (!d.sameWa && d.whatsapp && !MOBILE.test(d.whatsapp.trim())) e.whatsapp = 'Enter a valid 10-digit WhatsApp number';
      if (d.city.trim().length < 2) e.city = 'Enter your city';
      if (!d.state) e.state = 'Select your state';
      if (d.institution.trim().length < 2) e.institution = 'Enter your institution or medical college';
    }
    if (s === 1) {
      if (!categoryId) e.category = 'Select a delegate category';
      if (cat?.requires_medical_reg && !d.medical_reg_no.trim()) e.medical_reg_no = 'Medical registration number is required for this category';
    }
    if (s === 2) {
      if (!effectiveConf && selected.length === 0) e.workshops = 'Select at least one workshop, or include the conference registration.';
      for (const w of selectedWs) if (w.status === 'sold_out'&& !waitlist.includes(w.id)) e.workshops = `“${w.title}” is sold out. Remove it or join its waiting list.`;
    }
    if (s === 3 && !consent) e.consent = 'Please accept the terms to continue';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (!validate(step)) { window.scrollTo({ top: 0, behavior: 'smooth'}); return; }
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth'});
  }

  async function loadQuote(code = appliedCoupon) {
    setQuoting(true);
    try {
      const r = await fetch('/api/public/quote', { method: 'POST', headers: { 'Content-Type': 'application/json'},
        body: JSON.stringify({ category_id: categoryId || undefined, include_conference: effectiveConf, workshop_ids: selected, join_waitlist: waitlist, coupon_code: code || undefined }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setQuote(j.quote);
      if (code) setCouponMsg(j.couponError ?? `Coupon ${code.toUpperCase()} applied`);
      if (j.couponError) setAppliedCoupon('');
      return j;
    } catch (e: any) {
      setServerError(e.message ?? 'Could not calculate the fee');
    } finally { setQuoting(false); }
  }
  useEffect(() => { if (step === 3) loadQuote(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [step]);

  function toggle(w: W) {
    setErrors((e) => ({ ...e, workshops: ''}));
    if (selected.includes(w.id)) { setSelected(selected.filter((x) => x !== w.id)); setWaitlist(waitlist.filter((x) => x !== w.id)); return; }
    setSelected([...selected, w.id]);
    if (w.status === 'sold_out') setWaitlist([...waitlist, w.id]);
  }

  async function submit() {
    if (!validate(3)) return;
    setSubmitting(true); setServerError(null);
    try {
      const r = await fetch('/api/public/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json'},
        body: JSON.stringify({ title: d.title, full_name: d.full_name, email: d.email, mobile: d.mobile, whatsapp: d.sameWa ? d.mobile : d.whatsapp, city: d.city, state: d.state,
          institution: d.institution, department: d.department, designation: d.designation, medical_reg_no: d.medical_reg_no, category_id: categoryId,
          include_conference: effectiveConf, workshop_ids: selected, join_waitlist: waitlist, coupon_code: appliedCoupon || '', consent: true }) });
      const j = await r.json();
      if (!r.ok) {
        if (j.details?.soldOut) { setStep(2); await fetch('/api/public/workshops').then((x) => x.json()).then((x) => x.workshops && setWs(x.workshops)); }
        throw new Error(j.fields ? Object.values(j.fields).flat().join(' ') : j.error);
      }
      try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
      router.push(`/registration/${j.code}?t=${encodeURIComponent(j.token)}&new=1`);
    } catch (e: any) {
      setServerError(e.message ?? 'Registration failed. Please try again.');
      setSubmitting(false);
    }
  }

  if (!props.open)
    return (
      <Shell step={0} eventName={props.eventName}>
        <div className="glass-panel mx-auto max-w-xl rounded-3xl p-10 text-center">
          <Lock className="mx-auto h-8 w-8 text-[#69D8FF]"/>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">{props.closedReason}</h2>
          <p className="mt-2 text-sm text-slate-400">Please contact the organising committee for assistance.</p>
        </div>
      </Shell>
    );

  const inp = (name: keyof typeof d, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input id={name} className={cn('input', errors[name] && 'border-[rgba(251,113,133,.8)] focus:border-rose-400 focus:ring-rose-400/20')} value={String(d[name])} onChange={(e) => set(name, e.target.value as any)} aria-invalid={!!errors[name]} {...extra} />
  );

  return (
    <Shell step={step} eventName={props.eventName}>
      {serverError && (
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-[rgba(251,113,133,.45)] bg-[rgba(244,63,94,.10)] p-4 text-sm text-[#FDA4AF]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/><div className="flex-1">{serverError}</div>
          <button onClick={() => setServerError(null)} aria-label="Dismiss"><X className="h-4 w-4 opacity-70"/></button>
        </div>
      )}

      {step === 0 && (
        <div className="neon-panel overflow-hidden rounded-[24px]">
          <div className="relative border-b border-white/10 bg-[linear-gradient(100deg,rgba(2,183,253,.14),rgba(153,70,253,.16)_55%,rgba(252,44,156,.12))] px-6 py-6">
            <StepHead n={1} title="Personal details" sub="As they should appear on your certificate and receipt."/>
          </div>
          <div className="p-6 sm:p-8">
            <div className="grid gap-5 sm:grid-cols-6">
              <div className="sm:col-span-1"><F error={errors.title} name="title"label="Title" req><select id="title" className="input" value={d.title} onChange={(e) => set('title', e.target.value)}>{['Dr.', 'Mr.', 'Ms.', 'Prof.'].map((t) => <option key={t}>{t}</option>)}</select></F></div>
              <div className="sm:col-span-5"><F error={errors.full_name} name="full_name"label="Full name" req>{inp('full_name', { autoComplete: 'name', placeholder: 'e.g. Priya Raman'})}</F></div>
              <div className="sm:col-span-3"><F error={errors.email} name="email"label="Email address" req hint="Your confirmation and receipt will be sent here.">{inp('email', { type: 'email', autoComplete: 'email', inputMode: 'email'})}</F></div>
              <div className="sm:col-span-3"><F error={errors.mobile} name="mobile"label="Mobile number" req>{inp('mobile', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '98XXXXXXXX'})}</F></div>
              <div className="sm:col-span-6 -mt-2">
                <label className="flex items-center gap-2 text-sm text-slate-400"><input type="checkbox" className="h-4 w-4 rounded border-white/25 bg-transparent text-[#9946FD] focus:ring-[#02B7FD]" checked={d.sameWa} onChange={(e) => set('sameWa', e.target.checked)} /> WhatsApp number is the same as mobile</label>
              </div>
              {!d.sameWa && <div className="sm:col-span-3"><F error={errors.whatsapp} name="whatsapp"label="WhatsApp number">{inp('whatsapp', { type: 'tel', inputMode: 'tel'})}</F></div>}
              <div className="sm:col-span-3"><F error={errors.city} name="city"label="City" req>{inp('city', { autoComplete: 'address-level2'})}</F></div>
              <div className="sm:col-span-3"><F error={errors.state} name="state"label="State" req><select id="state" className="input" value={d.state} onChange={(e) => set('state', e.target.value)}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></F></div>
              <div className="sm:col-span-6"><F error={errors.institution} name="institution"label="Institution or medical college" req>{inp('institution', { autoComplete: 'organization'})}</F></div>
              <div className="sm:col-span-3"><F error={errors.department} name="department"label="Department">{inp('department')}</F></div>
              <div className="sm:col-span-3"><F error={errors.designation} name="designation"label="Designation / year of study" hint="e.g. Final year MBBS, Intern, Assistant Professor">{inp('designation')}</F></div>
              <div className="sm:col-span-3"><F error={errors.medical_reg_no} name="medical_reg_no"label="Medical registration number" hint="If applicable (NMC / State Medical Council)">{inp('medical_reg_no')}</F></div>
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="neon-panel overflow-hidden rounded-[24px]">
          <div className="relative border-b border-white/10 bg-[linear-gradient(100deg,rgba(153,70,253,.18),rgba(2,183,253,.12))] px-6 py-6">
            <StepHead n={2} title="Delegate category" sub="The conference fee depends on your category."/>
          </div>
          <div className="p-6 sm:p-8">
            {errors.category && <p className="err -mt-3 mb-4" role="alert">{errors.category}</p>}
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delegate category">
              {props.categories.map((c) => {
                const on = categoryId === c.id;
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => { setCategoryId(c.id); setErrors({}); }}
                    className={cn('flex items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-all duration-300',
                      on ? 'border-[rgba(2,183,253,.55)] bg-[linear-gradient(120deg,rgba(153,70,253,.22),rgba(2,183,253,.10))]': 'border-white/10 hover:border-white/25 hover:bg-white/[0.04]')}>
                    <div>
                      <div className="font-semibold text-white">{c.name}</div>
                      {c.description && <div className="mt-0.5 text-xs text-slate-400">{c.description}</div>}
                    </div>
                    <div className="text-right">
                      <div className="font-bold tabular-nums text-white">{formatINR(c.fee)}</div>
                      <div className="text-[11px] text-slate-400">conference</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {cat?.requires_medical_reg && (
              <div className="mt-6 max-w-sm"><F error={errors.medical_reg_no} name="medical_reg_no"label="Medical registration number" req>{inp('medical_reg_no')}</F></div>
            )}
            <label className={cn('mt-6 flex items-start gap-3 rounded-2xl border p-4', mustIncludeConf ? 'border-[rgba(255,191,36,.45)] bg-[rgba(245,158,11,.08)]': 'border-white/10 bg-white/[0.03]')}>
              <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-white/25 bg-transparent text-[#9946FD] focus:ring-[#02B7FD]" checked={effectiveConf} disabled={mustIncludeConf} onChange={(e) => setIncludeConf(e.target.checked)} />
              <span className="text-sm text-slate-400"><span className="font-semibold text-white">Include conference registration</span>{cat && <span className="text-slate-500"> — {formatINR(cat.fee)}</span>}
                <span className="block text-slate-500">{props.conferenceMandatory ? 'Conference registration is required for workshop bookings at this event.': 'Untick if you are registering for workshops only.'}</span></span>
            </label>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="neon-panel overflow-hidden rounded-[24px]">
          <div className="relative border-b border-white/10 bg-[linear-gradient(100deg,rgba(2,183,253,.16),rgba(181,55,255,.16))] px-6 py-6">
            <StepHead n={3} title="Workshop selection" sub="Select one or more workshops. Sessions that clash with your selection are disabled automatically."/>
          </div>
          <div className="p-6 sm:p-8">
            {errors.workshops && <p className="err -mt-3 mb-4" role="alert">{errors.workshops}</p>}
            <div className="space-y-8">
              {days.map((day, di) => (
                <div key={day}>
                  <div className="mb-3 flex items-center gap-3"><NeonBadge tone="orange">Day {di + 1}</NeonBadge><span className="text-sm font-semibold text-white">{fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long'})}</span></div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {ws.filter((w) => istDateKey(w.starts_at) === day).map((w) => {
                      const on = selected.includes(w.id);
                      const clash = !on ? selectedWs.find((s) => overlaps(s, w)) : null;
                      const closed = w.status === 'closed';
                      const soldOut = w.status === 'sold_out';
                      const disabled = !on && (!!clash || closed || (soldOut && !w.waitlist));
                      return (
                        <button key={w.id} type="button" onClick={() => !disabled && toggle(w)} aria-pressed={on} disabled={disabled}
                          className={cn('relative flex flex-col rounded-2xl border p-4 text-left transition-all duration-300',
                            on ? 'border-[rgba(2,183,253,.55)] bg-[linear-gradient(120deg,rgba(153,70,253,.22),rgba(2,183,253,.10))]': disabled ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-60': 'border-white/10 hover:border-white/25 hover:bg-white/[0.04]')}>
                          <span className={cn('absolute right-4 top-4 grid h-5 w-5 place-items-center rounded-md border transition', on ? 'border-[#02B7FD] bg-[linear-gradient(135deg,#9946FD,#02B7FD)] text-[#06181E]': 'border-white/20 bg-white/[0.05]')}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                          <span className="pr-8 text-[11px] font-bold uppercase tracking-[0.16em] text-[#69D8FF]">{w.speciality} · {w.tier}</span>
                          <span className="mt-1 pr-8 font-semibold text-white">{w.title}</span>
                          <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5"/>{fmtTime(w.starts_at)} – {fmtTime(w.ends_at)}</span>
                            {w.venue && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5"/>{w.venue}</span>}
                          </span>
                          <span className="mt-3 flex items-center justify-between">
                            <span className="font-bold tabular-nums text-white">{formatINR(w.fee)}</span>
                            <span className={cn('flex items-center gap-1 text-xs font-medium', soldOut ? 'text-[#FDA4AF]': w.status === 'few'? 'text-[#FCD34D]': 'text-emerald-700')}>
                              <Users className="h-3.5 w-3.5"/>{closed ? 'Registration closed': soldOut ? (w.waitlist ? 'Sold out — waiting list': 'Sold out') : `${w.available} seats left`}
                            </span>
                          </span>
                          {clash && <span className="mt-2 flex items-center gap-1 text-xs font-medium text-[#FCD34D]"><AlertTriangle className="h-3.5 w-3.5"/>Clashes with “{clash.title}”</span>}
                          {on && soldOut && <span className="mt-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-white">You will join the waiting list — no fee is charged unless a seat is allotted.</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="neon-panel overflow-hidden rounded-[24px] lg:col-span-3">
            <div className="relative border-b border-white/10 bg-[linear-gradient(100deg,rgba(252,44,156,.16),rgba(153,70,253,.16)_55%,rgba(2,183,253,.12))] px-6 py-6">
              <StepHead n={4} title="Payment summary" sub="Fees are calculated on the server from the current fee configuration."/>
            </div>
            <div className="p-6 sm:p-8">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">Delegate</dt><dd className="font-semibold text-white">{d.title} {d.full_name}</dd></div>
                <div><dt className="text-slate-500">Category</dt><dd className="font-semibold text-white">{cat?.name}</dd></div>
                <div><dt className="text-slate-500">Email</dt><dd className="font-semibold text-white">{d.email}</dd></div>
                <div><dt className="text-slate-500">Mobile</dt><dd className="font-semibold text-white">{d.mobile}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Institution</dt><dd className="font-semibold text-white">{d.institution}</dd></div>
              </dl>
              {selectedWs.length > 0 && (
                <div className="mt-6"><div className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Workshops</div>
                  <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.025]">{selectedWs.map((w) => (
                    <li key={w.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div><div className="font-medium text-white">{w.title}{waitlist.includes(w.id) && <span className=" badge ml-2 bg-midnight text-[#FCD34D] ring-1 ring-[#FCD34D]/40">Waiting list</span>}</div><div className="flex items-center gap-1 text-xs text-slate-400"><CalendarDays className="h-3 w-3"/>{fmtDate(w.starts_at, { day: '2-digit', month: 'short'})} · {fmtTime(w.starts_at)}–{fmtTime(w.ends_at)}</div></div><div className="tabular-nums text-white">{formatINR(w.fee)}</div></li>
                  ))}</ul></div>
              )}
              <div className="mt-6">
                <label className="label" htmlFor="coupon">Coupon code</label>
                <div className="flex gap-2">
                  <div className="relative flex-1"><Tag className="absolute left-3 top-3 h-4 w-4 text-slate-400"/><input id="coupon" className="input pl-9 uppercase" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Optional"/></div>
                  {appliedCoupon ? <GlassButton variant="outline" size="sm" onClick={() => { setAppliedCoupon(''); setCoupon(''); setCouponMsg(null); loadQuote(''); }}>Remove</GlassButton>
                    : <GlassButton variant="outline" size="sm" disabled={!coupon.trim() || quoting} onClick={async () => { const j = await loadQuote(coupon.trim()); if (j && !j.couponError) setAppliedCoupon(coupon.trim().toUpperCase()); }}>Apply</GlassButton>}
                </div>
                {couponMsg && <p className={cn('mt-1.5 text-xs font-medium', appliedCoupon ? 'text-emerald-700': 'text-rose-700')}>{couponMsg}</p>}
              </div>
              <label className="mt-6 flex items-start gap-3 text-sm text-slate-400">
                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-white/25 bg-transparent text-[#9946FD] focus:ring-[#02B7FD]" checked={consent} onChange={(e) => { setConsent(e.target.checked); setErrors({}); }} />
                <span>I confirm the details are correct and accept the <a className="font-semibold text-[#69D8FF] underline-offset-2 hover:underline" href="/policies/terms" target="_blank">terms</a>, <a className="font-semibold text-[#69D8FF] underline-offset-2 hover:underline" href="/policies/cancellation" target="_blank">cancellation policy</a> and <a className="font-semibold text-[#69D8FF] underline-offset-2 hover:underline" href="/policies/privacy" target="_blank">privacy policy</a>.</span>
              </label>
              {errors.consent && <p className="err" role="alert">{errors.consent}</p>}
            </div>
          </div>
          <aside className="lg:col-span-2">
            <div className="neon-panel overflow-hidden rounded-[24px] p-6">
              <div className="rounded-2xl border border-[#FC2C9C]/40 bg-[linear-gradient(100deg,rgba(153,70,253,.28),rgba(252,44,156,.2),rgba(2,183,253,.16))] px-5 py-4 text-white">
                <div className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF9BD1]">Amount payable</div>
                <div className="mt-1 font-display text-3xl font-bold tabular-nums">{quote ? formatINR(quote.total) : '—'}</div>
              </div>
              <div className="mt-5">
                {quoting && !quote ? <div className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin"/>Calculating…</div> : quote && (
                  <dl className="grid gap-2.5 text-sm">
                    {quote.lines.map((l, i) => (
                      <div key={i} className="flex justify-between gap-4"><dt className="text-slate-500">{l.label}{l.note && <span className="block text-[11px] text-slate-400">{l.note}</span>}</dt><dd className={cn('tabular-nums', l.amount < 0 ? 'text-[#6EF7CC]': 'text-white')}>{l.amount < 0 ? `– ${formatINR(-l.amount)}`: formatINR(l.amount)}</dd></div>
                    ))}
                    <div className="mt-2 flex justify-between border-t border-white/10 pt-3 font-semibold text-white"><dt>Total payable</dt><dd className="tabular-nums">{formatINR(quote.total)}</dd></div>
                    <div className="flex justify-between text-slate-500"><dt>Amount already paid</dt><dd className="tabular-nums">{formatINR(0)}</dd></div>
                    <div className="flex justify-between font-semibold"><dt className="text-[#00F0FF]">Pending balance</dt><dd className="tabular-nums text-white">{formatINR(quote.total)}</dd></div>
                  </dl>
                )}
                <p className="mt-5 flex gap-2 rounded-2xl border border-[#02B7FD]/30 bg-[#02B7FD]/5 p-3 text-xs leading-relaxed text-slate-500"><Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF]"/>Workshop seats are held for your registration. You can pay online, by UPI or by bank transfer on the next step.</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {step > 0 ? <GlassButton variant="outline" className="w-full sm:w-auto" onClick={() => { setStep(step - 1); setServerError(null); }} disabled={submitting}><ArrowLeft className="h-4 w-4"/> Back</GlassButton> : <span className="hidden sm:block" />}
        {step < 3 ? <GlassButton variant="primary" className="w-full sm:w-auto" onClick={next}>Continue <ArrowRight className="h-4 w-4"/></GlassButton>
          : <GlassButton variant="primary" className="w-full sm:w-auto" onClick={submit} disabled={submitting || quoting || !quote}>{submitting ? <><Loader2 className="h-4 w-4 animate-spin"/>Registering…</> : <>Confirm & proceed to payment <ArrowRight className="h-4 w-4"/></>}</GlassButton>}
      </div>
    </Shell>
  );
}

function F({ name, label, children, hint, req, error }: { name: string; label: string; children: React.ReactNode; hint?: string; req?: boolean; error?: string }) {
  return <div><label className="label" htmlFor={name}>{label}{req && <span className="text-rose-700"> *</span>}</label>{children}{error ? <p className="err" role="alert">{error}</p> : hint ? <p className="help">{hint}</p> : null}</div>;
}

function StepHead({ n, title, sub }: { n: number; title: string; sub?: string }) {
  return <div className="relative"><div className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFE600]">Step {n} of 6</div><h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">{title}</h2>{sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}</div>;
}

function Shell({ step, eventName, children }: { step: number; eventName: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl pb-20">
      <div className="relative mb-6">
        <div className="mb-5 flex items-center gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#FC2C9C]/65 bg-[#FC2C9C]/10 font-display text-base font-bold text-[#FFE600]">
            {step + 1}
          </div>
          <div>
            <div className="font-display text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFE600]">Six-step registration</div>
            <div className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">{step === 3 ? 'Confirm your registration': `Step ${step + 1} of 6`}</div>
          </div>
        </div>
        <div className="neon-panel rounded-[24px] p-4 sm:rounded-[28px] sm:p-7">
          <p className="text-sm leading-relaxed text-slate-500 sm:text-base">
            <GradientText>{eventName}</GradientText> — we need a few details from you. Seats are held as soon as you confirm; you pay after.
          </p>
          <div className="mt-5 sm:mt-6"><Stepper current={step} /></div>
        </div>
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
