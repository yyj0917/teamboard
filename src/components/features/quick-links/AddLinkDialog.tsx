"use client";

import { LinkIcon, Plus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { trackQuickLinkAdded } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";
import { createQuickLink } from "@/server/actions/quick-links";

type OgResponse = {
  data?: {
    title: string;
    description?: string;
    faviconUrl?: string;
  };
};

type AddLinkDialogProps = {
  showShareOption?: boolean;
};

export function AddLinkDialog({ showShareOption = false }: AddLinkDialogProps): React.ReactNode {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [isShared, setIsShared] = useState(false);
  const [faviconUrl, setFaviconUrl] = useState<string | undefined>();
  const [isPending, startTransition] = useTransition();

  async function loadPreview(): Promise<void> {
    if (!url.trim()) {
      return;
    }

    const response = await fetch(`/api/og?url=${encodeURIComponent(url.trim())}`);
    if (!response.ok) {
      return;
    }

    const body = (await response.json()) as OgResponse;
    if (body.data) {
      setTitle((current) => current || body.data?.title || "");
      setFaviconUrl(body.data.faviconUrl);
    }
  }

  function submit(): void {
    startTransition(async () => {
      const result = await createQuickLink({
        url: url.trim(),
        title: title.trim() || undefined,
        isShared,
      });
      if (result.success) {
        trackQuickLinkAdded();
        toast.success("빠른 링크를 추가했어요.");
        setOpen(false);
        setUrl("");
        setTitle("");
        setIsShared(false);
        setFaviconUrl(undefined);
        router.refresh();
      } else {
        toast.error(getErrorMessage(result.error));
      }
    });
  }

  return (
    <>
      <button
        className="text-xs font-medium text-text-secondary transition-colors hover:text-pill-blue"
        onClick={() => setOpen(true)}
        type="button"
      >
        + 추가
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-text-primary/30 p-4">
          <div className="w-full max-w-sm rounded-panel bg-bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-[10px] bg-lavender-bg text-lavender-accent">
                  <LinkIcon className="size-[18px]" aria-hidden="true" />
                </span>
                <h3 className="text-base font-semibold">빠른 링크 추가</h3>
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
              <Input
                onBlur={() => void loadPreview()}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://figma.com"
                value={url}
              />
              <Input
                onChange={(event) => setTitle(event.target.value)}
                placeholder="링크 제목"
                value={title}
              />
              <div className="flex items-center gap-3 rounded-[10px] bg-bg-subtle p-3">
                {faviconUrl ? (
                  <Image
                    alt=""
                    className="size-8 rounded-[10px]"
                    height={32}
                    src={faviconUrl}
                    unoptimized
                    width={32}
                  />
                ) : (
                  <span className="grid size-8 place-items-center rounded-[10px] bg-bg-surface text-text-tertiary">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{title || "미리보기"}</p>
                  <p className="truncate text-xs text-text-tertiary">
                    {url || "URL 입력 후 자동 확인"}
                  </p>
                </div>
              </div>
              {showShareOption ? (
                <label className="flex items-center gap-2 text-sm text-text-secondary">
                  <input
                    checked={isShared}
                    className="size-4 accent-pill-blue"
                    onChange={(event) => setIsShared(event.target.checked)}
                    type="checkbox"
                  />
                  이 워크스페이스에 공유
                </label>
              ) : null}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={() => setOpen(false)} variant="ghost">
                취소
              </Button>
              <Button disabled={isPending || !url.trim()} onClick={submit}>
                추가
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
