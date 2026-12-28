import type { InfoTab } from "@/types";

export type Example = [scenario: string, code: string, result: string];

export function exampleTab([scenario, code, result]: Example): InfoTab {
  return {
    id: "example",
    label: "Practical Example",
    content: (
      <div className="space-y-4 leading-7">
        <p>{scenario}</p>
        <pre className="overflow-auto rounded-xl border border-[var(--border)] bg-[var(--panel-strong)] p-4 text-sm"><code>{code}</code></pre>
        <p className="text-[var(--text-soft)]">{result}</p>
      </div>
    ),
  };
}
