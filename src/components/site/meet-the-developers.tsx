import Image from "next/image";
import { GraduationCap, Mail } from "lucide-react";
import { developers, SHOW_PERSONAL_EMAILS } from "@/content/developers";

/** Three equal cards (one column on phones, three from 768px). Subtle lift on hover; entrance animation respects reduced motion. */
export function MeetTheDevelopers() {
  return (
    <section id="developers" aria-labelledby="developers-h" className="scroll-mt-24 py-16">
      <div className="sv-container">
        <p className="sv-eyebrow">The team</p>
        <h2 id="developers-h" className="mt-2 text-3xl font-extrabold">Meet the Developers</h2>
        <p className="mt-2 max-w-2xl text-muted">StackVeya was designed and built by three Computer Science students at Albukhary International University.</p>
        <ul className="mt-10 grid gap-6 md:grid-cols-3" data-testid="developers">
          {developers.map((d, i) => (
            <li key={d.name} className="sv-dev-card group flex flex-col overflow-hidden rounded-[1.75rem] border border-sand bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0" style={{ animationDelay: `${i * 90}ms` }}>
              <div className="relative aspect-[4/5] overflow-hidden bg-pale">
                <Image src={d.photo} alt={d.photoAlt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover object-top transition duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100" priority={i === 0} />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-xl font-bold text-navy">{d.name}</h3>
                <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-ink"><GraduationCap size={17} className="mt-0.5 shrink-0 text-terracotta-dark" aria-hidden="true" /><span>{d.programme}<br />{d.university}</span></p>
                <ul className="mt-4 space-y-1.5 border-t border-sand pt-4 text-sm" aria-label={`Email addresses for ${d.name}`}>
                  <li><a href={`mailto:${d.universityEmail}`} className="inline-flex items-center gap-2 break-all font-semibold text-terracotta-dark underline decoration-terracotta/40 underline-offset-2 hover:decoration-terracotta-dark"><Mail size={15} className="shrink-0" aria-hidden="true" />{d.universityEmail}</a></li>
                  {SHOW_PERSONAL_EMAILS && <li><a href={`mailto:${d.personalEmail}`} className="inline-flex items-center gap-2 break-all font-semibold text-terracotta-dark underline decoration-terracotta/40 underline-offset-2 hover:decoration-terracotta-dark"><Mail size={15} className="shrink-0" aria-hidden="true" />{d.personalEmail}</a></li>}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
