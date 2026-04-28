import { z } from "zod";

export const createTaskInput = z.object({
  title: z.string().min(1, "제목을 입력해주세요").max(200, "제목은 200자 이내"),
  description: z.string().max(2000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  dueAt: z.coerce.date().optional(),
  assigneeId: z.string().uuid().optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskInput>;

export const updateTaskInput = createTaskInput.partial().extend({
  id: z.string().uuid(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskInput>;

export const toggleTaskInput = z.object({ id: z.string().uuid() });
export const deleteTaskInput = z.object({ id: z.string().uuid() });
export const reorderTasksInput = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});
