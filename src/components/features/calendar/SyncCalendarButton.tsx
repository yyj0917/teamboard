"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { trackGoogleCalendarConnected } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";

type SyncResponse = {
  data?: {
    addedOrUpdated: number;
    deleted: number;
    skipped: number;
    fullImport: boolean;
  };
  error?: string;
};

export function SyncCalendarButton(): React.ReactNode {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function sync(): void {
    setMessage(null);
    startTransition(async () => {
      const response = await fetch("/api/google/sync", { method: "POST" });
      const body = (await response.json()) as SyncResponse;
      if (!response.ok || !body.data) {
        setMessage("동기화에 실패했습니다. 권한을 다시 확인해주세요.");
        toast.error(getErrorMessage(body.error ?? "GOOGLE_SYNC_FAILED"));
        return;
      }

      setMessage(`동기화 완료: ${body.data.addedOrUpdated}개 반영, ${body.data.deleted}개 삭제`);
      trackGoogleCalendarConnected();
      toast.success("Google Calendar 동기화가 완료됐어요.");
      router.refresh();
    });
  }

  return (
    <div>
      <Button disabled={isPending} onClick={sync} variant="secondary">
        <RefreshCw className="size-4" aria-hidden="true" />
        지금 동기화
      </Button>
      {message ? <p className="mt-2 text-xs text-text-secondary">{message}</p> : null}
    </div>
  );
}
