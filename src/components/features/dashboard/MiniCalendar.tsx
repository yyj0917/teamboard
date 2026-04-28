import { CalendarDays } from "lucide-react";

const weeks = [
  ["29", "30", "31", "1", "2", "3", "4"],
  ["5", "6", "7", "8", "9", "10", "11"],
  ["12", "13", "14", "15", "16", "17", "18"],
  ["19", "20", "21", "22", "23", "24", "25"],
  ["26", "27", "28", "29", "30", "1", "2"],
];

const cells = weeks.flat().map((day, index) => ({
  day,
  id: `calendar-cell-${index}-${day}`,
  inactive: index < 3 || index > 32,
  today: day === "28" && index === 30,
}));

const dotDays = new Set(["3", "9", "14", "22", "29"]);

export function MiniCalendar(): React.ReactNode {
  return (
    <section className="rounded-panel bg-bg-surface p-5 md:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-[10px] bg-coral-bg text-coral-accent">
            <CalendarDays className="size-[18px]" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold leading-6">2026년 4월</h2>
          <span className="ml-1 flex gap-1" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-sky-accent" />
            <span className="size-1.5 rounded-full bg-coral-accent" />
            <span className="size-1.5 rounded-full bg-mint-accent" />
          </span>
        </div>
        <div className="flex gap-1">
          <button
            className="grid size-8 place-items-center rounded-[8px] bg-bg-subtle text-text-secondary"
            type="button"
          >
            ‹
          </button>
          <button
            className="grid size-8 place-items-center rounded-[8px] bg-bg-subtle text-text-secondary"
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
      <div className="grid grid-cols-7 gap-y-2 text-center text-sm font-medium">
        {cells.map((cell) => {
          return (
            <div className="grid aspect-square place-items-center" key={cell.id}>
              <div
                className={
                  cell.today
                    ? "grid size-10 place-items-center rounded-[10px] bg-pill-blue text-white"
                    : cell.inactive
                      ? "relative grid size-10 place-items-center text-text-tertiary/55"
                      : "relative grid size-10 place-items-center text-text-primary"
                }
              >
                {cell.day}
                {dotDays.has(cell.day) && !cell.today ? (
                  <span className="absolute bottom-1 size-1 rounded-full bg-pill-blue" />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
