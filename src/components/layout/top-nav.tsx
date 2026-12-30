import { MoonStar, PanelLeftClose, PanelLeftOpen, Sun, Search, Sparkles } from "lucide-react";
import { useSidebarVisibility } from "./sidebar-visibility";

import { useTheme } from "@/hooks/use-theme";
import { useRouter } from "next/navigation";
import { chapters, routeFor } from "@/data/chapters";

export function TopNav() {
  const { open, toggle: toggleSidebar } = useSidebarVisibility();
  const SidebarIcon = open ? PanelLeftClose : PanelLeftOpen;
  const sidebarLabel = open ? "Hide sidebar" : "Show sidebar";
  const { theme, toggle } = useTheme();
  const router = useRouter();
  return (
    <header className="border-b border-[var(--border)] bg-[var(--panel-strong)]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-4 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-controls="chapter-sidebar"
            aria-expanded={open}
            aria-label={sidebarLabel}
            title={sidebarLabel}
            onClick={toggleSidebar}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] text-[var(--text-soft)] transition-colors hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
          >
            <SidebarIcon size={20} aria-hidden="true" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand)] via-[var(--brand-strong)] to-[var(--secondary)] shadow-[0_12px_30px_rgba(255,122,0,0.34)]">
            <Sparkles className="h-4 w-4 text-[var(--button-text)]" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight text-[var(--text)]">ConceptVerse</p>
          </div>
        </div>

        <div className="hidden w-full max-w-md items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-2.5 text-sm text-[var(--text-soft)] shadow-inner shadow-[var(--shadow-soft)] md:flex">
          <Search className="h-4 w-4 text-[var(--text-soft)]" />
          <input
            aria-label="Search concept chapters"
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-soft)]/70 focus:outline-none"
            placeholder="Search concepts"
            list="lessons"
            onChange={(event) => {
              const match = chapters.find(c => c.title === event.target.value);
              if (match) router.push(routeFor(match.id));
            }}
          />
        </div>

        <datalist id="lessons">{chapters.map(c => <option key={c.id} value={c.title}>{c.category}</option>)}</datalist>
        <button onClick={toggle} className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 py-2 shrink-0 text-sm font-medium text-[var(--text-soft)]" aria-label="Toggle theme">
          {theme === "dark" ? <MoonStar className="h-4 w-4 text-[var(--brand)]" /> : <Sun size={16} />}
          <span className="max-[420px]:hidden">{theme === "dark" ? "Dark" : "Light"} mode</span>
        </button>
      </div>
    </header>
  );
}
