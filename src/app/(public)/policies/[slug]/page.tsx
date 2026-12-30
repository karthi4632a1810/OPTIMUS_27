import { notFound } from 'next/navigation';
import { getActiveEvent } from '@/lib/event';
import { PageHero } from '@/components/public/PageHero';
import { GradientText, NeonBadge } from '@/components/glass';
import { Stagger, StaggerItem } from '@/components/motion';
import { CalendarDays, FileText, Scale, ShieldCheck } from 'lucide-react';

export const metadata = { title: 'Policies'};

export default async function Policy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = await getActiveEvent();
  const map: Record<string, [string, string | null, any]> = {
    privacy: ['Privacy policy', ev.privacy_policy, ShieldCheck],
    cancellation: ['Registration & cancellation policy', ev.cancellation_policy, CalendarDays],
    terms: ['Terms of registration', ev.terms, FileText],
  };
  const p = map[slug];
  if (!p) notFound();
  const body = p[1] ?? 'This policy will be published soon.';
  const items = body.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  const Icon = p[2];
  return (
    <>
      <PageHero eyebrow="Policies" title={p[0]} />
      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rounded-[28px]">
          {[{ v: items.length, l: 'Policy sections'}, { v: ev.name, l: 'Event'}, { v: 'Living document', l: 'Last reviewed by the committee'}].map((x, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3.5 sm:px-6 sm:py-5">
              <div className="font-display text-lg font-bold tabular-nums text-white sm:text-2xl">{x.v}</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80 sm:tracking-[0.14em]">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-14">
        <div className="container-x max-w-4xl">
          <Stagger className="space-y-4" gap={0.1}>
            {items.map((chunk, i) => (
              <StaggerItem key={i}>
                <div className="neon-panel card-hover rounded-[22px] p-6 sm:p-8">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]"><Icon className="h-4 w-4"/></span>
                    <div className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFE600]">Section {i + 1} of {items.length}</div>
                  </div>
                  <div className="whitespace-pre-line text-[15px] leading-relaxed text-slate-500">{chunk}</div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
          <div className="neon-panel mt-8 rounded-2xl p-5 text-sm text-slate-500">
            This policy is kept with the organising committee. Questions? See the <a className="font-semibold text-[#00F0FF] transition hover:underline" href="/contact">contact page</a>.
          </div>
        </div>
      </section>
    </>
  );
}
