import type { Metadata } from "next";
import { PageIntro, SiteShell } from "@/components/site/site-shell";
import { VideoBrowser, type VideoCard } from "@/components/video/video-browser";
import { videos } from "@/content/videos";
import { getExternalVideo, lessonCandidates, lessonVideoState } from "@/content/video-resources";
import { stages } from "@/content/stages";
import { allLessons } from "@/lib/lesson-catalogue";
import { OriginalLessonCard } from "@/components/video/original-lesson-card";

export const revalidate = 300;

export const metadata: Metadata = { title: "Video Lessons", description: "Written lessons with curated, verified third-party YouTube videos for each development stage." };

export default async function VideosPage() {
  const originals = await allLessons();
  const byReplaces = new Map(originals.filter(o => o.replaces_lesson_slug).map(o => [o.replaces_lesson_slug!, o]));
  const stageLessons = originals.filter(o => o.kind === "stage");
  const withVideo = videos.filter(v => lessonVideoState(v.videoIds) === "video").length;
  const items: VideoCard[] = [...videos].sort((a, b) => a.stage - b.stage).map(v => {
    const st = stages.find(s => s.number === v.stage)!;
    const candidates = lessonCandidates(v.videoIds);
    return { slug: v.slug, title: v.title, description: v.description, stage: v.stage, stageTitle: st.shortTitle, creators: [...new Set(candidates.map(c => c.creator))],
      state: lessonVideoState(v.videoIds), alternates: candidates.length > 1, extended: v.videoIds.some(id => getExternalVideo(id)?.format === "extended"),
      original: byReplaces.has(v.slug) ? { thumbnail: byReplaces.get(v.slug)!.thumbnailUrl, duration: byReplaces.get(v.slug)!.duration_seconds ?? 0, narrated: byReplaces.get(v.slug)!.narration !== "none" } : null };
  });
  return (
    <SiteShell>
      <PageIntro eyebrow="Video lessons" title="Watch, then build."
        intro={originals.length
          ? <>{originals.length} StackVeya Original lessons, one for each of the ten stages plus {byReplaces.size} topic lessons, each with captions, a transcript and real code. Earlier verified videos from other creators stay available as optional extras.</>
          : <>{withVideo} of {videos.length} lessons include a verified video from its creator, plus written steps and official resources. Videos load privately only when you press play.</>}
        crumbs={[{ label: "Resources", href: "/resources" }, { label: "Video Lessons" }]} />
      {stageLessons.length > 0 && (
        <section className="pt-12" aria-labelledby="originals-heading"><div className="sv-container">
          <p className="sv-eyebrow">StackVeya Originals</p>
          <h2 id="originals-heading" className="mt-2 text-2xl font-bold">One lesson for every stage</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Original lessons with English captions, transcripts, chapters and code that was executed while the lesson was produced. Scripts, visuals and voice are AI-assisted and were checked before release. The topic lessons for each stage are listed below.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{stageLessons.map(o => <OriginalLessonCard key={o.id} lesson={o} />)}</div>
        </div></section>)}
      <section className="py-12"><div className="sv-container"><VideoBrowser items={items} stages={stages.map(s => ({ number: s.number, title: s.title }))} /></div></section>
    </SiteShell>
  );
}
