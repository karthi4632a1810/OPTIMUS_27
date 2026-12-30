import { getActiveEvent } from '@/lib/event';
import { committee } from '@/lib/public-data';
import { PageHero } from '@/components/public/PageHero';
import { Avatar } from '@/components/public/PersonCard';
import { GradientText, NeonBadge } from '@/components/glass';
import { Stagger, StaggerItem, ScrollReveal } from '@/components/motion';

export const metadata = { title: 'Organising Committee'};

export default async function Committee() {
  const ev = await getActiveEvent();
  const m = await committee(ev.id);
  const groups = [...new Set(m.map((x) => x.group_name ?? 'Organising Committee'))];
  return (
    <>
      <PageHero eyebrow="Organising committee" title="The people behind the event" intro={ev.organising_department ?? undefined} />
      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rounded-[28px]">
          {[
            { v: m.length, l: 'Committee members listed'},
            { v: groups.length, l: 'Committees'},
            { v: ev.start_date === '2027-02-25'? 2027 : 0, l: 'Edition year'},
          ].map((x, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3.5 sm:px-6 sm:py-5">
              <div className="font-display text-2xl font-bold tabular-nums text-white">{x.v}</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80 sm:tracking-[0.14em]">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-14 sm:py-16">
        <div className="container-x space-y-12">
          {groups.map((g) => (
            <div key={g}>
              <ScrollReveal>
                <div className="mb-5 flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-2xl font-bold text-white">{g}</h2>
                  <NeonBadge tone="violet">{m.filter((x) => (x.group_name ?? 'Organising Committee') === g).length} members</NeonBadge>
                </div>
              </ScrollReveal>
              <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.07}>
                {m.filter((x) => (x.group_name ?? 'Organising Committee') === g).map((x) => (
                  <StaggerItem key={x.id}>
                    <div className="card card-hover group flex h-full items-center gap-4 rounded-[20px] border border-[#B537FF]/45 bg-[linear-gradient(165deg,rgba(18,12,48,.9),rgba(9,7,26,.96))] p-4">
                      <div className="shrink-0 rounded-2xl p-[1.5px] bg-[linear-gradient(135deg,#FFE600,#FC2C9C,#9946FD,#02B7FD)]">
                        <div className="overflow-hidden rounded-[14px] bg-[#0B0722]">
                          <Avatar name={x.name} photo={x.photo_url} className="h-14 w-14 rounded-[14px] text-base"/>
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE600]">{x.role}</div>
                        <div className="font-display text-sm font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{x.name}</div>
                        {x.designation && <div className="mt-0.5 text-xs text-slate-500">{x.designation}</div>}
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
