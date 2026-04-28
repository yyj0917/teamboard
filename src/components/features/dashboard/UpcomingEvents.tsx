import { format, formatDistanceToNowStrict } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { EventDialog } from "@/components/features/events/EventDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { TimePill } from "@/components/ui/TimePill";
import type { UpcomingEvent } from "@/server/queries/dashboard";

type UpcomingEventsProps = {
  events: UpcomingEvent[];
};

function formatDistance(date: Date): string {
  return `D-${formatDistanceToNowStrict(date, { locale: ko, addSuffix: false })}`;
}

export function UpcomingEvents({ events }: UpcomingEventsProps): React.ReactNode {
  return (
    <section className="rounded-panel border border-border-default bg-bg-surface p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-[10px] bg-sky-bg text-sky-accent">
            <CalendarDays className="size-[18px]" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold leading-6">다음 일정</h2>
        </div>
        <EventDialog
          trigger={
            <button
              className="text-xs font-medium text-text-tertiary transition-colors hover:text-sky-text"
              type="button"
            >
              + 일정 추가
            </button>
          }
        />
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-6" aria-hidden="true" />}
          title="오늘 일정이 비어있어요"
          description="다가오는 일정이 생기면 여기에 표시됩니다."
        />
      ) : (
        <div className="mt-4">
          {events.map((event) => (
            <EventDialog
              event={event}
              key={event.id}
              trigger={
                <button
                  className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-border-subtle py-3 text-left transition-colors hover:bg-bg-subtle last:border-b-0"
                  type="button"
                >
                  <TimePill time={format(event.startAt, "hh:mm a")} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold leading-5 text-text-primary">
                      {event.title}
                    </span>
                    <span className="block truncate text-[13px] leading-[18px] text-text-secondary">
                      {event.description ?? event.location ?? "상세 내용 없음"}
                    </span>
                  </span>
                  <span className="text-xs font-medium text-text-secondary">
                    {formatDistance(event.startAt)}
                  </span>
                </button>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
