import { cn, PAYMENT_STATUS_LABEL, LEDGER_STATUS_LABEL } from '@/lib/format';
import type { ReactNode } from 'react';

export function Badge({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn('badge', TONES[tone], className)}>{children}</span>;
}
export type Tone = 'slate'| 'green'| 'amber'| 'red'| 'blue'| 'cyan'| 'gold'| 'violet'| 'navy';
const TONES: Record<Tone, string> = {
  slate: 'bg-white/[0.06] text-slate-500',
  green: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  red: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
  blue: 'bg-royal-50 text-[#D3AEFF] ring-1 ring-inset ring-royal/30',
  cyan: 'bg-cyan-100/60 text-[#69D8FF] ring-1 ring-inset ring-cyan/25',
  gold: 'bg-gold-50 text-[#FDBA45] ring-1 ring-inset ring-gold/30',
  violet: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
  navy: 'bg-midnight text-white ring-1 ring-inset ring-white/15',
};

export const PAY_TONE: Record<string, Tone> = {
  paid: 'green', partially_paid: 'amber', pending: 'slate', awaiting_verification: 'blue', failed: 'red', refunded: 'violet', partially_refunded: 'violet', complimentary: 'gold',
};
export const REG_TONE: Record<string, Tone> = { confirmed: 'green', pending: 'amber', cancelled: 'red'};
export const LEDGER_TONE: Record<string, Tone> = { created: 'slate', awaiting_verification: 'blue', verified: 'green', rejected: 'red', failed: 'red'};

export function PayBadge({ s }: { s: string }) {
  return <Badge tone={PAY_TONE[s] ?? 'slate'}>{PAYMENT_STATUS_LABEL[s] ?? s}</Badge>;
}
export function RegBadge({ s }: { s: string }) {
  return <Badge tone={REG_TONE[s] ?? 'slate'}>{s[0].toUpperCase() + s.slice(1)}</Badge>;
}
export function LedgerBadge({ s }: { s: string }) {
  return <Badge tone={LEDGER_TONE[s] ?? 'slate'}>{LEDGER_STATUS_LABEL[s] ?? s}</Badge>;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('card', className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Kpi({ label, value, hint, tone = 'royal', icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'royal'| 'cyan'| 'gold'| 'green'| 'red'| 'navy'| 'slate'; icon?: ReactNode }) {
  const bar = {
    royal: 'bg-[linear-gradient(180deg,#FC2C9C,#9946FD)]', cyan: 'bg-[linear-gradient(180deg,#9946FD,#02B7FD)]',
    gold: 'bg-[linear-gradient(180deg,#FD6535,#FC2C9C)]', green: 'bg-[linear-gradient(180deg,#34D399,#02B7FD)]',
    red: 'bg-[linear-gradient(180deg,#FB7185,#AC25F1)]', navy: 'bg-[linear-gradient(180deg,#9946FD,#218EFD)]',
    slate: 'bg-slate-400',
  }[tone];
  const ic = {
    royal: 'bg-royal-50 text-[#D3AEFF] ring-1 ring-royal/30', cyan: 'bg-cyan-100/60 text-[#69D8FF] ring-1 ring-cyan/25',
    gold: 'bg-gold-50 text-[#FDBA45] ring-1 ring-gold/30', green: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    red: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', navy: 'bg-white/[0.06] text-white ring-1 ring-white/15',
    slate: 'bg-white/[0.06] text-slate-500 ring-1 ring-white/10',
  }[tone];
  return (
    <div className="card card-hover relative overflow-hidden p-4 sm:p-5">
      <span className={cn('absolute inset-y-0 left-0 w-1', bar)} />
      <div className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-white/[0.04] blur-2xl"/>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
          <div className="mt-1.5 truncate font-display text-[22px] font-bold tabular-nums tracking-tight text-white sm:text-2xl">{value}</div>
          {hint && <div className="mt-1 text-xs text-slate-400">{hint}</div>}
        </div>
        {icon && <div className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl', ic)}>{icon}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center">
      {icon && <div className="mb-3 text-slate-400">{icon}</div>}
      <div className="font-semibold text-slate-700">{title}</div>
      {children && <div className="mt-1 max-w-md text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, intro, center, light }: { eyebrow?: string; title: string; intro?: ReactNode; center?: boolean; light?: boolean }) {
  return (
    <div className={cn('mb-10 max-w-3xl', center && 'mx-auto text-center')}>
      {eyebrow && <div className={cn('eyebrow mb-4', center && 'justify-center')}>{eyebrow}</div>}
      <h2 className={cn('h-section', light ? 'text-white': 'text-white')}>{title}</h2>
      {intro && <p className={cn('mt-4', light ? 'text-base leading-relaxed text-slate-400 sm:text-lg': 'lead')}>{intro}</p>}
    </div>
  );
}
