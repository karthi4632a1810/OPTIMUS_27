'use client';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, MotionConfig, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/format';

const EASE = [0.22, 1, 0.36, 1] as const;

/* ── MotionProvider: respects reduced-motion for every motion component ── */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/* ── ScrollReveal: fade + rise when the element enters the viewport ──── */
export function ScrollReveal({ children, className, delay = 0, y = 26, once = true }: { children: ReactNode; className?: string; delay?: number; y?: number; once?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '-70px'}}
      transition={{ duration: 0.75, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* ── Stagger group + item ─────────────────────────────────────────────── */
export function Stagger({ children, className, delay = 0, gap = 0.08 }: { children: ReactNode; className?: string; delay?: number; gap?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : 'hidden'}
      whileInView="show"viewport={{ once: true, margin: '-60px'}}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}
export function StaggerItem({ children, className, y = 24 }: { children: ReactNode; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      variants={{ hidden: { opacity: 0, y }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}
    >
      {children}
    </motion.div>
  );
}

/* ── AnimatedCounter ──────────────────────────────────────────────────── */
export function AnimatedCounter({ value, duration = 1.6, decimals = 0, prefix = '', suffix = '', className }: {
  value: number; duration?: number; decimals?: number; prefix?: string; suffix?: string; className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px'});
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce || !Number.isFinite(value)) { setN(value); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - p, 3);
      setN(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration, reduce]);
  return <span ref={ref} className={cn('tabular-nums', className)}>{prefix}{n.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>;
}

/* ── TiltCard: subtle 3D tilt + ambient glow on pointer move ─────────── */
export function TiltCard({ children, className, max = 5 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [max, -max]), { stiffness: 220, damping: 22 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-max, max]), { stiffness: 220, damping: 22 });
  function move(e: React.MouseEvent<HTMLDivElement>) {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }
  function leave() { mx.set(0); my.set(0); }
  return (
    <motion.div ref={ref} onMouseMove={move} onMouseLeave={leave} style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 900 }} className={cn('[transform-style:preserve-3d]', className)}>
      {children}
    </motion.div>
  );
}

/* ── PageTransition: cinematic fade + scale + rise on route change ───── */
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname();
  const reduce = useReducedMotion();
  return (
    <motion.div key={path} initial={reduce ? false : { opacity: 0, y: 12, scale: 0.995 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/* ── GlassTabs: pill tab bar with animated active indicator ──────────── */
export function GlassTabs<T extends string>({ tabs, value, onChange, className, idPrefix = 'tabs'}: {
  tabs: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string; idPrefix?: string;
}) {
  return (
    <div role="tablist" className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-xl', className)}>
      {tabs.map((t) => {
        const on = t.value === value;
        return (
          <button key={t.value} role="tab" aria-selected={on} onClick={() => onChange(t.value)}
            className={cn('relative flex flex-1 shrink-0 items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:py-2 sm:text-sm', on ? 'text-white': 'text-slate-500 hover:text-slate-300')}>
            {on && <motion.span layoutId={`${idPrefix}-pill`} className="absolute inset-0 rounded-full bg-[linear-gradient(100deg,#9946FD,#218EFD,#02B7FD)]" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <span className="relative z-10 flex items-center gap-1.5">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── GlassModal ──────────────────────────────────────────────────────── */
export function GlassModal({ open, onClose, title, children, footer, size = 'md'}: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm'| 'md'| 'lg'| 'xl';
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape'&& onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!mounted) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl'}[size];
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4"initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#0D0417]/80 backdrop-blur-sm" onClick={onClose} />
          <motion.div role="dialog" aria-modal="true"initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} transition={{ duration: 0.3, ease: EASE }}
            className={cn('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#190728]/95 backdrop-blur-2xl sm:rounded-3xl', w)}>
            <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,#FC2C9C,#02B7FD,transparent)]"/>
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
              <div className="min-w-0 text-base font-semibold text-white">{title}</div>
              <button onClick={onClose} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white" aria-label="Close"><X className="h-4 w-4"/></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Small context used by session bookmarks (localStorage) ───────────── */
const BookmarkCtx = createContext<{ saved: string[]; toggle: (id: string) => void }>({ saved: [], toggle: () => {} });
export const useBookmarks = () => useContext(BookmarkCtx);
export const BOOKMARK_KEY = 'optimus27-saved-sessions-v1';
export function BookmarkProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    try { const raw = localStorage.getItem(BOOKMARK_KEY); if (raw) setSaved(JSON.parse(raw)); } catch {}
  }, []);
  function toggle(id: string) {
    setSaved((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      try { localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }
  return <BookmarkCtx.Provider value={{ saved, toggle }}>{children}</BookmarkCtx.Provider>;
}
