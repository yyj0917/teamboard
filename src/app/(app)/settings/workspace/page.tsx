import Image from "next/image";
import { redirect } from "next/navigation";
import { InviteMemberDialog } from "@/components/features/workspace/InviteMemberDialog";
import { LeaveWorkspaceButton } from "@/components/features/workspace/LeaveWorkspaceButton";
import { WorkspaceMemberActions } from "@/components/features/workspace/WorkspaceMemberActions";
import { auth } from "@/lib/auth";
import { canInviteMembers, canRemoveMember, canUpdateMemberRole } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { getWorkspaceMembers } from "@/server/queries/workspaces";

const roleClassNames = {
  owner: "bg-lavender-bg text-lavender-text",
  admin: "bg-sky-bg text-sky-text",
  member: "bg-bg-subtle text-text-secondary",
};

export default async function WorkspaceSettingsPage(): Promise<React.ReactNode> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;

  const active = await getActiveWorkspace(session.user.id);
  if (!active) {
    return <div className="rounded-panel bg-bg-surface p-6">워크스페이스가 필요합니다.</div>;
  }

  const members = await getWorkspaceMembers(active.workspace.id);

  return (
    <div className="grid gap-4">
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">{active.workspace.name}</h1>
            <p className="mt-1 text-sm text-text-secondary">/{active.workspace.slug}</p>
          </div>
          {!active.workspace.isPersonal && active.member.role !== "owner" ? (
            <LeaveWorkspaceButton workspaceId={active.workspace.id} />
          ) : null}
        </div>
      </section>

      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold">멤버</h2>
          {canInviteMembers(active.member) ? (
            <InviteMemberDialog workspaceId={active.workspace.id} />
          ) : null}
        </div>
        <div className="mt-4 divide-y divide-border-subtle">
          {members.map((member) => {
            const isMe = member.userId === userId;
            const canChangeRole =
              canUpdateMemberRole(active.member) && !isMe && member.role !== "owner";
            const canRemove = !isMe && canRemoveMember(active.member, member);
            return (
              <div className="flex items-center justify-between gap-4 py-3" key={member.userId}>
                <div className="flex min-w-0 items-center gap-3">
                  {member.user.image ? (
                    <Image
                      alt={member.user.name ?? "사용자"}
                      className="size-9 rounded-full object-cover"
                      height={36}
                      src={member.user.image}
                      unoptimized
                      width={36}
                    />
                  ) : (
                    <span className="grid size-9 place-items-center rounded-full bg-lavender-bg text-sm font-semibold text-lavender-text">
                      {(member.user.name ?? member.user.email ?? "U").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {member.user.name ?? "이름 없음"} {isMe ? "(나)" : ""}
                    </p>
                    <p className="truncate text-xs text-text-secondary">{member.user.email}</p>
                  </div>
                  <span
                    className={cn(
                      "rounded-[8px] px-2 py-1 text-xs font-medium",
                      roleClassNames[member.role],
                    )}
                  >
                    {member.role}
                  </span>
                </div>
                <WorkspaceMemberActions
                  canChangeRole={canChangeRole}
                  canRemove={canRemove}
                  role={member.role === "owner" ? "member" : member.role}
                  userId={member.userId}
                  workspaceId={active.workspace.id}
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
