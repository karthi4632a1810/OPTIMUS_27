import { getActiveEvent, registrationWindow } from '@/lib/event';
import { categories, publicWorkshops } from '@/lib/public-data';
import { conferenceFeeFor } from '@/lib/pricing';
import { RegistrationWizard } from '@/components/register/RegistrationWizard';
import { PageHero } from '@/components/public/PageHero';
import { GlassCard } from '@/components/glass';
import { ScrollReveal, Stagger, StaggerItem, AnimatedCounter } from '@/components/motion';
import { CreditCard, FlaskConical, ListChecks, QrCode } from 'lucide-react';

export const metadata = { title: 'Registration'};

export default async function Register({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const sp = await searchParams;
  const ev = await getActiveEvent();
  const [cats, ws] = await Promise.all([categories(ev.id), publicWorkshops(ev)]);
  const win = registrationWindow(ev);

  return (
    <>
      <PageHero eyebrow="Registration" title="Delegate registration" intro={`Secure, step-by-step registration for ${ev.name}. You will see the exact total before you pay.`} />

      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-2 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:rounded-[28px] lg:grid-cols-4">
          {[
            { v: <AnimatedCounter value={cats.length} />, l: 'Delegate categories'},
            { v: <AnimatedCounter value={ws.length} />, l: 'Workshop sessions'},
            { v: '6', l: 'Steps, then payment'},
            { v: win.open ? 'Open': 'Closed', l: 'Registration window'},
          ].map((x, i) => (
            <ScrollReveal key={i} delay={i * 0.05} className={`${i < 2 ? 'border-b border-white/10 lg:border-b-0' : ''} ${i % 2 === 0 ? 'border-r border-white/10' : ''} ${i < 3 ? 'lg:border-r lg:border-white/10' : 'lg:border-r-0'}`}>
              <div className="flex flex-col items-start gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-3 sm:px-6 sm:py-5">
                <div className="font-display text-2xl font-bold tabular-nums text-white">{x.v}</div>
                <div className="text-[10px] font-semibold uppercase leading-snug tracking-[0.1em] text-white/80 sm:text-[11px] sm:tracking-[0.14em]">{x.l}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>

      <div className="container-x mt-6 pb-10 no-print">
        <Stagger className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" gap={0.08}>
          {[
            { icon: ListChecks, t: 'Personal details', d: 'Name, contact, institution and medical registration number where required.', card: 'border-[#02B7FD]/55 bg-[linear-gradient(165deg,rgba(10,20,52,.9),rgba(8,7,26,.96))]', ic: 'border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]' },
            { icon: FlaskConical, t: 'Workshops', d: 'Pick as many as you like; clashing sessions are disabled.', card: 'border-[#B537FF]/55 bg-[linear-gradient(165deg,rgba(22,12,50,.9),rgba(10,7,28,.96))]', ic: 'border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]' },
            { icon: CreditCard, t: 'Pay online or offline', d: 'Secure gateway, UPI, QR or bank transfer. Bank payments need finance verification.', card: 'border-[#FB9513]/55 bg-[linear-gradient(165deg,rgba(34,14,40,.9),rgba(10,7,28,.96))]', ic: 'border-[#FB9513]/60 bg-[#FB9513]/10 text-[#FDBA45]' },
            { icon: QrCode, t: 'Digital pass', d: 'A private page with your registration ID and a check-in QR code.', card: 'border-[#FC2C9C]/55 bg-[linear-gradient(165deg,rgba(32,10,46,.9),rgba(10,7,28,.96))]', ic: 'border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]' },
          ].map((s) => (
            <StaggerItem key={s.t}>
              <div className={`card card-hover group flex h-full gap-3.5 rounded-[20px] border p-4 ${s.card}`}>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${s.ic}`}><s.icon className="h-5 w-5"/></span>
                <div className="min-w-0">
                  <div className="font-display text-xs font-bold uppercase tracking-[0.06em] text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{s.t}</div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-500">{s.d}</div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      <div className="container-x pb-4">
        <RegistrationWizard
          eventName={ev.name}
          open={win.open}
          closedReason={win.reason}
          conferenceMandatory={ev.conference_mandatory_for_workshops}
          preselect={sp.w && ws.some((w) => w.id === sp.w) ? sp.w : null}
          categories={cats.map((c) => ({ id: c.id, name: c.name, description: c.description, fee: conferenceFeeFor(c), requires_medical_reg: c.requires_medical_reg }))}
          workshops={ws}
        />
      </div>
    </>
  );
}
