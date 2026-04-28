import { format } from "date-fns";
import { redirect } from "next/navigation";
import { MiniCalendar } from "@/components/features/calendar/MiniCalendar";
import { EventDialog } from "@/components/features/events/EventDialog";
import { auth } from "@/lib/auth";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { getMonthEvents, getUpcomingEventsForDays } from "@/server/queries/events";

export default async function CalendarPage(): Promise<React.ReactNode> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const active = await getActiveWorkspace(session.user.id);
  if (!active) {
    return <div className="rounded-panel bg-bg-surface p-6">워크스페이스가 필요합니다.</div>;
  }

  const now = new Date();
  const [monthEvents, upcomingEvents] = await Promise.all([
    getMonthEvents(active.workspace.id, now.getFullYear(), now.getMonth() + 1),
    getUpcomingEventsForDays(active.workspace.id, 7),
  ]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <MiniCalendar events={monthEvents} large />
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-base font-semibold">다가오는 일정</h1>
          <EventDialog
            trigger={
              <button className="text-xs font-medium text-sky-text" type="button">
                + 일정 추가
              </button>
            }
          />
        </div>
        <div className="mt-4 divide-y divide-border-subtle">
          {upcomingEvents.length === 0 ? (
            <p className="py-12 text-center text-sm text-text-secondary">
              7일 안에 예정된 일정이 없어요.
            </p>
          ) : (
            upcomingEvents.map((event) => (
              <EventDialog
                event={event}
                key={event.id}
                trigger={
                  <button
                    className="grid w-full grid-cols-[64px_1fr] gap-3 py-3 text-left"
                    type="button"
                  >
                    <time className="text-xs font-medium text-text-secondary">
                      {event.allDay ? "종일" : format(event.startAt, "HH:mm")}
                    </time>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-text-primary">
                        {event.title}
                      </span>
                      <span className="block truncate text-xs text-text-secondary">
                        {event.location ?? event.description ?? "상세 내용 없음"}
                      </span>
                    </span>
                  </button>
                }
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
