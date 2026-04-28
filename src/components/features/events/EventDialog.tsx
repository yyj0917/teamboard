"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { cloneElement, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { trackEventCreated } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import {
  type CreateEventFormInput,
  type CreateEventInput,
  createEventInput,
} from "@/lib/validations/events";
import { createEvent, deleteEvent, updateEvent } from "@/server/actions/events";

type EditableEvent = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: Date;
  endAt: Date;
  allDay: boolean;
  source?: "native" | "google";
};

type EventDialogProps = {
  trigger: React.ReactElement<{ onClick?: () => void }>;
  event?: EditableEvent;
  defaultStartAt?: Date;
};

function toDateTimeLocal(date: Date): string {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return offsetDate.toISOString().slice(0, 16);
}

function getDefaultValues(event?: EditableEvent, defaultStartAt?: Date): CreateEventInput {
  const startAt = event?.startAt ?? defaultStartAt ?? new Date();
  const endAt = event?.endAt ?? new Date(startAt.getTime() + 60 * 60 * 1000);

  return {
    title: event?.title ?? "",
    description: event?.description ?? undefined,
    location: event?.location ?? undefined,
    startAt,
    endAt,
    allDay: event?.allDay ?? false,
    syncToGoogle: true,
  };
}

export function EventDialog({ trigger, event, defaultStartAt }: EventDialogProps): React.ReactNode {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<CreateEventFormInput, unknown, CreateEventInput>({
    resolver: zodResolver(createEventInput),
    defaultValues: getDefaultValues(event, defaultStartAt),
  });

  function submit(values: CreateEventInput): void {
    setMessage(null);
    startTransition(async () => {
      const result = event
        ? await updateEvent({ ...values, id: event.id })
        : await createEvent(values);

      if (result.success) {
        if (!event) {
          trackEventCreated({ syncToGoogle: values.syncToGoogle ?? false });
        }
        if (result.warning === "GOOGLE_SYNC_FAILED") {
          setMessage("일정은 저장됐지만 Google 동기화에 실패했어요.");
          toast.warning("일정은 저장됐지만 Google 동기화에 실패했어요.");
        } else {
          toast.success(event ? "일정을 수정했어요." : "일정을 추가했어요.");
          setOpen(false);
        }
        router.refresh();
      } else {
        const errorMessage = getErrorMessage(result.error);
        setMessage(errorMessage);
        toast.error(errorMessage);
      }
    });
  }

  function remove(): void {
    if (!event) {
      return;
    }

    setMessage(null);
    startTransition(async () => {
      const result = await deleteEvent({ id: event.id });
      if (result.success) {
        toast.success("일정을 삭제했어요.");
        setOpen(false);
        router.refresh();
      } else {
        const errorMessage = getErrorMessage(result.error);
        setMessage(errorMessage);
        toast.error(errorMessage);
      }
    });
  }

  return (
    <>
      {cloneElement(trigger, { onClick: () => setOpen(true) })}
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-text-primary/30 p-4">
          <form
            className="w-full max-w-md rounded-panel bg-bg-surface p-5"
            onSubmit={form.handleSubmit(submit)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-[10px] bg-sky-bg text-sky-accent">
                  <CalendarPlus className="size-[18px]" aria-hidden="true" />
                </span>
                <h3 className="text-base font-semibold">{event ? "일정 수정" : "일정 추가"}</h3>
              </div>
              <button
                aria-label="닫기"
                className="grid size-8 place-items-center rounded-[8px] text-text-tertiary hover:bg-bg-subtle"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <Input placeholder="일정 제목" {...form.register("title")} />
              <Input placeholder="장소" {...form.register("location")} />
              <textarea
                className="min-h-20 w-full resize-none rounded-[10px] border border-border-default bg-bg-surface px-3 py-2 text-sm outline-none placeholder:text-text-tertiary focus:border-pill-blue"
                placeholder="설명"
                {...form.register("description")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="datetime-local"
                  {...form.register("startAt", {
                    setValueAs: (value) => new Date(String(value)),
                  })}
                  defaultValue={toDateTimeLocal(getDefaultValues(event, defaultStartAt).startAt)}
                />
                <Input
                  type="datetime-local"
                  {...form.register("endAt", {
                    setValueAs: (value) => new Date(String(value)),
                  })}
                  defaultValue={toDateTimeLocal(getDefaultValues(event, defaultStartAt).endAt)}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-text-secondary">
                <input
                  className="size-4 accent-pill-blue"
                  type="checkbox"
                  {...form.register("allDay")}
                />
                종일 일정
              </label>
              <label
                className={cn(
                  "flex items-center gap-2 text-sm text-text-secondary",
                  event?.source === "google" && "hidden",
                )}
              >
                <input
                  className="size-4 accent-pill-blue"
                  type="checkbox"
                  {...form.register("syncToGoogle")}
                />
                Google Calendar에 반영
              </label>
              {message ? <p className="text-xs font-medium text-urgent">{message}</p> : null}
              {form.formState.errors.title ? (
                <p className="text-xs font-medium text-urgent">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex justify-between gap-2">
              {event ? (
                <Button disabled={isPending} onClick={remove} type="button" variant="ghost">
                  <Trash2 className="size-4" aria-hidden="true" />
                  삭제
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button onClick={() => setOpen(false)} type="button" variant="ghost">
                  취소
                </Button>
                <Button disabled={isPending} type="submit">
                  저장
                </Button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
