"use client";

import { motion } from "framer-motion";
import { ArrowRight, BookOpenCheck, Gauge, Lightbulb, Rocket } from "lucide-react";
import { useState } from "react";

import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
const EducationScene = dynamic(() => import("@/components/scene/education-scene").then((mod) => mod.EducationScene), { ssr: false });
import { InformationTabs } from "@/components/ui/info-tabs";
import { chapters } from "@/data/chapters";
import { useTheme } from "@/hooks/use-theme";
import { httpChapterTabs } from "@/app/http-chapter";

export default function HttpPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const [activeInfoTab, setActiveInfoTab] = useState<string | undefined>(undefined);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      <TopNav />

      <div className="mx-auto flex max-w-[1600px] flex-1 flex-col lg:flex-row">
        <Sidebar chapters={chapters} />

        <main className="flex-1 px-3 py-5 sm:px-5 lg:px-8 lg:py-6">
          <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">Networking · Chapter 01</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text)] md:text-5xl">
                HTTP + TCP
              </h1>
              <p className="mt-2 max-w-2xl text-base leading-6 text-[var(--text-soft)]">
                The Hypertext Transfer Protocol (HTTP) sets the rules for how a browser asks for a page and how a server replies. In this example, the Transmission Control Protocol (TCP) delivers the data in order and resends missing pieces.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm font-medium">
              <button onClick={() => router.push("/")} className="rounded-full border border-[var(--border)] px-3 py-2">← Introduction</button>
              <button
                onClick={() => router.push("/https")}
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]/45 hover:text-[var(--brand)]"
              >
                <ArrowRight className="h-4 w-4" />
                Next · HTTPS
              </button>
            </div>
          </div>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="rounded-3xl shadow-[0_25px_70px_rgba(15,23,42,0.12)]"
          >
            <EducationScene theme={theme} />
          </motion.section>

          <div className="mt-8">
            <InformationTabs tabs={httpChapterTabs} activeTabId={activeInfoTab} onChange={(id) => setActiveInfoTab(id)} />
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <BookOpenCheck className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Request</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">GET /</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">The browser asks for the home page.</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <Gauge className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Reliability</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">Ordered bytes</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">TCP puts the data in order and retries missing segments.</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <Rocket className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Response</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">200 OK</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">The server found the page and returned it successfully.</p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <Lightbulb className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--text-soft)]">Result</p>
              <p className="mt-3 text-lg font-semibold text-[var(--text)]">Rendered page</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">The browser turns the HTML into the page you see.</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
