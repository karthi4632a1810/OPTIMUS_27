'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { cn } from '@/lib/format';
import { BRAND_BUTTERFLY_GIF } from '@/lib/brand';

type Item = { href: string; label: string; children?: { href: string; label: string; desc?: string }[] };

const NAV: Item[] = [
  { href: '/', label: 'Home'},
  {
    href: '/about', label: 'About',
    children: [
      { href: '/about', label: 'About Event', desc: 'Overview, objectives and highlights'},
      { href: '/committee', label: 'Organising Committee', desc: 'The people behind OPTIMUS'},
      { href: '/venue', label: 'Venue', desc: 'Campus location and travel'},
      { href: '/contact', label: 'Contact', desc: 'Email, phone and FAQs'},
    ],
  },
  { href: '/workshops', label: 'Workshops'},
  {
    href: '/programme', label: 'Programme',
    children: [
      { href: '/programme', label: 'Scientific Programme', desc: 'Day-wise sessions and schedule'},
      { href: '/events', label: 'Events', desc: 'Competitions, sessions and activities'},
    ],
  },
  { href: '/speakers', label: 'Speakers'},
];

const isActive = (path: string, item: Item) =>
  item.href === '/'? path === '/': path === item.href || path.startsWith(item.href + '/') || (item.children ?? []).some((c) => c.href === path);

export function SiteHeader({ name, logo, edition, overHero }: { name: string; logo: string | null; edition: string | null; overHero?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 18);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { setOpen(false); setMenu(null); }, [path]);

  const clear = overHero && path === '/'&& !scrolled && !open;

  return (
    <header className="fixed inset-x-0 top-0 z-50 no-print">
      {/* Scroll progress line */}
      <motion.div style={{ scaleX: progress }} className="absolute inset-x-0 top-0 z-10 h-[2px] origin-left bg-[linear-gradient(90deg,#FD6535,#FC2C9C,#AC25F1,#9946FD,#218EFD,#02B7FD)]" aria-hidden />
      <div className="container-x">
        <div className={cn(
          'mt-2.5 flex h-[58px] items-center justify-between gap-2 rounded-full px-3 pl-3.5 transition-[border-color,background-color] duration-300 sm:mt-3 sm:h-[64px] sm:gap-3 sm:pl-4',
          clear ? 'border border-transparent bg-transparent': 'border border-white/10 bg-[#0D0417]/75 backdrop-blur-2xl',
        )}>
          <Link href="/" className="group flex min-w-0 items-center gap-3" aria-label={`${name} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo ?? BRAND_BUTTERFLY_GIF} alt="" className="logo-glow h-10 w-auto shrink-0 object-contain"/>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-[15px] font-bold tracking-tight text-white transition-colors duration-300 group-hover:text-[#FDBA45]">{name}</span>
              {edition && <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FDBA45]">{edition}</span>}
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
            {NAV.map((item) => {
              const active = isActive(path, item);
              const openDrop = menu === item.label;
              return (
                <div key={item.label} className="relative" onMouseEnter={() => item.children && setMenu(item.label)} onMouseLeave={() => item.children && setMenu(null)}>
                  <Link
                    href={item.href}
                    onFocus={() => item.children && setMenu(item.label)}
                    aria-haspopup={item.children ? 'menu': undefined}
                    aria-expanded={item.children ? openDrop : undefined}
                    className={cn(
                      'neon-outline relative inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[13px] font-medium transition-[color,background-color] duration-300 ease-premium',
                      active
                        ? 'text-white': 'text-slate-600 hover:bg-white/[0.04] hover:text-white',
                    )}
                  >
                    {active && (
                      <motion.span layoutId="nav-active" transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                        className="absolute inset-0 -z-10 rounded-full border border-[#D946EF]/70 bg-[linear-gradient(135deg,rgba(252,44,156,.16),rgba(153,70,253,.14),rgba(2,183,253,.12))]"/>
                    )}
                    {item.label}
                    {item.children && <ChevronDown className={cn('h-3 w-3 transition-transform duration-300', openDrop && 'rotate-180')} />}
                  </Link>
                  <AnimatePresence>
                    {item.children && openDrop && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute left-1/2 top-full w-72 -translate-x-1/2 pt-3">
                        <div role="menu" className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#140622]/95 p-2 backdrop-blur-2xl">
                          <div className="absolute inset-x-4 top-0 h-px bg-[linear-gradient(90deg,transparent,#FC2C9C,#02B7FD,transparent)]"/>
                          {item.children.map((c) => (
                            <Link key={c.href} href={c.href} role="menuitem" onClick={() => setMenu(null)}
                              className={cn(
                                'neon-outline group flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-[background-color,border-color] duration-300 ease-premium',
                                path === c.href
                                  ? 'bg-white/[0.08]': 'hover:bg-white/[0.05]',
                              )}>
                              <span className="text-[13px] font-semibold text-white transition-colors duration-300 group-hover:text-[#69D8FF]">{c.label}</span>
                              {c.desc && <span className="text-[11px] leading-snug text-slate-400">{c.desc}</span>}
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/admin/login" className="neon-outline hidden whitespace-nowrap rounded-full border border-white/25 bg-white/[0.04] px-4 py-1.5 text-[13px] font-medium text-white/90 transition-colors duration-300 hover:border-transparent hover:bg-white/[0.08] hover:text-white md:inline-flex">Admin</Link>
            <Link href="/register" className="btn-primary hidden px-5 py-2 text-[13px] sm:inline-flex">
              Register Now <ArrowRight className="h-3.5 w-3.5"/>
            </Link>
            <button onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center rounded-full text-white transition hover:bg-white/10 lg:hidden" aria-label={open ? 'Close menu': 'Open menu'} aria-expanded={open}>
              {open ? <X className="h-5 w-5"/> : <Menu className="h-5 w-5"/>}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="lg:hidden">
            <div className="fixed inset-0 top-[84px] bg-[#0D0417]/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
            <motion.nav initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile" className="relative mx-4 mt-2 max-h-[calc(100vh-108px)] overflow-y-auto rounded-3xl border border-white/15 bg-[#140622]/95 p-4 backdrop-blur-2xl">
              <div className="grid gap-1">
                {NAV.flatMap((n) => (n.children ? [{ href: n.href, label: n.label }, ...n.children.filter((c) => c.href !== n.href)] : [{ href: n.href, label: n.label }]))
                  .filter((n, i, arr) => arr.findIndex((x) => x.href === n.href) === i)
                  .map((n) => (
                    <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
                      className={cn('flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-medium transition', path === n.href ? 'bg-[linear-gradient(100deg,rgba(253,101,53,.18),rgba(172,37,241,.18),rgba(2,183,253,.14))] text-white': 'text-slate-500 hover:bg-white/5 hover:text-white')}>
                      {n.label} <ArrowRight className="h-4 w-4 opacity-40"/>
                    </Link>
                  ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4">
                <Link href="/register" onClick={() => setOpen(false)} className="btn-primary col-span-2 py-3">Register Now <ArrowRight className="h-4 w-4"/></Link>
                <Link href="/admin/login" onClick={() => setOpen(false)} className="btn-outline justify-center py-2.5 text-xs">Admin Login</Link>
                <Link href="/programme" onClick={() => setOpen(false)} className="btn-outline justify-center py-2.5 text-xs">Programme PDF</Link>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
