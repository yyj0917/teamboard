"use client";

import { format, isToday } from "date-fns";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/Checkbox";
import { trackTaskCompleted } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { deleteTask, toggleTask } from "@/server/actions/tasks";
import type { TodayTask } from "@/server/queries/dashboard";

type TaskRowProps = {
  task: TodayTask;
  onToggle?: (id: string) => void;
  onDelete?: (id: string) => void;
};

function dueAtClassName(dueAt: Date | null): string {
  if (dueAt && isToday(dueAt)) {
    return "text-urgent font-medium";
  }

  return "text-text-secondary";
}

export function TaskRow({ task, onToggle, onDelete }: TaskRowProps): React.ReactNode {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(task.status);
  const done = optimisticStatus === "done";

  function handleToggle(): void {
    setOptimisticStatus(done ? "todo" : "done");
    onToggle?.(task.id);
    startTransition(async () => {
      const result = await toggleTask({ id: task.id });
      if (!result.success) {
        setOptimisticStatus(task.status);
        toast.error(getErrorMessage(result.error));
      } else {
        if (!done) {
          trackTaskCompleted();
        }
        toast.success(done ? "할 일을 다시 열었어요." : "할 일을 완료했어요.");
      }
      router.refresh();
    });
  }

  function handleDelete(): void {
    onDelete?.(task.id);
    startTransition(async () => {
      const result = await deleteTask({ id: task.id });
      if (result.success) {
        toast.success("할 일을 삭제했어요.");
      } else {
        toast.error(getErrorMessage(result.error));
      }
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "group grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 rounded-[10px] py-3 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pill-blue",
        isPending ? "opacity-70" : "opacity-100",
      )}
    >
      <Checkbox
        checked={done}
        data-task-checkbox
        data-task-row
        disabled={isPending}
        onClick={handleToggle}
      />
      <p
        className={cn(
          "min-w-0 truncate text-sm leading-5 text-text-primary transition-all",
          done && "text-text-tertiary line-through opacity-60",
        )}
      >
        {task.title}
      </p>
      {task.dueAt ? (
        <time className={cn("text-xs leading-4", dueAtClassName(task.dueAt))}>
          {format(task.dueAt, "HH:mm")}
        </time>
      ) : null}
      <button
        aria-label={`${task.title} 삭제`}
        className="grid size-7 place-items-center rounded-[8px] text-text-tertiary opacity-0 transition-colors hover:bg-bg-subtle hover:text-text-secondary group-hover:opacity-100"
        disabled={isPending}
        onClick={handleDelete}
        type="button"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
