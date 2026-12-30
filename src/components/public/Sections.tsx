import { Briefcase, BriefcaseMedical, ChevronDown, GraduationCap, Info, Mail, MapPin, MoreHorizontal, Navigation, Phone, Stethoscope, Ticket, UserCheck, Users } from 'lucide-react';
import type { EventRow } from '@/lib/event';
import { formatINR, fmtDate } from '@/lib/format';
import { SectionTitle } from '@/components/ui';
import { Stagger, StaggerItem } from '@/components/motion';

const CAT_ICON: [RegExp, any][] = [
  [/undergraduate|mbbs|student/i, GraduationCap],
  [/intern/i, Briefcase],
  [/postgraduate|pg|md|ms|dnb/i, GraduationCap],
  [/resident/i, Stethoscope],
  [/consultant/i, UserCheck],
  [/faculty|teacher/i, Users],
  [/practitioner|doctor/i, BriefcaseMedical],
];
const FEE_PILLS = [
  'border-[#02B7FD]/65 bg-[#02B7FD]/10 text-[#80EAFF]',
  'border-[#9946FD]/65 bg-[#9946FD]/15 text-[#DEC2FF]',
  'border-[#D946EF]/65 bg-[#D946EF]/15 text-[#F5B0FF]',
  'border-[#FD6535]/65 bg-[#FD6535]/15 text-[#FFB89A]',
  'border-[#FFE600]/65 bg-[#FFE600]/10 text-[#FFF180]',
  'border-[#B537FF]/65 bg-[#B537FF]/15 text-[#E3BEFF]',
  'border-[#02B7FD]/65 bg-[#02B7FD]/10 text-[#80EAFF]',
  'border-[#FC2C9C]/65 bg-[#FC2C9C]/10 text-[#FF9BD1]',
];

