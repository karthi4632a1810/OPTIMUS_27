import { getActiveEvent } from '@/lib/event';
import { faqs } from '@/lib/public-data';
import { PageHero } from '@/components/public/PageHero';
import { ContactBlock, FaqList } from '@/components/public/Sections';
import { GradientText, NeonBadge } from '@/components/glass';
import { Stagger, StaggerItem, ScrollReveal } from '@/components/motion';
import { Clock, Send, ShieldCheck } from 'lucide-react';

export const metadata = { title: 'Contact'};

export default async function Contact() {
  const ev = await getActiveEvent();
  const f = await faqs(ev.id);
  return (
    <>
      <PageHero eyebrow="Contact" title="Contact the organising committee" intro="For registration, payment or workshop queries, please quote your registration ID."/>

      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rounded-[28px]">
          {[
            { v: ev.contact_email ?? 'Email on file', l: 'Email'},
            { v: ev.contact_phone ?? 'Phone on file', l: 'Phone'},
            { v: ev.contact_whatsapp ?? 'WhatsApp on file', l: 'WhatsApp'},
          ].map((x, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3.5 sm:px-6 sm:py-5">
              <div className="min-w-0 break-all text-sm font-semibold leading-tight text-white">{x.v}</div>
              <div className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80 sm:tracking-[0.14em]">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-14 sm:py-16">
        <div className="container-x space-y-14">
          <div>
            <ScrollReveal>
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <h2 className="h-section text-white"><GradientText>Reach us</GradientText></h2>
                <NeonBadge tone="cyan" dot>We reply within 1–2 working days</NeonBadge>
              </div>
            </ScrollReveal>
            <ContactBlock ev={ev} />
          </div>

          <div>
            <Stagger className="grid gap-5 md:grid-cols-3" gap={0.1}>
              <StaggerItem><div className="card card-hover group h-full rounded-[22px] border border-[#02B7FD]/55 bg-[linear-gradient(165deg,rgba(10,20,52,.9),rgba(8,7,26,.96))] p-6"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]"><Send className="h-5 w-5"/></div><h3 className="mt-4 font-display text-base font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">Registration and fees</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-500">Category questions, payments, invoices and UPI/bank references.</p></div></StaggerItem>
              <StaggerItem><div className="card card-hover group h-full rounded-[22px] border border-[#FB9513]/55 bg-[linear-gradient(165deg,rgba(34,14,40,.9),rgba(10,7,28,.96))] p-6"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#FB9513]/60 bg-[#FB9513]/10 text-[#FDBA45]"><Clock className="h-5 w-5"/></div><h3 className="mt-4 font-display text-base font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">Workshops and programme</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-500">Seats, waiting lists, session queries and alternate session questions.</p></div></StaggerItem>
              <StaggerItem><div className="card card-hover group h-full rounded-[22px] border border-[#B537FF]/55 bg-[linear-gradient(165deg,rgba(22,12,50,.9),rgba(10,7,28,.96))] p-6"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]"><ShieldCheck className="h-5 w-5"/></div><h3 className="mt-4 font-display text-base font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">Your data</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-500">Corrections, access requests and privacy questions from the committee.</p></div></StaggerItem>
            </Stagger>
          </div>

          <div>
            <ScrollReveal>
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <h2 className="font-display text-2xl font-bold text-white">Frequently asked questions</h2>
              </div>
            </ScrollReveal>
            <FaqList items={f} />
          </div>
        </div>
      </section>
    </>
  );
}
