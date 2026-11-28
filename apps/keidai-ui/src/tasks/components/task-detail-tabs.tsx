import { cn } from "@keidai/ui";

export type TaskDetailTab = "config" | "stats";

const TABS: ReadonlyArray<{ key: TaskDetailTab; label: string }> = [
  { key: "config", label: "Config" },
  { key: "stats", label: "Stats" },
];

export function TaskDetailTabs({
  value,
  onChange,
}: {
  value: TaskDetailTab;
  onChange: (tab: TaskDetailTab) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Task views"
      className="mb-5 flex gap-1 border-b border-border"
    >
      {TABS.map((tab) => {
        const isActive = value === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={cn(
              "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[13.5px]",
              isActive
                ? "border-foreground font-semibold text-foreground"
                : "border-transparent font-medium text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
