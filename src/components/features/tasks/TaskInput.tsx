"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { trackTaskCreated } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";
import { getNotificationPermission, requestNotificationPermission } from "@/lib/notifications";
import { createTask } from "@/server/actions/tasks";
import type { TodayTask } from "@/server/queries/dashboard";

type TaskInputProps = {
  onCreate: (task: TodayTask) => void;
};

export function TaskInput({ onCreate }: TaskInputProps): React.ReactNode {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit(): void {
    const trimmed = title.trim();
    if (!trimmed) {
      return;
    }

    const optimisticTask: TodayTask = {
      id: crypto.randomUUID(),
      title: trimmed,
      status: "todo",
      dueAt: null,
      position: Date.now(),
    };
    onCreate(optimisticTask);
    setTitle("");

    if (
      getNotificationPermission() === "default" &&
      localStorage.getItem("teamboard.notificationAskedAfterTask") !== "1"
    ) {
      localStorage.setItem("teamboard.notificationAskedAfterTask", "1");
      void requestNotificationPermission();
    }

    startTransition(async () => {
      const result = await createTask({ title: trimmed });
      if (result.success) {
        trackTaskCreated();
        toast.success("할 일을 추가했어요.");
      } else {
        toast.error(getErrorMessage(result.error));
      }
      router.refresh();
    });
  }

  return (
    <div className="mt-2 flex items-center gap-2 rounded-[8px] border border-dashed border-border-default px-3 py-2.5 text-text-tertiary">
      <Plus className="size-4 shrink-0" aria-hidden="true" />
      <input
        className="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
        data-task-input
        disabled={isPending}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
        placeholder="새로운 할 일 추가하기..."
        value={title}
      />
    </div>
  );
}