export function FeeTable({ cats, ev }: { cats: any[]; ev: EventRow }) {
  const eb = cats.some((c) => c.early_bird_fee != null && c.early_bird_until && new Date(c.early_bird_until) > new Date());
  return (
    <div className="neon-panel overflow-hidden rounded-[24px]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[linear-gradient(100deg,rgba(2,183,253,.2),rgba(153,70,253,.22)_50%,rgba(252,44,156,.2))] px-3.5 py-3.5 text-white sm:gap-4 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.08em] sm:gap-2.5 sm:text-[13px] sm:tracking-[0.12em]">
          <Users className="h-4 w-4 shrink-0 text-[#7CE5FF]"/> <span className="truncate">Delegate category</span>
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          {eb && <span className="hidden font-display text-[11px] font-bold uppercase tracking-[0.1em] text-[#6EF7CC] sm:inline">Early bird</span>}
          <div className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.08em] sm:gap-2 sm:text-[13px] sm:tracking-[0.12em]">
            <Ticket className="h-4 w-4 shrink-0 text-[#FF9BD1]"/> Fee
          </div>
        </div>
      </div>

      <ul className="divide-y divide-white/[0.08]">
        {cats.map((c, i) => {
          const Icon = CAT_ICON.find(([re]) => re.test(`${c.name} ${c.description ?? ''}`))?.[1] ?? MoreHorizontal;
          const pill = FEE_PILLS[i % FEE_PILLS.length];
          const hasEb = eb && c.early_bird_fee != null && c.early_bird_until && new Date(c.early_bird_until) > new Date();
          return (
            <li key={c.id} className="group flex items-center justify-between gap-2.5 px-3 py-3 transition-colors duration-300 hover:bg-white/[0.035] sm:gap-3 sm:px-6 sm:py-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/[0.04] text-[#D8F3FF] transition-colors duration-300 group-hover:border-[#02B7FD]/55 group-hover:text-white sm:h-10 sm:w-10">
                  <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]"/>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-[12px] font-bold text-white sm:text-sm">{c.name}</div>
                  {c.description && <div className="mt-0.5 truncate text-[11px] text-slate-500 sm:text-xs">{c.description}</div>}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                {hasEb && (
                  <div className="hidden text-right sm:block">
                    <div className="font-display text-xs font-bold tabular-nums text-[#6EF7CC]">{formatINR(c.early_bird_fee)}</div>
                    <div className="text-[10px] text-slate-400">till {fmtDate(c.early_bird_until)}</div>
                  </div>
                )}
                <span className={`inline-flex min-w-[74px] items-center justify-center rounded-full border px-2.5 py-1 font-display text-[11px] font-bold tabular-nums sm:min-w-[92px] sm:px-3.5 sm:py-1.5 sm:text-[13px] ${pill}`}>
                  {formatINR(c.conference_fee)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-white/10 p-4 sm:p-5">
        <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7CE5FF]"/>
          <div>
            Workshop fees are charged per workshop session in addition to the conference fee{ev.conference_mandatory_for_workshops ? ' (conference registration is required to book workshops)' : ''}.{' '}
            {ev.tax_enabled ? `${ev.tax_label} at ${ev.tax_percent}% is applicable.` : 'All fees are inclusive of applicable taxes.'}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FaqList({ items }: { items: any[] }) {
  return (
    <div className="grid gap-3">
      {items.map((f) => (
        <details key={f.id} className="card card-hover group px-5 py-4 open:border-[rgba(2,183,253,.45)] [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">
            {f.question}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-slate-400 transition group-open:rotate-180 group-open:border-[rgba(2,183,253,.4)] group-open:text-[#69D8FF]">
              <ChevronDown className="h-4 w-4"/>
            </span>
          </summary>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-500">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function VenueBlock({ ev }: { ev: EventRow }) {
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="neon-panel card-hover relative overflow-hidden rounded-[22px] p-7 lg:col-span-2">
        <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-[#9946FD]/20 blur-3xl" aria-hidden />
        <div className="relative grid h-12 w-12 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]">
          <MapPin className="h-5 w-5"/>
        </div>
        <h3 className="relative mt-4 font-display text-xl font-bold text-white">{ev.venue_name}</h3>
        <p className="relative mt-2 text-sm leading-relaxed text-slate-500">{ev.venue_address}</p>
        <div className="relative mt-5 grid gap-2 text-sm text-slate-500">
          <div><span className="font-semibold text-[#FFE600]">Dates:</span> {fmtDate(ev.start_date, { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric'})} – {fmtDate(ev.end_date, { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric'})}</div>
        </div>
        {ev.map_url && <a href={ev.map_url} target="_blank" rel="noreferrer" className="btn-primary relative mt-6 w-full sm:w-auto"><Navigation className="h-4 w-4"/> Open in Google Maps</a>}
      </div>
      <div className="neon-panel min-h-[320px] overflow-hidden rounded-[22px] p-1.5 lg:col-span-3">
        {ev.map_embed_url ? (
          <iframe title="Venue map" src={ev.map_embed_url} className="h-full min-h-[310px] w-full rounded-[16px] border-0 grayscale-[25%] contrast-[1.05]" loading="lazy" referrerPolicy="no-referrer-when-downgrade"/>
        ) : (
          <div className="grid h-full place-items-center p-8 text-sm text-slate-500">Map link available above.</div>
        )}
      </div>
    </div>
  );
}

export function ContactBlock({ ev }: { ev: EventRow }) {
  const items = [
    ev.contact_email && { icon: Mail, label: 'Email', value: ev.contact_email, href: `mailto:${ev.contact_email}`, card: 'border-[#02B7FD]/55 bg-[linear-gradient(165deg,rgba(10,20,52,.9),rgba(8,7,26,.96))]', ic: 'border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]'},
    ev.contact_phone && { icon: Phone, label: 'Phone', value: ev.contact_phone, href: `tel:${ev.contact_phone.replace(/\s/g, '')}`, card: 'border-[#B537FF]/55 bg-[linear-gradient(165deg,rgba(22,12,50,.9),rgba(10,7,28,.96))]', ic: 'border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]'},
    ev.contact_whatsapp && { icon: Phone, label: 'WhatsApp', value: ev.contact_whatsapp, href: `https://wa.me/${ev.contact_whatsapp.replace(/\D/g, '')}`, card: 'border-[#00E5A0]/50 bg-[linear-gradient(165deg,rgba(8,28,38,.9),rgba(8,7,26,.96))]', ic: 'border-[#00E5A0]/55 bg-[#00E5A0]/10 text-[#6EF7CC]'},
    ev.contact_address && { icon: MapPin, label: 'Address', value: ev.contact_address, href: ev.map_url ?? undefined, card: 'border-[#FC2C9C]/55 bg-[linear-gradient(165deg,rgba(32,10,46,.9),rgba(10,7,28,.96))]', ic: 'border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]'},
  ].filter(Boolean) as any[];
  return (
    <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.07}>
      {items.map((i) => (
        <StaggerItem key={i.label}>
          <a href={i.href} target={i.href?.startsWith('http') ? '_blank': undefined} rel="noreferrer" className={`card card-hover group flex h-full flex-col rounded-[22px] border p-5 ${i.card}`}>
            <div className={`grid h-11 w-11 place-items-center rounded-xl border ${i.ic}`}>
              <i.icon className="h-5 w-5"/>
            </div>
            <div className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFE600]">{i.label}</div>
            <div className="mt-1 break-words font-semibold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{i.value}</div>
          </a>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function SponsorsGrid({ items }: { items: any[] }) {
  const tiers = [...new Set(items.map((s) => s.tier ?? 'Partner'))];
  return (
    <div className="space-y-8">
      {tiers.map((t) => (
        <div key={t}>
          <div className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t}</div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {items.filter((s) => (s.tier ?? 'Partner') === t).map((s) => (
              <a key={s.id} href={s.website ?? undefined} target="_blank" rel="noreferrer" className="neon-panel card-hover grid h-24 w-48 place-items-center rounded-2xl p-4 opacity-85 transition hover:opacity-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.logo_url ? <img src={s.logo_url} alt={s.name} className="max-h-14 max-w-full object-contain" loading="lazy"/> : <span className="text-center font-semibold text-slate-500">{s.name}</span>}
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export { SectionTitle };
