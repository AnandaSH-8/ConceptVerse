"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, BookOpen, Database, ShieldCheck } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { introTitle } from "@/data/application-flow";
import { chapters, routeFor } from "@/data/chapters";
import { useTheme } from "@/hooks/use-theme";

const Walkthrough = dynamic(() => import("@/components/scene/introduction-scene"), {
  ssr: false,
  loading: () => <div className="grid min-h-96 place-items-center" role="status">Loading the 3D walkthrough…</div>,
});

const introChapters = chapters.map(chapter => ({ ...chapter, isActive: chapter.id === "intro" }));
const sections = Array.from(new Set(chapters.map(chapter => chapter.category)));
const related = [
  { id: "backend-authorization", icon: ShieldCheck, question: "Who can edit the note?", title: "Authorization" },
  { id: "db-transactions", icon: Database, question: "When is the edit permanent?", title: "Transactions & rollback" },
];

export default function Introduction() {
  const { theme } = useTheme();
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <TopNav />
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        <Sidebar chapters={introChapters} />
        <main className="flex-1 px-3 py-5 sm:px-5 lg:px-8 lg:py-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--brand)]">Introduction</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-5xl">{introTitle}</h1>
              <p className="mt-2 max-w-2xl text-base leading-6 text-[var(--text-soft)]">
                A web app is a program you use in a browser. When you save a note, the browser sends your edit to a server, which stores it in a database. Follow the edit in 3D from your screen to storage and back.
              </p>
            </div>
            <a href="#chapters" className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium hover:text-[var(--brand)]">
              Skip to chapters <ArrowRight size={16} />
            </a>
          </div>
          <Walkthrough theme={theme} />
          <section id="chapters" tabIndex={-1} className="mt-8 scroll-mt-4 rounded-3xl border border-[var(--border)] bg-[var(--panel)] p-5 sm:p-7">
            <h2 className="text-2xl font-semibold tracking-tight">Explore the chapters</h2>
            <p className="mt-2 leading-6 text-[var(--text-soft)]">Start with HTTP to see what the browser sends and how it reads the server’s reply.</p>
            <Link href={routeFor("http")} className="mt-4 inline-flex items-center gap-3 rounded-full bg-[var(--brand)] px-5 py-3 font-semibold text-[var(--button-text)]">
              Continue to HTTP <ArrowRight size={18} />
            </Link>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {related.map(({ id, title, question, icon: Icon }) => (
                <a key={id} href={routeFor(id)} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-4 hover:border-[var(--brand)]">
                  <Icon size={22} className="shrink-0 text-[var(--brand)]" />
                  <div>
                    <p className="text-sm text-[var(--text-soft)]">{question}</p>
                    <p className="mt-1 font-semibold">{title}</p>
                  </div>
                </a>
              ))}
            </div>
            <details className="mt-5">
              <summary className="cursor-pointer font-semibold"><BookOpen className="mx-2 inline text-[var(--brand)]" size={18} />Browse all chapters</summary>
              <div className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {sections.map(section => (
                  <div key={section}>
                    <h3 className="mb-2 font-semibold text-[var(--brand)]">{section}</h3>
                    {chapters.filter(item => item.category === section).map(item => (
                      <Link key={item.id} href={routeFor(item.id)} className="block py-1.5 text-[var(--text-soft)] hover:underline">{item.title}</Link>
                    ))}
                  </div>
                ))}
              </div>
            </details>
          </section>
        </main>
      </div>
    </div>
  );
}
