import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, Clock } from "lucide-react";
import { formatTime, lessonHref, type LessonVideo } from "@/lib/lesson-videos";

/** Card for a PUBLISHED original lesson only (callers never pass drafts). */
export const originalHref = lessonHref;

export function OriginalLessonCard({ lesson }: { lesson: Pick<LessonVideo, "slug" | "replaces_lesson_slug" | "title" | "stage" | "duration_seconds"> & { thumbnailUrl: string } }) {
  return (
    <Link href={originalHref(lesson)} className="group sv-card sv-card-hover block overflow-hidden" data-testid="original-card">
      <div className="relative aspect-video bg-navy">
        <Image src={lesson.thumbnailUrl} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" unoptimized />
      </div>
      <div className="p-4">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-terracotta-dark"><BadgeCheck size={13} aria-hidden="true" />StackVeya Original · Stage {lesson.stage}</p>
        <p className="mt-1 font-bold text-navy group-hover:text-terracotta-dark">{lesson.title}</p>
        {lesson.duration_seconds ? <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted"><Clock size={12} />{formatTime(lesson.duration_seconds)}</p> : null}
      </div>
    </Link>
  );
}
