"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";

import { exampleTab } from "@/components/ui/example";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { Chip } from "@/components/ui/chip";
import { InformationTabs } from "@/components/ui/info-tabs";
import { chapters, routeFor } from "@/data/chapters";
import type { LearningLesson } from "@/data/learning-lessons";
import { useTheme } from "@/hooks/use-theme";

const LabScene = dynamic(() => import("@/components/scene/kafka-scene"), {
  ssr: false,
  loading: () => <div className="grid min-h-96 place-items-center">Loading interactive scene…</div>,
});
const LearningScene = dynamic(
  () => import("@/components/scene/learning-scene").then((module) => module.LearningScene),
  { ssr: false },
);
const SceneControls = dynamic(
  () => import("@/components/scene/scene-controls").then((module) => module.SceneControls),
  { ssr: false },
);

export function LearningLessonPage({ lesson }: { lesson: LearningLesson }) {
  const { theme } = useTheme();
  const router = useRouter();
  const [playing, setPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [activeTab, setActiveTab] = useState<string | undefined>(undefined);
  const interactive = !!lesson.group || lesson.section === "Apache Kafka";
  const lessonIndex = chapters.findIndex(item => item.id === lesson.id);
  const previous = chapters[lessonIndex - 1];
  const next = chapters[lessonIndex + 1];
  const section = chapters.filter(item => item.category === lesson.section);
  const number = section.findIndex(item => item.id === lesson.id) + 1;
  const lessonChapters = chapters.map((chapter) => ({ ...chapter, isActive: chapter.id === lesson.id }));
  const tabs = [
    {
      id: "happening",
      label: "Explanation",
      content: (
        <ol className="space-y-4 text-[var(--text-soft)]">
          {lesson.steps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-sm font-bold text-[var(--brand)]">{index + 1}</span>
              <div><p className="font-semibold text-[var(--text)]">{step.title}</p><p className="mt-1 leading-7">{step.body}</p></div>
            </li>
          ))}
        </ol>
      ),
    },
    {
      id: "analogy",
      label: "Real-World Analogy",
      content: <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-5 text-base leading-8 text-[var(--text-soft)]"><p>{lesson.analogy}</p><p className="text-sm">The model highlights the order of events. Distances and timing are illustrative.</p></div>,
    },
    {
      id: "internals",
      label: "Internals",
      content: (
        <ul className="space-y-5 text-[var(--text-soft)]">
          {lesson.internals.map(([term, body]) => <li key={term}><p className="font-semibold text-[var(--text)]">{term}</p><p className="mt-1 leading-7">{body}</p></li>)}
        </ul>
      ),
    },
    exampleTab(lesson.example),
    {
      id: "summary",
      label: "Summary",
      content: (
        <ul className="grid gap-3 sm:grid-cols-2">
          {lesson.summary.map(([title, detail]) => <li key={title} className="rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-4"><p className="font-semibold text-[var(--text)]">{title}</p><p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">{detail}</p></li>)}
        </ul>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      <TopNav />
      <div className="mx-auto flex max-w-[1600px] flex-1 flex-col lg:flex-row">
        <Sidebar chapters={lessonChapters} />
        <main className="min-w-0 flex-1 px-3 py-6 sm:px-5 lg:px-8 lg:py-8">
          <div className="mb-5 flex flex-wrap items-center gap-3"><Chip>{lesson.section}</Chip>{lesson.group && <Chip>{lesson.group}</Chip>}{!interactive && <Chip>{lesson.visual} model</Chip>}<Chip>{number} of {section.length}</Chip></div>
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">{lesson.section} · Concept {String(number).padStart(2, "0")}</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)] md:text-5xl">{lesson.title}</h1>
              <p className="mt-2 max-w-2xl text-base leading-6 text-[var(--text-soft)]">{lesson.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {previous && <button type="button" onClick={() => router.push(routeFor(previous.id))} className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]">
                <ArrowLeft className="h-4 w-4" /><span className="max-w-48 truncate">Previous: {previous.title}</span>
              </button>}
              {next && <button type="button" onClick={() => router.push(routeFor(next.id))} className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]">
                <span className="max-w-44 truncate">Next: {next.title}</span><ArrowRight className="h-4 w-4 shrink-0" />
              </button>}
            </div>
          </div>
          <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className="rounded-[32px] border border-[var(--border)] bg-[var(--panel)] p-1 sm:p-4 shadow-[0_25px_70px_rgba(15,23,42,0.12)]">
            {interactive ? (
              <LabScene key={lesson.id} id={lesson.id} theme={theme} />
            ) : <>
            <LearningScene key={`${lesson.id}-${sceneKey}`} lesson={lesson} playing={playing} autoRotate={autoRotate} resetSignal={resetSignal} theme={theme} />
            <div className="pb-1 pt-2 sm:px-2 sm:pb-2 sm:pt-4">
              <SceneControls
                isPlaying={playing}
                autoRotate={autoRotate}
                onTogglePlay={() => setPlaying((value) => !value)}
                onReplay={() => { setPlaying(true); setSceneKey((value) => value + 1); }}
                onResetCamera={() => setResetSignal((value) => value + 1)}
                onToggleAutoRotate={() => setAutoRotate((value) => !value)}
              />
            </div>
            </>}
          </motion.section>
          <div className="mt-8"><InformationTabs tabs={tabs} activeTabId={activeTab} onChange={setActiveTab} /></div>
          {lesson.related && <div className="mt-6 flex flex-wrap items-center gap-3 text-sm"><strong>Related lessons</strong>{lesson.related.map(id => <a key={id} className="rounded-full border border-[var(--border)] px-3 py-2 hover:text-[var(--brand)]" href={routeFor(id)}>{chapters.find(c=>c.id===id)?.title}</a>)}</div>}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {!interactive && lesson.actors.map((actor, index) => (
              <article key={actor.label} className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
                <p className="text-xs uppercase tracking-[0.12em] text-[var(--brand)]">{String(index + 1).padStart(2, "0")} · {actor.role}</p>
                <p className="mt-3 text-lg font-semibold text-[var(--text)]">{actor.label}</p>
                <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">{actor.detail}</p>
              </article>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
