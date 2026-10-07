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
import type { NetworkingLesson } from "@/data/networking-lessons";
import { useTheme } from "@/hooks/use-theme";

const NetworkingScene = dynamic(
  () => import("@/components/scene/networking-scene").then((module) => module.NetworkingScene),
  { ssr: false },
);
const SceneControls = dynamic(
  () => import("@/components/scene/scene-controls").then((module) => module.SceneControls),
  { ssr: false },
);

export function NetworkingLessonPage({ lesson }: { lesson: NetworkingLesson }) {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);
  const [resetCameraKey, setResetCameraKey] = useState(0);
  const [activeInfoTab, setActiveInfoTab] = useState<string | undefined>(undefined);
  const lessonChapters = chapters.map((chapter) => ({ ...chapter, isActive: chapter.id === lesson.id }));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      <TopNav theme={theme} onToggleTheme={toggleTheme} />
      <div className="mx-auto flex max-w-[1600px] flex-1 flex-col lg:flex-row">
        <Sidebar chapters={lessonChapters} />
        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            {lesson.tags.map((tag) => <Chip key={tag}>{tag}</Chip>)}
          </div>

          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--brand)]">{lesson.chapter}</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)] md:text-5xl">{lesson.title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-soft)]">{lesson.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => router.push(lesson.previous.href)}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]"
              >
                <ArrowLeft className="h-4 w-4" />{lesson.previous.label}
              </button>
              {lesson.next && (
                <button
                  type="button"
                  onClick={() => router.push(lesson.next!.href)}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]"
                >
                  {lesson.next.label}<ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="rounded-[32px] border border-[var(--border)] bg-[var(--panel)] p-4 shadow-[0_25px_70px_rgba(15,23,42,0.12)]"
          >
            <NetworkingScene
              key={`${lesson.id}-${sceneKey}`}
              concept={lesson.id}
              isPlaying={isPlaying}
              autoRotate={autoRotate}
              resetSignal={resetCameraKey}
              theme={theme}
            />
            <div className="px-2 pb-2 pt-4">
              <SceneControls
                isPlaying={isPlaying}
                autoRotate={autoRotate}
                onTogglePlay={() => setIsPlaying((value) => !value)}
                onReplay={() => setSceneKey((value) => value + 1)}
                onResetCamera={() => setResetCameraKey((value) => value + 1)}
                onToggleAutoRotate={() => setAutoRotate((value) => !value)}
              />
            </div>
          </motion.section>

          <div className="mt-8">
            <InformationTabs tabs={lesson.tabs} activeTabId={activeInfoTab} onChange={setActiveInfoTab} />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {lesson.stats.map((stat, index) => (
              <article key={stat.label} className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
                <div className="mb-4 flex h-2 w-12 rounded-full bg-[var(--brand-soft)]">
                  <span className="h-full w-2/3 rounded-full bg-[var(--brand)]" style={{ opacity: 1 - index * 0.12 }} />
                </div>
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-soft)]">{stat.label}</p>
                <p className="mt-3 text-lg font-semibold text-[var(--text)]">{stat.value}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">{stat.detail}</p>
              </article>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
