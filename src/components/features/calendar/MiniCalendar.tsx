"use client";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { EventDialog } from "@/components/features/events/EventDialog";
import { Button } from "@/components/ui/Button";
import type { CalendarEvent } from "@/server/queries/events";

type MiniCalendarProps = {
  events: CalendarEvent[];
  large?: boolean;
};

type MonthEventsResponse = {
  data?: CalendarEvent[];
};

function dateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function reviveEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.map((event) => ({
    ...event,
    startAt: new Date(event.startAt),
    endAt: new Date(event.endAt),
  }));
}

export function MiniCalendar({ events, large = false }: MiniCalendarProps): React.ReactNode {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [monthEvents, setMonthEvents] = useState<CalendarEvent[]>(events);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isPending, startTransition] = useTransition();

  const days = useMemo(() => {
    return eachDayOfInterval({
      start: startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 0 }),
      end: endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 0 }),
    });
  }, [currentMonth]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of monthEvents) {
      const key = dateKey(event.startAt);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return map;
  }, [monthEvents]);

  function moveMonth(offset: number): void {
    const nextMonth = addMonths(currentMonth, offset);
    setCurrentMonth(nextMonth);
    setSelectedDate(null);
    startTransition(async () => {
      const response = await fetch(
        `/api/events/month?year=${nextMonth.getFullYear()}&month=${nextMonth.getMonth() + 1}`,
      );
      const body = (await response.json()) as MonthEventsResponse;
      setMonthEvents(reviveEvents(body.data ?? []));
    });
  }

  const selectedEvents = selectedDate ? (eventsByDay.get(dateKey(selectedDate)) ?? []) : [];

  return (
    <section className="rounded-panel bg-bg-surface p-5 md:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-[10px] bg-coral-bg text-coral-accent">
            <CalendarDays className="size-[18px]" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold leading-6">
            {format(currentMonth, "yyyy년 M월", { locale: ko })}
          </h2>
          <span className="ml-1 flex gap-1" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-sky-accent" />
            <span className="size-1.5 rounded-full bg-coral-accent" />
            <span className="size-1.5 rounded-full bg-mint-accent" />
          </span>
        </div>
        <div className="flex gap-1">
          <button
            className="grid size-8 place-items-center rounded-[8px] bg-bg-subtle text-text-secondary disabled:opacity-50"
            disabled={isPending}
            onClick={() => moveMonth(-1)}
            type="button"
          >
            ‹
          </button>
          <button
            className="grid size-8 place-items-center rounded-[8px] bg-bg-subtle text-text-secondary disabled:opacity-50"
            disabled={isPending}
            onClick={() => moveMonth(1)}
            type="button"
          >
            ›
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center text-xs font-medium text-text-tertiary">
        {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
          <div className="py-2" key={day}>
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-sm font-medium">
        {days.map((day) => {
          const key = dateKey(day);
          const dayEvents = eventsByDay.get(key) ?? [];
          const today = isSameDay(day, new Date());
          const activeMonth = isSameMonth(day, currentMonth);
          return (
            <button
              className="relative grid aspect-square place-items-center rounded-[10px] transition-colors hover:bg-bg-subtle"
              key={key}
              onClick={() => setSelectedDate(day)}
              type="button"
            >
              <span
                className={
                  today
                    ? "grid size-10 place-items-center rounded-[10px] bg-pill-blue text-white"
                    : activeMonth
                      ? "grid size-10 place-items-center text-text-primary"
                      : "grid size-10 place-items-center text-text-tertiary/55"
                }
              >
                {format(day, "d")}
              </span>
              {dayEvents.length > 0 ? (
                <span className="absolute bottom-1 size-1 rounded-full bg-sky-accent" />
              ) : null}
              {large && dayEvents[0] ? (
                <span className="absolute bottom-2 left-2 right-2 hidden truncate rounded-[6px] bg-sky-bg px-1 py-0.5 text-[10px] font-medium text-sky-text md:block">
                  {dayEvents[0].title}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {selectedDate ? (
        <div className="mt-4 rounded-[12px] bg-bg-subtle p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {format(selectedDate, "M월 d일 EEEE", { locale: ko })}
            </p>
            <EventDialog
              defaultStartAt={selectedDate}
              trigger={
                <button className="text-xs font-medium text-sky-text" type="button">
                  + 일정 추가
                </button>
              }
            />
          </div>
          <div className="mt-2 space-y-1">
            {selectedEvents.length === 0 ? (
              <p className="py-2 text-xs text-text-secondary">일정 없음</p>
            ) : (
              selectedEvents.map((event) => (
                <EventDialog
                  event={event}
                  key={event.id}
                  trigger={
                    <button
                      className="grid w-full grid-cols-[48px_1fr] gap-2 rounded-[8px] px-2 py-2 text-left text-xs hover:bg-bg-surface"
                      type="button"
                    >
                      <time className="font-medium text-text-secondary">
                        {event.allDay ? "종일" : format(event.startAt, "HH:mm")}
                      </time>
                      <span className="truncate font-medium text-text-primary">{event.title}</span>
                    </button>
                  }
                />
              ))
            )}
          </div>
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="ghost" onClick={() => setSelectedDate(null)}>
              닫기
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
