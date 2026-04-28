import { z } from "zod";

export const createEventInput = z
  .object({
    title: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    location: z.string().max(200).optional(),
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
    allDay: z.boolean().default(false),
    syncToGoogle: z.boolean().default(true),
  })
  .refine((data) => data.endAt > data.startAt, {
    message: "종료 시간은 시작 시간 이후여야 합니다",
    path: ["endAt"],
  });
export type CreateEventInput = z.infer<typeof createEventInput>;
export type CreateEventFormInput = z.input<typeof createEventInput>;

export const updateEventInput = z
  .object({
    id: z.string().uuid(),
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional(),
    location: z.string().max(200).optional(),
    startAt: z.coerce.date().optional(),
    endAt: z.coerce.date().optional(),
    allDay: z.boolean().optional(),
    syncToGoogle: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (!data.startAt || !data.endAt) {
        return true;
      }

      return data.endAt > data.startAt;
    },
    {
      message: "종료 시간은 시작 시간 이후여야 합니다",
      path: ["endAt"],
    },
  );
export type UpdateEventInput = z.infer<typeof updateEventInput>;

export const deleteEventInput = z.object({ id: z.string().uuid() });
