import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/format';

/* ── GlassCard ─────────────────────────────────────────────────────── */
export function GlassCard({ children, className, hover = true }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={cn('card', hover && 'card-hover', className)}>{children}</div>;
}

/* ── GradientBorder ────────────────────────────────────────────────── */
export function GradientBorder({ children, className, radius = 'rounded-3xl'}: { children: ReactNode; className?: string; radius?: string }) {
  return (
    <div className={cn('relative p-px', radius, 'bg-[linear-gradient(120deg,rgba(253,101,53,.85),rgba(252,44,156,.65),rgba(172,37,241,.55),rgba(153,70,253,.65),rgba(33,142,253,.55),rgba(2,183,253,.75))]', className)}>
      <div className={cn('h-full w-full bg-[#0A0720]/90 backdrop-blur-xl', radius)}>{children}</div>
    </div>
  );
}

/* ── GradientText ──────────────────────────────────────────────────── */
export function GradientText({ children, className, soft }: { children: ReactNode; className?: string; soft?: boolean }) {
  return <span className={cn(soft ? 'gradient-text-soft': 'gradient-text', className)}>{children}</span>;
}

/* ── GlassButton ───────────────────────────────────────────────────── */
type BtnVariant = 'primary'| 'gold'| 'outline'| 'dark'| 'ghost'| 'danger';
const V: Record<BtnVariant, string> = {
  primary: 'btn-primary', gold: 'btn-gold', outline: 'btn-outline', dark: 'btn-dark', ghost: 'btn-ghost', danger: 'btn-danger',
};
export function GlassButton({ children, href, variant = 'primary', className, size, ...rest }: {
  children: ReactNode; href?: string; variant?: BtnVariant; className?: string; size?: 'sm';
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = cn(V[variant], size === 'sm'&& 'btn-sm', className);
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button className={cls} {...rest}>{children}</button>;
}

/* ── NeonBadge ─────────────────────────────────────────────────────── */
type NeonTone = 'pink'| 'cyan'| 'violet'| 'orange'| 'green'| 'amber'| 'red'| 'slate';
const NEON: Record<NeonTone, string> = {
  pink: 'bg-[rgba(252,44,156,0.14)] text-[#FF8FB8] border-[rgba(252,44,156,0.35)]',
  cyan: 'bg-[rgba(2,183,253,0.12)] text-[#7FF0FF] border-[rgba(2,183,253,0.35)]',
  violet: 'bg-[rgba(153,70,253,0.16)] text-[#D3AEFF] border-[rgba(153,70,253,0.4)]',
  orange: 'bg-[rgba(253,101,53,0.14)] text-[#FDBA45] border-[rgba(253,101,53,0.38)]',
  green: 'bg-[rgba(16,185,129,0.12)] text-[#6EE7B7] border-[rgba(52,211,153,0.32)]',
  amber: 'bg-[rgba(245,158,11,0.12)] text-[#FCD34D] border-[rgba(251,191,36,0.34)]',
  red: 'bg-[rgba(244,63,94,0.12)] text-[#FDA4AF] border-[rgba(251,113,133,0.34)]',
  slate: 'bg-[rgba(255,255,255,0.06)] text-slate-500 border-white/10',
};
export function NeonBadge({ children, tone = 'violet', className, dot }: { children: ReactNode; tone?: NeonTone; className?: string; dot?: boolean }) {
  return (
    <span className={cn('badge backdrop-blur-md', NEON[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current"/>}
      {children}
    </span>
  );
}

/* ── SectionHeading ────────────────────────────────────────────────── */
export function SectionHeading({ eyebrow, title, intro, center, className }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; center?: boolean; className?: string }) {
  return (
    <div className={cn('mb-10 max-w-3xl', center && 'mx-auto text-center', className)}>
      {eyebrow && <div className={cn('eyebrow mb-4', center && 'justify-center')}>{eyebrow}</div>}
      <h2 className="h-section text-white">{title}</h2>
      {intro && <p className="mt-4 text-base leading-relaxed text-slate-500 sm:text-lg">{intro}</p>}
    </div>
  );
}
