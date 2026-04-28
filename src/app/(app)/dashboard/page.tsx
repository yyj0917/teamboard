import { redirect } from "next/navigation";
import { ActivityFeed } from "@/components/features/activity/ActivityFeed";
import { MiniCalendar } from "@/components/features/calendar/MiniCalendar";
import { StatsGrid } from "@/components/features/dashboard/StatsGrid";
import { UpcomingEvents } from "@/components/features/dashboard/UpcomingEvents";
import { QuickLinkList } from "@/components/features/quick-links/QuickLinkList";
import { TodayTasks } from "@/components/features/tasks/TodayTasks";
import { auth } from "@/lib/auth";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { getActivityFeed } from "@/server/queries/activities";
import { getDashboardStats, getTodayTasks, getUpcomingEvents } from "@/server/queries/dashboard";
import { getMonthEvents } from "@/server/queries/events";
import { getQuickLinks } from "@/server/queries/quick-links";

export default async function DashboardPage(): Promise<React.ReactNode> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const active = await getActiveWorkspace(session.user.id);
  if (!active) {
    return (
      <section className="rounded-panel bg-bg-surface p-6">
        <h1 className="text-base font-semibold">워크스페이스가 필요합니다</h1>
        <p className="mt-2 text-sm text-text-secondary">
          개인 워크스페이스가 생성되면 대시보드를 사용할 수 있습니다.
        </p>
      </section>
    );
  }

  const now = new Date();
  const [stats, events, tasks, links, monthEvents, activities] = await Promise.all([
    getDashboardStats(active.workspace.id),
    getUpcomingEvents(active.workspace.id),
    getTodayTasks(active.workspace.id),
    getQuickLinks(active.workspace.id, session.user.id),
    getMonthEvents(active.workspace.id, now.getFullYear(), now.getMonth() + 1),
    getActivityFeed(active.workspace.id, { limit: 5 }),
  ]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <StatsGrid stats={stats} />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <UpcomingEvents events={events} />
          <TodayTasks tasks={tasks} />
        </div>
      </section>
      <aside className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        <MiniCalendar events={monthEvents} />
        <QuickLinkList links={links} showShareOption={!active.workspace.isPersonal} />
        {!active.workspace.isPersonal ? <ActivityFeed activities={activities} compact /> : null}
      </aside>
    </div>
  );
}
