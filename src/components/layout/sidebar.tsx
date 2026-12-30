import { kafkaLevels } from "@/data/kafka-lessons";
import { useSidebarVisibility } from "./sidebar-visibility";
import { Network, Workflow, BookOpenText, Sparkles, ChevronRight, Globe, Server, Box, Cloud, Database, Cpu, Layers } from "lucide-react";
import { Fragment, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation"

import { chapters as catalog, routeFor } from "@/data/chapters";
import type { Chapter } from "@/types";

type SidebarProps = {
  chapters: Chapter[];
};

type Section = {
  id: string;
  label: string;
  description: string;
  icon: ComponentType<Record<string, unknown>>;
  children?: { group?: string; id: string; title: string; icon?: ComponentType<Record<string, unknown>> }[];
};

const DEFAULT_SECTIONS: Section[] = [
  {
    id: "introduction",
    label: "Introduction",
    description: "ConceptVerse uses interactive 3D lessons to show how the parts of a web app work together.",
    icon: BookOpenText,
  },
  {
    id: "networking",
    label: "Networking",
    description: "Networking lets devices exchange data using shared rules called protocols.",
    icon: Globe,
  },
  {
    id: "browser",
    label: "Browser",
    description: "A browser is the app that turns website files into pages you can read and interact with.",
    icon: Cpu,
  },
  {
    id: "react",
    label: "React",
    description: "React is a JavaScript library for building screens from reusable pieces called components.",
    icon: Layers,
  },
  {
    id: "backend",
    label: "Backend",
    description: "The backend runs on servers and handles tasks like checking passwords and saving orders.",
    icon: Server,
  },
  {
    id: "kafka",
    label: "Apache Kafka",
    description: "Apache Kafka stores events, such as new orders, so different apps can read them at their own pace.",
    icon: Workflow,
  },
  {
    id: "databases",
    label: "Databases",
    description: "A database organizes information so apps can save, find and update it later.",
    icon: Database,
  },
  {
    id: "aws",
    label: "AWS",
    description: "Amazon Web Services (AWS) lets you rent computing power, storage and other tools over the internet.",
    icon: Cloud,
  },
  {
    id: "docker",
    label: "Docker",
    description: "Docker packages an app with the files it needs so it can run consistently on different computers.",
    icon: Box,
  },
  {
    id: "kubernetes",
    label: "Kubernetes",
    description: "Kubernetes manages apps packaged in containers and keeps them running across machines.",
    icon: Layers,
  },
  {
    id: "system-design",
    label: "System Design",
    description: "System design is the process of choosing how the parts of an app work together as traffic grows or failures occur.",
    icon: Cpu,
  },
  {
    id: "real-world",
    label: "Real-World Systems",
    description: "Follow one action through a complete app. Change its traffic or break a service to see how it recovers.",
    icon: Network,
  },
];

for (const section of DEFAULT_SECTIONS) {
  section.children = catalog.filter(chapter => chapter.category === section.label);
}

export function Sidebar({ chapters }: SidebarProps) {
  const { open } = useSidebarVisibility();
  const router = useRouter();
  const active = chapters.find(c => c.isActive);
  const parent = DEFAULT_SECTIONS.find(s => s.children?.some(l => l.id === active?.id));
  const [expanded, setExpanded] = useState<string | null>(parent?.id ?? null);

  function toggleSection(id: string) {
    setExpanded((prev) => (prev === id ? null : id));
  }

  return (
    <aside id="chapter-sidebar" hidden={!open} className="flex w-full lg:max-w-[290px] lg:sticky lg:top-0 lg:h-screen flex-col border-r border-[var(--border)] bg-[var(--panel-soft)] px-4 py-6 backdrop-blur-xl overflow-y-auto">
      <div className="mb-6 flex items-center justify-between px-1">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-[var(--text-soft)]">Library</p>
          <h2 className="mt-2 text-lg font-semibold text-[var(--text)]">Docs</h2>
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand)]">
          <Sparkles className="h-4 w-4" />
        </div>
      </div>

      <nav className="px-1">
        {DEFAULT_SECTIONS.map((section) => {
          const Icon = section.icon;
          const isOpen = expanded === section.id;

          return (
            <div key={section.id} className="mb-1">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSection(section.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-all duration-200 hover:bg-[var(--panel-elevated)] ${
                  isOpen ? "bg-[var(--panel-elevated)]" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${isOpen ? "bg-[var(--brand-soft)] text-[var(--brand)]" : "bg-[var(--panel-strong)] text-[var(--text-soft)]"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[15px] font-medium text-[var(--text)]">{section.label}</p>
                  </div>
                </div>

                <ChevronRight className={`h-4 w-4 transition-transform ${isOpen ? "rotate-90 text-[var(--brand)]" : "text-[var(--text-soft)]"}`} />
              </button>

              {/* children */}
              <div
                className="overflow-hidden transition-all duration-300"
                hidden={!isOpen}
              >
                <p data-category-intro={section.id} className="mt-2 px-3 text-sm leading-5 text-[var(--text-soft)]">
                  {section.description}
                </p>
                <div className={`mt-2 space-y-1 pl-12 pr-3 ${section.children && section.children.length >= 12 ? "max-h-72 overflow-y-auto lg:max-h-none" : ""}`}>
                  {section.children?.map((child, index) => {
                    const heading = section.id === "kafka"
                      ? (index % 4 === 0 ? kafkaLevels[index / 4] : undefined)
                      : child.group !== section.children?.[index - 1]?.group ? child.group : undefined;
                    const isActive = chapters.some((c) => c.id === child.id && c.isActive);
                    return (
                      <Fragment key={child.id}>
                      {heading && (
                        <p className="px-2 pt-3 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">{heading}</p>
                      )}
                      <button
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => router.push(routeFor(child.id))}
                        className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition-all duration-200 ${
                          isActive
                            ? "bg-[var(--brand-soft)] text-[var(--brand)] border-l-2 border-[var(--brand)]/80 pl-3"
                            : "text-[var(--text-soft)] hover:bg-[var(--panel-elevated)]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-[13px]">•</span>
                          <span className="text-[15px]">{child.title}</span>
                        </div>
                      </button>
                      </Fragment>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

    </aside>
  );
}
