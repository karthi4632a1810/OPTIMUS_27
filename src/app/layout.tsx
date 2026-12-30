import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getActiveEvent } from '@/lib/event';
import { MotionProvider } from '@/components/motion';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const ev = await getActiveEvent();
    return {
      title: { default: `${ev.name} · ${ev.institution_name ?? ''}`, template: `%s · ${ev.name}`},
      description: ev.tagline ?? ev.overview?.slice(0, 160) ?? undefined,
      openGraph: { title: ev.name, description: ev.tagline ?? undefined, images: ev.banner_url ? [ev.banner_url] : undefined },
    };
  } catch {
    return { title: 'Medical Conference'};
  }
}
export const viewport: Viewport = { themeColor: '#060414', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className="scroll-smooth">
      <body>
        {/* Ambient neon silk waves background layer — always behind content */}
        <div className="site-bg" aria-hidden>
          <div className="site-grid"/>
          <div className="orb orb-1"/>
          <div className="orb orb-2"/>
          <div className="orb orb-3"/>
          <svg className="absolute inset-x-0 top-0 h-[440px] w-full opacity-55" viewBox="0 0 1440 440" preserveAspectRatio="none">
            <defs>
              <linearGradient id="bg-silk-left" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                <stop offset="55%" stopColor="#9946FD" stopOpacity="0.4"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
              </linearGradient>
              <linearGradient id="bg-silk-right" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#02B7FD" stopOpacity="0.8"/>
                <stop offset="55%" stopColor="#9946FD" stopOpacity="0.35"/>
                <stop offset="100%" stopColor="#FC2C9C" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M-40 160 C160 40, 260 220, 480 40 C560 -20, 620 -20, 690 -40" fill="none" stroke="url(#bg-silk-left)" strokeWidth="2.2"/>
            <path d="M-40 210 C190 95, 310 240, 560 80" fill="none" stroke="url(#bg-silk-left)" strokeWidth="1.2" opacity="0.55"/>
            <path d="M1480 180 C1280 50, 1180 210, 960 40" fill="none" stroke="url(#bg-silk-right)" strokeWidth="2.2"/>
            <path d="M1480 230 C1260 110, 1130 230, 890 70" fill="none" stroke="url(#bg-silk-right)" strokeWidth="1.2" opacity="0.55"/>
          </svg>
          <div className="site-vignette"/>
        </div>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
