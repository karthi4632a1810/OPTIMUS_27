export const metadata = { robots: { index: false } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
      <div className="hero-grid absolute inset-0 opacity-60" aria-hidden />
      <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-[linear-gradient(135deg,rgba(117,69,255,.55),transparent)] blur-[110px] animate-drift" aria-hidden />
      <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-[linear-gradient(135deg,rgba(255,40,126,.45),transparent)] blur-[110px] animate-driftAlt" aria-hidden />
      <div className="relative w-full max-w-md">{children}</div>
    </div>
  );
}
