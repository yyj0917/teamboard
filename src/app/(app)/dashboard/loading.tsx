import { Skeleton } from "@/components/ui/Skeleton";

const STAT_SKELETONS = ["today-events", "open-tasks", "urgent-tasks", "weekly-done"];
const PANELS = [
  { id: "events", rows: ["event-1", "event-2", "event-3"] },
  { id: "tasks", rows: ["task-1", "task-2", "task-3", "task-4", "task-5"] },
];

export default function DashboardLoading(): React.ReactNode {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {STAT_SKELETONS.map((id) => (
            <Skeleton className="h-[146px]" key={id} />
          ))}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {PANELS.map((panel) => (
            <div
              className="rounded-panel border border-border-default bg-bg-surface p-5"
              key={panel.id}
            >
              <Skeleton className="h-8 w-32" />
              <div className="mt-5 space-y-3">
                {panel.rows.map((id) => (
                  <Skeleton className="h-10" key={id} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <aside className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        <Skeleton className="h-[360px] rounded-panel" />
        <Skeleton className="h-[280px] rounded-panel" />
      </aside>
    </div>
  );
}
