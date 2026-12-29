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
import { InformationTabs } from "@/components/ui/info-tabs";
import { chapters } from "@/data/chapters";
import { useTheme } from "@/hooks/use-theme";
import { httpsChapterTabs } from "@/app/https-chapter";

export default function HttpsPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [activeInfoTab, setActiveInfoTab] = useState<string | undefined>(undefined);

  const httpsChapters = chapters.map((c) => ({ ...c, isActive: c.id === "https" }));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      <TopNav />

      <div className="mx-auto flex max-w-[1600px] flex-1 flex-col lg:flex-row">
        <Sidebar chapters={httpsChapters} />

        <main className="flex-1 px-3 py-5 sm:px-5 lg:px-8 lg:py-6">
          <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">Networking · Chapter 02</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text)] md:text-5xl">
                HTTPS + TLS
              </h1>
              <p className="mt-2 max-w-2xl text-base leading-6 text-[var(--text-soft)]">
                Hypertext Transfer Protocol Secure (HTTPS) protects data exchanged between your browser and a website. It uses Transport Layer Security (TLS) to verify the site’s identity and encrypt information such as your password.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm font-medium">
              <button
                type="button"
                onClick={() => router.push("/http")}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous · HTTP
              </button>
              <button className="rounded-full border border-[var(--border)] px-3 py-2" onClick={() => router.push("/tcp")}>Next · TCP →</button>
            </div>
          </div>

          {/* 3D Scene */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="rounded-3xl shadow-[0_25px_70px_rgba(15,23,42,0.12)]"
          >
            <HttpsScene theme={theme} />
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
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Security</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">TLS encryption</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">Protects HTTP content in transit</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(245,158,11,0.12)] text-[#f59e0b]">
                <Fingerprint className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Identity</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">Certificate check</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">Checks the identity of the requested host</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(52,211,153,0.12)] text-[#34d399]">
                <KeyRound className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Key Exchange</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">Traffic keys</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">Separate send and receive keys</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <Lightbulb className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Result</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">HTTP over TLS</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">HTTP messages travel inside TLS records</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
