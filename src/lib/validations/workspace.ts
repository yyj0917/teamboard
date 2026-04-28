import { z } from "zod";

export const createWorkspaceInput = z.object({
  name: z.string().min(1).max(50),
  slug: z
    .string()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "slug는 소문자/숫자/하이픈만 사용할 수 있어요"),
});
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceInput>;

export const inviteMemberInput = z.object({
  workspaceId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(["admin", "member"]).default("member"),
});

export const removeMemberInput = z.object({
  workspaceId: z.string().uuid(),
  userId: z.string().uuid(),
});

export const updateRoleInput = z.object({
  workspaceId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(["admin", "member"]),
});

export const switchWorkspaceInput = z.object({
  workspaceId: z.string().uuid(),
});
