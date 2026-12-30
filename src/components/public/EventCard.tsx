import type { ReactNode } from 'react';
import { cn } from '@/lib/format';
import { NeonBadge } from '@/components/glass';

const TONE_MAP = {
  pink: {
    card: 'border-[#FC2C9C]/55 bg-[linear-gradient(165deg,rgba(32,10,46,.9),rgba(10,7,28,.96))]',
    icon: 'border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]',
  },
  cyan: {
    card: 'border-[#02B7FD]/55 bg-[linear-gradient(165deg,rgba(10,20,52,.9),rgba(8,7,26,.96))]',
    icon: 'border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]',
  },
  violet: {
    card: 'border-[#B537FF]/55 bg-[linear-gradient(165deg,rgba(22,12,50,.9),rgba(10,7,28,.96))]',
    icon: 'border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]',
  },
  orange: {
    card: 'border-[#FB9513]/55 bg-[linear-gradient(165deg,rgba(34,14,40,.9),rgba(10,7,28,.96))]',
    icon: 'border-[#FB9513]/60 bg-[#FB9513]/10 text-[#FDBA45]',
  },
};

export function EventCard({ title, description, type, speaker, venue, when, icon: Icon, tone = 'violet', footer }: {
  title: string; description?: string | null; type?: string; speaker?: string | null; venue?: string | null; when?: string | null;
  icon?: any; tone?: 'pink' | 'cyan' | 'violet' | 'orange'; footer?: ReactNode;
}) {
  const t = TONE_MAP[tone];
  return (
    <article className={cn('card card-hover group relative flex h-full flex-col overflow-hidden rounded-[22px] border p-6', t.card)}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(252,44,156,.65),rgba(2,183,253,.65),transparent)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden/>
      <div className="relative flex items-start justify-between gap-3">
        {Icon && (
          <div className={cn('grid h-12 w-12 place-items-center rounded-xl border backdrop-blur-md transition-colors duration-300', t.icon)}>
            <Icon className="h-5 w-5"/>
          </div>
        )}
        {type && <NeonBadge tone={tone}>{type}</NeonBadge>}
      </div>
      <h3 className="relative mt-5 font-display text-base font-bold leading-snug tracking-[0.01em] text-white transition-colors duration-300 group-hover:text-[#00F0FF] sm:text-lg">{title}</h3>
      {description && <p className="relative mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500">{description}</p>}
      {(when || venue || speaker) && (
        <dl className="relative mt-4 grid gap-1.5 text-[13px] text-slate-500">
          {when && <div className="flex items-center gap-2"><span className="text-[#00F0FF]">◷</span><dd>{when}</dd></div>}
          {venue && <div className="flex items-center gap-2"><span className="text-[#FF85DC]">◎</span><dd className="truncate">{venue}</dd></div>}
          {speaker && <div className="flex items-center gap-2"><span className="text-[#FFE600]">✦</span><dd className="truncate">{speaker}</dd></div>}
        </dl>
      )}
      {footer && <div className="relative mt-auto pt-5">{footer}</div>}
    </article>
  );
}
