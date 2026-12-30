import { cn } from '@/lib/format';
import { NeonBadge } from '@/components/glass';

export function Avatar({ name, photo, className }: { name: string; photo: string | null; className?: string }) {
  const initials = name.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').split(/\s+/).map((s) => s[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo} alt={name} className={cn('object-cover', className)} loading="lazy"/>
  ) : (
    <div className={cn('grid place-items-center bg-[linear-gradient(135deg,#9946FD,#AC25F1_50%,#FC2C9C)] font-display font-bold text-white', className)} aria-hidden>{initials || '•'}</div>
  );
}

export function PersonCard({ name, title, designation, department, institution, bio, photo, badge }: {
  name: string; title?: string | null; designation?: string | null; department?: string | null; institution?: string | null; bio?: string | null; photo: string | null; badge?: string;
}) {
  const full = `${title ?? ''} ${name}`.trim();
  return (
    <article className="card card-hover group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#B537FF]/45 bg-[linear-gradient(165deg,rgba(18,12,48,.9),rgba(9,7,26,.96))] p-5">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(252,44,156,.7),rgba(2,183,253,.7),transparent)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden />
      <div className="flex items-start gap-4">
        <div className="relative shrink-0 rounded-2xl p-[1.5px] bg-[linear-gradient(135deg,#FFE600,#FC2C9C,#9946FD,#02B7FD)]">
          <div className="overflow-hidden rounded-[14px] bg-[#0B0722]">
            <Avatar name={full} photo={photo} className="h-[70px] w-[70px] rounded-[14px] text-lg transition-transform duration-700 ease-premium group-hover:scale-105"/>
          </div>
        </div>
        <div className="min-w-0">
          {badge && <NeonBadge tone="pink" className="mb-1.5">{badge}</NeonBadge>}
          <h3 className="font-display text-[15px] font-bold leading-snug text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{full}</h3>
          {designation && <div className="mt-0.5 text-sm leading-snug text-slate-500">{designation}</div>}
        </div>
      </div>
      {(department || institution) && <div className="mt-4 text-[13px] leading-relaxed text-[#7CE5FF]">{[department, institution].filter(Boolean).join(' · ')}</div>}
      {bio && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-slate-500">{bio}</p>}
    </article>
  );
}

export const SpeakerCard = PersonCard;
