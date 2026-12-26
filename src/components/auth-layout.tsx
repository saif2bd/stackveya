import { CheckCircle2 } from "lucide-react";
import { BrandMark } from "@/components/site/brand";

const points = ["Ten guided stages, from requirements to deployment", "Eleven studios: code, diagrams, SQL, APIs, testing and more", "A real PBL project with lecturer feedback"];

/** Split-screen layout for sign-in, sign-up and account recovery. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="grid min-h-screen bg-cream lg:grid-cols-[1fr_1.05fr]">
      <section className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col">
        <div className="sv-cta-glow" aria-hidden="true" />
        <div className="relative"><BrandMark light /></div>
        <div className="relative mt-auto">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-peach">Your journey into full-stack development</p>
          <p className="mt-4 text-4xl font-extrabold leading-tight">Learn. Design. Develop.<span className="block text-peach">Build beyond the classroom.</span></p>
          <ul className="mt-8 space-y-3">{points.map(p => <li key={p} className="flex items-start gap-3 text-white/80"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-peach" aria-hidden="true" />{p}</li>)}</ul>
        </div>
        <p className="relative mt-12 text-xs text-white/50">Free for students. Your work stays private until you choose to share it with a class.</p>
      </section>
      <section className="grid place-items-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><BrandMark /></div>
          {children}
        </div>
      </section>
    </main>
  );
}
