"use client";

import { motion } from "framer-motion";
import { ArrowLeft, KeyRound, Lightbulb, ShieldCheck, Fingerprint } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import dynamic from "next/dynamic";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
const HttpsScene = dynamic(
  () => import("@/components/scene/https-scene").then((mod) => mod.HttpsScene),
  { ssr: false }
);
const SceneControls = dynamic(
  () => import("@/components/scene/scene-controls").then((mod) => mod.SceneControls),
  { ssr: false }
);
import { Chip } from "@/components/ui/chip";
import { InformationTabs } from "@/components/ui/info-tabs";
import { chapters } from "@/data/chapters";
import { useTheme } from "@/hooks/use-theme";
import { httpsChapterTabs } from "@/app/https-chapter";

export default function HttpsPage() {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);
  const [resetCameraKey, setResetCameraKey] = useState(0);
  const [activeInfoTab, setActiveInfoTab] = useState<string | undefined>(undefined);

  const httpsChapters = chapters.map((c) => ({ ...c, isActive: c.id === "https" }));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      <TopNav theme={theme} onToggleTheme={toggleTheme} />

      <div className="mx-auto flex max-w-[1600px] flex-1 flex-col lg:flex-row">
        <Sidebar chapters={httpsChapters} />

        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">
          {/* Breadcrumb chips */}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Chip>Networking</Chip>
            <Chip>Security</Chip>
            <Chip>HTTPS + TLS</Chip>
          </div>

          {/* Chapter header */}
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--brand)]">Chapter 02</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)] md:text-5xl">
                HTTPS + TLS
              </h1>
              <p className="mt-2 text-sm text-[var(--text-soft)] max-w-lg">
                How secure communication happens between Client and Server
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => router.push("/")}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous concept
              </button>
            </div>
          </div>

          {/* 3D Scene */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="rounded-[32px] border border-[var(--border)] bg-[var(--panel)] p-4 shadow-[0_25px_70px_rgba(15,23,42,0.12)]"
          >
            <HttpsScene
              key={sceneKey}
              isPlaying={isPlaying}
              autoRotate={autoRotate}
              resetSignal={resetCameraKey}
              theme={theme}
            />
            <div className="px-2 pb-2 pt-4">
              <SceneControls
                isPlaying={isPlaying}
                autoRotate={autoRotate}
                onTogglePlay={() => setIsPlaying((v) => !v)}
                onReplay={() => setSceneKey((v) => v + 1)}
                onResetCamera={() => setResetCameraKey((v) => v + 1)}
                onToggleAutoRotate={() => setAutoRotate((v) => !v)}
              />
            </div>
          </motion.section>

          {/* Information tabs */}
          <div className="mt-8">
            <InformationTabs
              tabs={httpsChapterTabs}
              activeTabId={activeInfoTab}
              onChange={(id) => setActiveInfoTab(id)}
            />
          </div>

          {/* Stat cards */}
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(59,130,246,0.12)] text-[#60a5fa]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-soft)]">Security</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">TLS encryption</p>
              <p className="mt-1 text-xs text-[var(--text-soft)]">Encrypts all data in transit</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(245,158,11,0.12)] text-[#f59e0b]">
                <Fingerprint className="h-5 w-5" />
              </div>
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-soft)]">Identity</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">Certificate auth</p>
              <p className="mt-1 text-xs text-[var(--text-soft)]">Proves the server is genuine</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(52,211,153,0.12)] text-[#34d399]">
                <KeyRound className="h-5 w-5" />
              </div>
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-soft)]">Key Exchange</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">Session key speed</p>
              <p className="mt-1 text-xs text-[var(--text-soft)]">Symmetric AES after handshake</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <Lightbulb className="h-5 w-5" />
              </div>
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-soft)]">Insight</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">HTTP over TLS</p>
              <p className="mt-1 text-xs text-[var(--text-soft)]">Same HTTP, secured by TLS layer</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
