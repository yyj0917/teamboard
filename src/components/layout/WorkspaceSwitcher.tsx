"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CreateWorkspaceDialog } from "@/components/features/workspace/CreateWorkspaceDialog";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { switchWorkspace } from "@/server/actions/workspace";
import type { MyWorkspace } from "@/server/queries/workspaces";

type WorkspaceSwitcherProps = {
  activeWorkspaceId: string;
  workspaces: MyWorkspace[];
};

export function WorkspaceSwitcher({
  activeWorkspaceId,
  workspaces,
}: WorkspaceSwitcherProps): React.ReactNode {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const active =
    workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? workspaces[0];

  function selectWorkspace(workspaceId: string): void {
    startTransition(async () => {
      const result = await switchWorkspace({ workspaceId });
      if (result.success) {
        toast.success("워크스페이스를 전환했어요.");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(getErrorMessage(result.error));
      }
    });
  }

  return (
    <div className="relative">
      <button
        className="inline-flex items-center gap-2 rounded-[10px] bg-bg-subtle px-3 py-2 text-sm font-medium text-text-primary hover:bg-border-default"
        disabled={isPending}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="max-w-[180px] truncate">{active?.name ?? "워크스페이스"}</span>
        <ChevronDown className="size-4 text-text-tertiary" aria-hidden="true" />
      </button>
      {open ? (
        <div className="absolute left-0 top-11 z-50 w-72 rounded-panel border border-border-default bg-bg-surface p-2">
          <div className="px-2 py-1 text-xs font-medium text-text-tertiary">개인</div>
          {workspaces
            .filter((workspace) => workspace.isPersonal)
            .map((workspace) => (
              <button
                className={cn(
                  "flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-sm hover:bg-bg-subtle",
                  workspace.id === activeWorkspaceId && "bg-sky-bg text-sky-text",
                )}
                key={workspace.id}
                onClick={() => selectWorkspace(workspace.id)}
                type="button"
              >
                {workspace.name}
              </button>
            ))}
          <div className="mt-2 px-2 py-1 text-xs font-medium text-text-tertiary">팀</div>
          {workspaces
            .filter((workspace) => !workspace.isPersonal)
            .map((workspace) => (
              <button
                className={cn(
                  "flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-sm hover:bg-bg-subtle",
                  workspace.id === activeWorkspaceId && "bg-lavender-bg text-lavender-text",
                )}
                key={workspace.id}
                onClick={() => selectWorkspace(workspace.id)}
                type="button"
              >
                <span className="truncate">{workspace.name}</span>
                <span className="text-xs text-text-tertiary">{workspace.role}</span>
              </button>
            ))}
          <div className="mt-2 border-t border-border-subtle pt-2">
            <CreateWorkspaceDialog />
          </div>
        </div>
      ) : null}
    </div>
  );
}
