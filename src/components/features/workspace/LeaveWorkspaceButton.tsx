"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errors";
import { leaveWorkspace } from "@/server/actions/workspace";

type LeaveWorkspaceButtonProps = {
  workspaceId: string;
};

export function LeaveWorkspaceButton({ workspaceId }: LeaveWorkspaceButtonProps): React.ReactNode {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function leave(): void {
    if (!window.confirm("이 워크스페이스에서 나가시겠어요?")) {
      return;
    }

    startTransition(async () => {
      const result = await leaveWorkspace({ workspaceId });
      if (result.success) {
        toast.success("워크스페이스에서 나갔어요.");
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.error(getErrorMessage(result.error));
      }
    });
  }

  return (
    <button
      className="rounded-[10px] px-3 py-2 text-sm font-medium text-urgent hover:bg-coral-bg"
      disabled={isPending}
      onClick={leave}
      type="button"
    >
      워크스페이스 나가기
    </button>
  );
}
