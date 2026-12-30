import { Check } from 'lucide-react';
import { cn } from '@/lib/format';

export const STEPS = ['Personal details', 'Delegate category', 'Workshops', 'Payment summary', 'Payment', 'Confirmation'];

export function Stepper({ current }: { current: number }) {
  return (
    <div>
      <ol className="flex flex-nowrap items-center justify-between gap-1 pb-1" aria-label="Registration progress">
        {STEPS.map((s, i) => {
          const done = i < current, active = i === current;
          return (
            <li key={s} className="flex flex-1 items-center last:flex-none" aria-current={active ? 'step' : undefined}>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ring-1 ring-white/15 backdrop-blur transition-all duration-500',
                  done ? 'bg-[linear-gradient(135deg,#34D399,#02B7FD)] text-[#06281C] ring-white/20': active ? 'bg-[linear-gradient(135deg,#FD6535,#FC2C9C,#9946FD)] text-white ring-white/25': 'bg-white/[0.06] text-slate-400 ring-white/10')}>
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn('hidden whitespace-nowrap text-xs font-medium lg:inline', active ? 'text-white': done ? 'text-slate-500': 'text-slate-400')}>{s}</span>
              </div>
              {i < STEPS.length - 1 && <span className={cn('mx-1 h-px min-w-[6px] flex-1 sm:mx-2', done ? 'bg-[linear-gradient(90deg,#34D399,#02B7FD)]': 'bg-white/15')} />}
            </li>
          );
        })}
      </ol>
      <div className="mt-2 text-center text-xs font-medium text-white lg:hidden">
        Step {current + 1} of {STEPS.length}: <span className="text-[#FDBA45]">{STEPS[current]}</span>
      </div>
    </div>
  );
}
