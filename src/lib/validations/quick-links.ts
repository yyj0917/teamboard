import { z } from "zod";

const safeUrl = z
  .string()
  .url()
  .refine(
    (url) => {
      const parsed = new URL(url);
      return ["http:", "https:"].includes(parsed.protocol);
    },
    { message: "http(s) URL만 허용됩니다" },
  );

export const createQuickLinkInput = z.object({
  title: z.string().min(1).max(200).optional(),
  url: safeUrl,
  description: z.string().max(500).optional(),
  isShared: z.boolean().default(false),
});
export type CreateQuickLinkInput = z.infer<typeof createQuickLinkInput>;

export const updateQuickLinkInput = createQuickLinkInput.partial().extend({
  id: z.string().uuid(),
});

export const deleteQuickLinkInput = z.object({ id: z.string().uuid() });
