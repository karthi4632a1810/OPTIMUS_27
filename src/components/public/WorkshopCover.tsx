import { Activity, Baby, Bone, Brain, Dna, Ear, Eye, FlaskConical, HeartPulse, Microscope, Scale, Scan, Stethoscope, Syringe, Wind, Scissors, Dumbbell, BookOpenCheck, Pill, Hand } from 'lucide-react';
import { cn } from '@/lib/format';

const MAP: [RegExp, any][] = [
  [/emergency|life support|bls|cardio/i, HeartPulse], [/forensic/i, Scale], [/pharma/i, Pill], [/ortho/i, Bone], [/surgery|surgical/i, Scissors],
  [/obstet|gyn|obg/i, Baby], [/neuro/i, Brain], [/respir|pulmon/i, Wind], [/ent|otorhino/i, Ear], [/radio|imaging/i, Scan], [/biochem|molecular/i, Dna],
  [/medicine|ecg/i, Activity], [/ophthal|eye/i, Eye], [/sport/i, Dumbbell], [/community|research/i, BookOpenCheck], [/uro/i, Stethoscope],
  [/anat/i, Hand], [/anaes|anest/i, Syringe], [/micro/i, Microscope], [/patho/i, FlaskConical],
];

const FALLBACK_COVERS: [RegExp, string][] = [
  [/emergency|life support|bls/i, '/workshops/emergency-medicine.jpg'],
  [/forensic/i, '/workshops/forensic-medicine.jpg'],
];

const CYBER_THEMES = [
  { bg: 'bg-[radial-gradient(ellipse_at_78%_30%,rgba(2,183,253,.42),transparent_58%),radial-gradient(ellipse_at_22%_80%,rgba(252,44,156,.36),transparent_60%),linear-gradient(155deg,#120B32,#07051A)]', stroke: 'text-[#69D8FF]/25', accent: 'border-[#02B7FD]/45' },
  { bg: 'bg-[radial-gradient(ellipse_at_72%_25%,rgba(252,44,156,.44),transparent_58%),radial-gradient(ellipse_at_20%_82%,rgba(153,70,253,.4),transparent_60%),linear-gradient(155deg,#1A0830,#07051A)]', stroke: 'text-[#FF85DC]/25', accent: 'border-[#FC2C9C]/45' },
  { bg: 'bg-[radial-gradient(ellipse_at_75%_35%,rgba(181,55,255,.45),transparent_58%),radial-gradient(ellipse_at_22%_78%,rgba(2,183,253,.36),transparent_60%),linear-gradient(155deg,#130A36,#07051A)]', stroke: 'text-[#D8A6FF]/25', accent: 'border-[#B537FF]/45' },
  { bg: 'bg-[radial-gradient(ellipse_at_75%_28%,rgba(253,101,53,.4),transparent_58%),radial-gradient(ellipse_at_25%_82%,rgba(252,44,156,.38),transparent_60%),linear-gradient(155deg,#1C0A2E,#07051A)]', stroke: 'text-[#FDBA45]/25', accent: 'border-[#FB9513]/45' },
];

export function WorkshopCover({ title, speciality, image, className, tier }: { title: string; speciality: string | null; image: string | null; className?: string; tier?: string }) {
  const key = `${speciality ?? ''} ${title}`;
  const Icon = MAP.find(([re]) => re.test(key))?.[1] ?? Stethoscope;
  const resolved = image ?? FALLBACK_COVERS.find(([re]) => re.test(key))?.[1] ?? null;
  const theme = CYBER_THEMES[(title.length + (speciality?.length ?? 0)) % CYBER_THEMES.length];

  return (
    <div className={cn('relative overflow-hidden bg-[#0A071E]', !resolved && theme.bg, className)}>
      {resolved ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={resolved} alt={title} className="h-full w-full object-cover transition-transform duration-700 ease-premium group-hover:scale-105" loading="lazy"/>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,5,24,.32)_0%,rgba(8,5,24,.06)_45%,rgba(8,5,24,.9)_100%)]" aria-hidden/>
        </>
      ) : (
        <>
          <div className="hero-grid absolute inset-0 opacity-50" aria-hidden/>
          <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-35" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden>
            <path d="M0 155 H110 L130 155 L146 112 L162 184 L178 136 L192 155 H400" fill="none" stroke="currentColor" className="text-[#02B7FD]" strokeWidth="1.2"/>
            <circle cx="315" cy="96" r="64" fill="none" stroke="currentColor" className="text-[#FC2C9C]" strokeWidth="0.9" strokeDasharray="4 6"/>
            <circle cx="315" cy="96" r="46" fill="none" stroke="currentColor" className="text-[#02B7FD]" strokeWidth="0.9"/>
          </svg>
          <Icon className={cn('absolute right-8 top-1/2 h-28 w-28 -translate-y-1/2 transition-transform duration-700 ease-premium group-hover:scale-110 group-hover:-rotate-3', theme.stroke)} strokeWidth={1.2} aria-hidden/>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(8,5,24,.82)_100%)]" aria-hidden/>
        </>
      )}
      <div className={cn('absolute left-4 top-4 grid h-11 w-11 place-items-center rounded-xl border bg-[#0D0726]/70 text-white backdrop-blur-md', resolved ? 'border-white/25': theme.accent)}>
        <Icon className="h-5 w-5" strokeWidth={1.8}/>
      </div>
      {tier && (
        <div className="absolute right-4 top-4 rounded-full border border-white/25 bg-[#0D0726]/75 px-3 py-1 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-white/95 backdrop-blur-md">
          {tier} workshop
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(252,44,156,.55),rgba(2,183,253,.55),transparent)]" aria-hidden/>
    </div>
  );
}
