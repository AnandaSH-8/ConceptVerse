"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { Chip } from "@/components/ui/chip";
import { InformationTabs } from "@/components/ui/info-tabs";
import { chapters } from "@/data/chapters";
import { learningLessons, type LearningLesson } from "@/data/learning-lessons";
import { useTheme } from "@/hooks/use-theme";

const LearningScene = dynamic(
  () => import("@/components/scene/learning-scene").then((module) => module.LearningScene),
  { ssr: false },
);
const SceneControls = dynamic(
  () => import("@/components/scene/scene-controls").then((module) => module.SceneControls),
  { ssr: false },
);

export function LearningLessonPage({ lesson }: { lesson: LearningLesson }) {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [playing, setPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [activeTab, setActiveTab] = useState<string | undefined>(undefined);
  const lessonIndex = learningLessons.findIndex((item) => item.id === lesson.id);
  const previous = learningLessons[lessonIndex - 1];
  const next = learningLessons[lessonIndex + 1];
  const sectionIndex = learningLessons.filter((item) => item.section === lesson.section).findIndex((item) => item.id === lesson.id);
  const sectionTotal = learningLessons.filter((item) => item.section === lesson.section).length;
  const lessonChapters = chapters.map((chapter) => ({ ...chapter, isActive: chapter.id === lesson.id }));
  const tabs = [
    {
      id: "happening",
      label: "What's Happening",
      content: (
        <ol className="space-y-4 text-[var(--text-soft)]">
          {lesson.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-bold text-[var(--brand)]">{index + 1}</span>
              <div><p className="font-semibold text-[var(--text)]">{step.title}</p><p className="mt-1 leading-7">{step.body}</p></div>
            </li>
          ))}
        </ol>
      ),
    },
    {
      id: "analogy",
      label: "Real-World Analogy",
      content: <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-5 text-base leading-8 text-[var(--text-soft)]">{lesson.analogy}</div>,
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
      <TopNav theme={theme} onToggleTheme={toggleTheme} />
      <div className="mx-auto flex max-w-[1600px] flex-1 flex-col lg:flex-row">
        <Sidebar chapters={lessonChapters} />
        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">
          <div className="mb-5 flex flex-wrap items-center gap-3"><Chip>{lesson.section}</Chip><Chip>{lesson.visual} model</Chip><Chip>{sectionIndex + 1} of {sectionTotal}</Chip></div>
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--brand)]">{lesson.section} · Concept {String(sectionIndex + 1).padStart(2, "0")}</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)] md:text-5xl">{lesson.title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-soft)]">{lesson.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => router.push(previous ? `/learn/${previous.id}` : "/websocket")} className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]">
                <ArrowLeft className="h-4 w-4" />{previous ? `Previous: ${previous.title}` : "Previous: WebSocket"}
              </button>
              {next && <button type="button" onClick={() => router.push(`/learn/${next.id}`)} className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]">
                <span className="max-w-44 truncate">Next: {next.title}</span><ArrowRight className="h-4 w-4 shrink-0" />
              </button>}
            </div>
          </div>
          <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className="rounded-[32px] border border-[var(--border)] bg-[var(--panel)] p-4 shadow-[0_25px_70px_rgba(15,23,42,0.12)]">
            <LearningScene key={`${lesson.id}-${sceneKey}`} lesson={lesson} playing={playing} autoRotate={autoRotate} resetSignal={resetSignal} theme={theme} />
            <div className="px-2 pb-2 pt-4">
              <SceneControls
                isPlaying={playing}
                autoRotate={autoRotate}
                onTogglePlay={() => setPlaying((value) => !value)}
                onReplay={() => setSceneKey((value) => value + 1)}
                onResetCamera={() => setResetSignal((value) => value + 1)}
                onToggleAutoRotate={() => setAutoRotate((value) => !value)}
              />
            </div>
          </motion.section>
          <div className="mt-8"><InformationTabs tabs={tabs} activeTabId={activeTab} onChange={setActiveTab} /></div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {lesson.actors.slice(0, 4).map((actor, index) => (
              <article key={actor.label} className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--brand)]">{String(index + 1).padStart(2, "0")} · {actor.role}</p>
                <p className="mt-3 text-lg font-semibold text-[var(--text)]">{actor.label}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">{actor.detail}</p>
              </article>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
