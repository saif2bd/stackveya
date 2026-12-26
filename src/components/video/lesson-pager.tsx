import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { lessonHref, type LessonVideo } from "@/lib/lesson-videos";

type Item = Pick<LessonVideo, "slug" | "replaces_lesson_slug" | "title" | "stage"> | null;

/** Previous / next StackVeya Original lesson in curriculum order. */
export function LessonPager({ previous, next }: { previous: Item; next: Item }) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Lesson navigation" className="mt-8 grid gap-3 sm:grid-cols-2" data-testid="lesson-pager">
      {previous ? (
        <Link href={lessonHref(previous)} rel="prev" className="sv-card sv-card-hover flex items-center gap-3 p-4">
          <ArrowLeft size={18} className="shrink-0 text-terracotta" />
          <span><span className="block text-xs font-semibold uppercase tracking-wide text-muted">Previous lesson · Stage {previous.stage}</span><span className="font-bold text-navy">{previous.title}</span></span>
        </Link>) : <span />}
      {next && (
        <Link href={lessonHref(next)} rel="next" className="sv-card sv-card-hover flex items-center justify-end gap-3 p-4 text-right">
          <span><span className="block text-xs font-semibold uppercase tracking-wide text-muted">Next lesson · Stage {next.stage}</span><span className="font-bold text-navy">{next.title}</span></span>
          <ArrowRight size={18} className="shrink-0 text-terracotta" />
        </Link>)}
    </nav>
  );
}
