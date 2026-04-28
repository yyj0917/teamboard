"use client";

import { CheckCircle2 } from "lucide-react";
import { useOptimistic } from "react";
import { TaskInput } from "@/components/features/tasks/TaskInput";
import { TaskRow } from "@/components/features/tasks/TaskRow";
import { EmptyState } from "@/components/ui/EmptyState";
import type { TodayTask } from "@/server/queries/dashboard";

type TodayTasksProps = {
  tasks: TodayTask[];
};

type OptimisticAction =
  | { type: "create"; task: TodayTask }
  | { type: "toggle"; id: string }
  | { type: "delete"; id: string };

function reduceTasks(tasks: TodayTask[], action: OptimisticAction): TodayTask[] {
  if (action.type === "create") {
    return [...tasks, action.task];
  }

  if (action.type === "delete") {
    return tasks.filter((task) => task.id !== action.id);
  }

  return tasks.map((task) =>
    task.id === action.id ? { ...task, status: task.status === "done" ? "todo" : "done" } : task,
  );
}

export function TodayTasks({ tasks }: TodayTasksProps): React.ReactNode {
  const [optimisticTasks, dispatch] = useOptimistic(tasks, reduceTasks);
  const completed = optimisticTasks.filter((task) => task.status === "done").length;

  return (
    <section className="rounded-panel border border-border-default bg-bg-surface p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-[10px] bg-mint-bg text-mint-accent">
            <CheckCircle2 className="size-[18px]" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold leading-6">오늘의 할 일</h2>
        </div>
        <p className="text-xs font-medium text-text-secondary">
          {completed}/{optimisticTasks.length} 완료
        </p>
      </div>

      {optimisticTasks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="size-6" aria-hidden="true" />}
          title="할 일을 추가하고 시작하세요"
          description="오늘 처리할 일을 입력하면 바로 목록에 쌓입니다."
          className="min-h-[132px]"
        />
      ) : (
        <div className="mt-4 divide-y divide-border-subtle">
          {optimisticTasks.map((task) => (
            <TaskRow
              key={task.id}
              onDelete={(id) => dispatch({ type: "delete", id })}
              onToggle={(id) => dispatch({ type: "toggle", id })}
              task={task}
            />
          ))}
        </div>
      )}

      <TaskInput onCreate={(task) => dispatch({ type: "create", task })} />
    </section>
  );
}
