import type { ReactNode } from 'react';
import { ScrollReveal } from '@/components/motion';

export function PageHero({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden pb-9 pt-28 sm:pb-14 sm:pt-44">
      <div className="hero-grid absolute inset-0 -z-10 opacity-70" aria-hidden />
      <div className="absolute -left-28 top-6 -z-10 h-80 w-80 rounded-full bg-[#9946FD]/35 blur-[110px]" aria-hidden />
      <div className="absolute -right-16 top-10 -z-10 h-72 w-72 rounded-full bg-[#FC2C9C]/20 blur-[110px]" aria-hidden />
      <div className="absolute bottom-0 left-1/3 -z-10 h-56 w-72 rounded-full bg-[#02B7FD]/15 blur-[110px]" aria-hidden />
      <svg className="pointer-events-none absolute right-0 top-0 -z-10 h-56 w-full max-w-3xl opacity-70" viewBox="0 0 800 220" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="ph-wave-r" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9946FD" stopOpacity="0"/>
            <stop offset="48%" stopColor="#FC2C9C" stopOpacity="0.82"/>
            <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.88"/>
          </linearGradient>
        </defs>
        <path d="M0 120 C210 20, 420 155, 640 50 C710 18, 755 8, 800 0" fill="none" stroke="url(#ph-wave-r)" strokeWidth="2"/>
        <path d="M90 155 C280 55, 470 180, 700 72 C740 52, 775 38, 800 28" fill="none" stroke="url(#ph-wave-r)" strokeWidth="1.2" opacity="0.55"/>
      </svg>
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-16 w-full opacity-35" viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden>
        <path className="ecg-path" d="M0 60 H480 L508 60 L524 22 L544 88 L562 44 L578 60 H880 L900 60 L914 32 L930 80 L946 60 H1440" fill="none" stroke="#02B7FD" strokeWidth="1.3"/>
      </svg>
      <div className="container-x relative">
        <ScrollReveal>
          {eyebrow && <div className=" eyebrow mb-5">{eyebrow}</div>}
          <h1 className="max-w-4xl font-display text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">
            <span className="gradient-text-soft">{title}</span>
          </h1>
          {intro && <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-500 sm:text-lg">{intro}</p>}
          {children}
        </ScrollReveal>
      </div>
    </section>
  );
}
