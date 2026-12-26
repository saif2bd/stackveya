import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { OriginalLesson } from "@/components/video/original-lesson";
import { LessonPager } from "@/components/video/lesson-pager";
import { findLesson, lessonCues } from "@/lib/lesson-catalogue";
import { stages } from "@/content/stages";
import { workspaces } from "@/content/workspaces";

export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const found = await findLesson({ slug: (await params).slug });
  return found ? { title: found.lesson.title, description: found.lesson.description } : { title: "Lesson not found" };
}

export default async function OriginalLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(slug)) notFound();
  const found = await findLesson({ slug });
  if (!found) notFound(); // unpublished, unverified or missing media: no empty player
  const { lesson, previous, next } = found;
  if (lesson.replaces_lesson_slug) notFound(); // replacement lessons live on /videos/<lesson>
  const stage = stages.find(s => s.number === lesson.stage)!;
  const studio = workspaces.find(w => lesson.studio_href?.split("?")[0] === w.href)?.title ?? null;
  return (
    <SiteShell>
      <div className="sv-container py-10">
        <div><Link href="/videos" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy"><ArrowLeft size={15} />All video lessons</Link></div>
        <p className="sv-eyebrow mt-6 block">Stage {stage.number} · {stage.shortTitle}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{lesson.title}</h1>
        <p className="mt-3 max-w-3xl text-lg leading-8 text-muted">{lesson.description}</p>
        <div className="mt-8 max-w-5xl">
          <OriginalLesson lesson={lesson} cues={await lessonCues(lesson)} stageHref={`/learning-path/${stage.slug}#activities`} studioLabel={studio} />
          <LessonPager previous={previous} next={next} />
        </div>
      </div>
    </SiteShell>
  );
}
