"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errors";
import { removeMember, updateMemberRole } from "@/server/actions/workspace";

type WorkspaceMemberActionsProps = {
  workspaceId: string;
  userId: string;
  role: "admin" | "member";
  canChangeRole: boolean;
  canRemove: boolean;
};

export function WorkspaceMemberActions({
  workspaceId,
  userId,
  role,
  canChangeRole,
  canRemove,
}: WorkspaceMemberActionsProps): React.ReactNode {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function updateRole(role: "admin" | "member"): void {
    startTransition(async () => {
      const result = await updateMemberRole({ workspaceId, userId, role });
      if (result.success) {
        toast.success("역할을 변경했어요.");
        router.refresh();
      } else {
        toast.error(getErrorMessage(result.error));
      }
    });
  }

  function remove(): void {
    startTransition(async () => {
      const result = await removeMember({ workspaceId, userId });
      if (result.success) {
        toast.success("멤버를 제거했어요.");
        router.refresh();
      } else {
        toast.error(getErrorMessage(result.error));
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      {canChangeRole ? (
        <select
          className="h-8 rounded-[8px] border border-border-default bg-bg-surface px-2 text-xs"
          disabled={isPending}
          onChange={(event) => updateRole(event.target.value as "admin" | "member")}
          value={role}
        >
          <option value="member">member</option>
          <option value="admin">admin</option>
        </select>
      ) : null}
      {canRemove ? (
        <button
          className="rounded-[8px] px-2 py-1 text-xs font-medium text-urgent hover:bg-coral-bg"
          disabled={isPending}
          onClick={remove}
          type="button"
        >
          제거
        </button>
      ) : null}
    </div>
  );
}
