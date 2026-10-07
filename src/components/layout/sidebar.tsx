import { BookOpenText, Settings, Sparkles, ChevronRight, Globe, Server, Box, Cloud, Database, Cpu, Layers } from "lucide-react";
import { useEffect, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation"

import type { Chapter } from "@/types";

type SidebarProps = {
  chapters: Chapter[];
};

type Section = {
  id: string;
  label: string;
  icon: ComponentType<Record<string, unknown>>;
  children?: { id: string; title: string; icon?: ComponentType<Record<string, unknown>> }[];
};

const DEFAULT_SECTIONS: Section[] = [
  { id: "introduction", label: "Introduction", icon: BookOpenText },
  {
    id: "networking",
    label: "Networking",
    icon: Globe,
    children: [
      { id: "http", title: "HTTP" },
      { id: "https", title: "HTTPS" },
      { id: "tcp", title: "TCP" },
      { id: "udp", title: "UDP" },
      { id: "dns", title: "DNS" },
      { id: "websocket", title: "WebSocket" },
    ],
  },
  { id: "browser", label: "Browser", icon: Cpu, children: [
    { id: "browser-page-load", title: "How Browser Loads a Web Page" },
    { id: "browser-dom", title: "DOM" },
    { id: "browser-cssom", title: "CSSOM" },
    { id: "browser-render-tree", title: "Render Tree" },
    { id: "browser-layout-reflow", title: "Layout / Reflow" },
    { id: "browser-paint-compositing", title: "Paint & Compositing" },
    { id: "browser-js-engine", title: "JavaScript Engine / V8" },
    { id: "browser-event-loop", title: "Browser Event Loop" },
    { id: "browser-storage", title: "Browser Storage" },
    { id: "browser-web-workers", title: "Web Workers" },
    { id: "browser-cache", title: "Browser Cache" },
  ] },
  { id: "react", label: "React", icon: Layers, children: [
    { id: "react-components", title: "Components" },
    { id: "react-props-state", title: "Props & State" },
    { id: "react-virtual-dom", title: "Virtual DOM" },
    { id: "react-reconciliation", title: "Reconciliation" },
    { id: "react-rendering", title: "Rendering & Re-rendering" },
    { id: "react-fiber", title: "React Fiber" },
    { id: "react-hooks", title: "Hooks" },
    { id: "react-event-handling", title: "Event Handling" },
    { id: "react-context", title: "Context API" },
    { id: "react-redux", title: "Redux / Global State" },
    { id: "react-query", title: "React Query / Server State" },
    { id: "react-client-routing", title: "Client-side Routing" },
  ] },
  { id: "backend", label: "Backend", icon: Server, children: [
    { id: "backend-node-runtime", title: "Node.js Runtime" },
    { id: "backend-node-event-loop", title: "Node.js Event Loop" },
    { id: "backend-api-request", title: "API Request Flow" },
    { id: "backend-authentication", title: "Authentication" },
    { id: "backend-authorization", title: "Authorization" },
    { id: "backend-database-query", title: "Database Query Flow" },
    { id: "backend-connection-pool", title: "Connection Pool" },
    { id: "backend-redis-cache", title: "Redis / Caching" },
    { id: "backend-file-upload", title: "File Upload" },
    { id: "backend-background-jobs", title: "Background Jobs" },
    { id: "backend-message-queue", title: "Message Queue" },
    { id: "backend-microservices", title: "Microservices" },
    { id: "backend-websocket", title: "WebSocket Backend" },
    { id: "backend-rate-limiting", title: "Rate Limiting" },
  ] },
  { id: "databases", label: "Databases", icon: Database },
  { id: "aws", label: "AWS", icon: Cloud },
  { id: "docker", label: "Docker", icon: Box },
  { id: "kubernetes", label: "Kubernetes", icon: Layers },
  { id: "system-design", label: "System Design", icon: Cpu },
];

const ROUTES: Record<string, string> = {
  http: "/",
  https: "/https",
  tcp: "/tcp",
  udp: "/udp",
  dns: "/dns",
  websocket: "/websocket",
  "browser-page-load": "/learn/browser-page-load",
  "browser-dom": "/learn/browser-dom",
  "browser-cssom": "/learn/browser-cssom",
  "browser-render-tree": "/learn/browser-render-tree",
  "browser-layout-reflow": "/learn/browser-layout-reflow",
  "browser-paint-compositing": "/learn/browser-paint-compositing",
  "browser-js-engine": "/learn/browser-js-engine",
  "browser-event-loop": "/learn/browser-event-loop",
  "browser-storage": "/learn/browser-storage",
  "browser-web-workers": "/learn/browser-web-workers",
  "browser-cache": "/learn/browser-cache",
  "react-components": "/learn/react-components",
  "react-props-state": "/learn/react-props-state",
  "react-virtual-dom": "/learn/react-virtual-dom",
  "react-reconciliation": "/learn/react-reconciliation",
  "react-rendering": "/learn/react-rendering",
  "react-fiber": "/learn/react-fiber",
  "react-hooks": "/learn/react-hooks",
  "react-event-handling": "/learn/react-event-handling",
  "react-context": "/learn/react-context",
  "react-redux": "/learn/react-redux",
  "react-query": "/learn/react-query",
  "react-client-routing": "/learn/react-client-routing",
  "backend-node-runtime": "/learn/backend-node-runtime",
  "backend-node-event-loop": "/learn/backend-node-event-loop",
  "backend-api-request": "/learn/backend-api-request",
  "backend-authentication": "/learn/backend-authentication",
  "backend-authorization": "/learn/backend-authorization",
  "backend-database-query": "/learn/backend-database-query",
  "backend-connection-pool": "/learn/backend-connection-pool",
  "backend-redis-cache": "/learn/backend-redis-cache",
  "backend-file-upload": "/learn/backend-file-upload",
  "backend-background-jobs": "/learn/backend-background-jobs",
  "backend-message-queue": "/learn/backend-message-queue",
  "backend-microservices": "/learn/backend-microservices",
  "backend-websocket": "/learn/backend-websocket",
  "backend-rate-limiting": "/learn/backend-rate-limiting",
};

export function Sidebar({ chapters }: SidebarProps) {
  const router = useRouter();
  // derive initial from localStorage or active chapter
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const active = chapters.find((chapter) => chapter.isActive);
    const activeParent = active && DEFAULT_SECTIONS.find((section) => section.children?.some((child) => child.id === active.id));
    let nextExpanded: string | null = activeParent?.id ?? null;
    try {
      const raw = window.localStorage.getItem("conceptverse-sidebar-expanded");
      if (!nextExpanded && raw) nextExpanded = raw;
    } catch {
      /* ignore */
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setExpanded(nextExpanded);
  }, [chapters]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      if (expanded) window.localStorage.setItem("conceptverse-sidebar-expanded", expanded);
      else window.localStorage.removeItem("conceptverse-sidebar-expanded");
    } catch {
      /* ignore */
    }
  }, [expanded]);

  function toggleSection(id: string) {
    setExpanded((prev) => (prev === id ? null : id));
  }

  return (
    <aside className="flex w-full max-w-[340px] flex-col border-r border-[var(--border)] bg-[var(--panel-soft)] px-4 py-6 backdrop-blur-xl overflow-y-auto">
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
                    <p className="text-sm font-medium text-[var(--text)]">{section.label}</p>
                  </div>
                </div>

                <ChevronRight className={`h-4 w-4 transition-transform ${isOpen ? "rotate-90 text-[var(--brand)]" : "text-[var(--text-soft)]"}`} />
              </button>

              {/* children */}
              <div
                className="overflow-hidden transition-all duration-300"
                style={{ maxHeight: isOpen ? `${(section.children?.length ?? 0) * 48 + 8}px` : "0px", opacity: isOpen ? 1 : 0 }}
              >
                <div className="mt-2 space-y-1 pl-12 pr-3">
                  {section.children?.map((child) => {
                    const isActive = chapters.some((c) => c.id === child.id && c.isActive);
                    return (
                      <button
                        key={child.id}
                        onClick={() => ROUTES[child.id] && router.push(ROUTES[child.id])}
                        className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition-all duration-200 ${
                          isActive
                            ? "bg-[var(--brand-soft)] text-[var(--brand)] border-l-2 border-[var(--brand)]/80 pl-3"
                            : "text-[var(--text-soft)] hover:bg-[var(--panel-elevated)]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-[13px]">•</span>
                          <span className="text-sm">{child.title}</span>
                        </div>
                        {/* small placeholder for future icons */}
                        <span className="text-xs text-[var(--text-soft)]"> </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="mt-auto px-1 pt-6 pb-3">
        <button className="flex w-full items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-3 py-3 text-left text-[var(--text)] transition hover:border-[var(--brand)]/25 hover:bg-[var(--panel-elevated)]">
          <span className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[var(--text-soft)]" />
            Settings
          </span>
          <span className="text-xs text-[var(--text-soft)]">Soon</span>
        </button>
      </div>
    </aside>
  );
}
