"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { trackWorkspaceCreated } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";
import { createWorkspace } from "@/server/actions/workspace";

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .replace(/[가-힣]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function CreateWorkspaceDialog(): React.ReactNode {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [dirtySlug, setDirtySlug] = useState(false);
  const [isPending, startTransition] = useTransition();
  const effectiveSlug = useMemo(() => (dirtySlug ? slug : slugify(name)), [dirtySlug, name, slug]);

  function submit(): void {
    startTransition(async () => {
      const result = await createWorkspace({ name, slug: effectiveSlug });
      if (result.success) {
        trackWorkspaceCreated();
        toast.success(`${result.data.name} 워크스페이스를 만들었어요.`);
        setOpen(false);
        setName("");
        setSlug("");
        setDirtySlug(false);
        router.refresh();
      } else {
        toast.error(result.message ?? getErrorMessage(result.error));
      }
    });
  }

  return (
    <>
      <button
        className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-sm font-medium text-sky-text hover:bg-sky-bg"
        onClick={() => setOpen(true)}
        type="button"
      >
        <Plus className="size-4" aria-hidden="true" />새 워크스페이스 만들기
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-text-primary/30 p-4">
          <div className="w-full max-w-sm rounded-panel bg-bg-surface p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">새 워크스페이스</h3>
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
              <Input
                onChange={(event) => setName(event.target.value)}
                placeholder="Demo Team"
                value={name}
              />
              <Input
                onChange={(event) => {
                  setDirtySlug(true);
                  setSlug(event.target.value);
                }}
                placeholder="demo-team"
                value={effectiveSlug}
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={() => setOpen(false)} variant="ghost">
                취소
              </Button>
              <Button
                disabled={isPending || !name.trim() || effectiveSlug.length < 3}
                onClick={submit}
              >
                생성
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
