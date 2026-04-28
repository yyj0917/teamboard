import { format } from "date-fns";
import { ko } from "date-fns/locale";
import Image from "next/image";
import { WorkspaceSwitcher } from "@/components/layout/WorkspaceSwitcher";
import { auth } from "@/lib/auth";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { getMyWorkspaces } from "@/server/queries/workspaces";

function getInitial(name?: string | null, email?: string | null): string {
  return (name ?? email ?? "T").trim().charAt(0).toUpperCase();
}

export async function TopBar(): Promise<React.ReactNode> {
  const session = await auth();
  const today = format(new Date(), "yyyy년 M월 d일 EEEE", { locale: ko });
  const [active, workspaces] = session?.user?.id
    ? await Promise.all([getActiveWorkspace(session.user.id), getMyWorkspaces(session.user.id)])
    : [null, []];

  return (
    <header className="flex h-14 items-center justify-between rounded-panel border border-border-default bg-bg-surface px-5">
      <div className="flex items-center gap-3">
        <p className="text-base font-semibold text-lavender-text">TeamBoard</p>
        {active ? (
          <WorkspaceSwitcher activeWorkspaceId={active.workspace.id} workspaces={workspaces} />
        ) : null}
      </div>
      <p className="hidden text-sm font-medium text-text-secondary md:block">{today}</p>
      {session?.user?.image ? (
        <Image
          alt={session.user.name ?? "사용자"}
          className="size-9 rounded-full bg-lavender-bg object-cover"
          height={36}
          src={session.user.image}
          unoptimized
          width={36}
        />
      ) : (
        <div className="grid size-9 place-items-center rounded-full bg-lavender-bg text-sm font-semibold text-lavender-text">
          {getInitial(session?.user?.name, session?.user?.email)}
        </div>
      )}
    </header>
  );
}
