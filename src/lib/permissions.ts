import type { Event, Task, WorkspaceMember } from "@/db/schema";

type Role = WorkspaceMember["role"];
type Actor = Pick<WorkspaceMember, "role" | "userId">;

function isOwner(role: Role): boolean {
  return role === "owner";
}

function isAdminOrOwner(role: Role): boolean {
  return role === "owner" || role === "admin";
}

export function canInviteMembers(member: Actor): boolean {
  return isAdminOrOwner(member.role);
}

export function canManageWorkspace(member: Actor): boolean {
  return isOwner(member.role);
}

export function canUpdateMemberRole(member: Actor): boolean {
  return isOwner(member.role);
}

export function canRemoveMember(actor: Actor, target: Pick<WorkspaceMember, "role">): boolean {
  if (target.role === "owner") {
    return false;
  }

  if (actor.role === "admin") {
    return target.role === "member";
  }

  return actor.role === "owner";
}

export function canEditTask(member: Actor, task: Pick<Task, "creatorId" | "assigneeId">): boolean {
  return (
    isAdminOrOwner(member.role) ||
    task.creatorId === member.userId ||
    task.assigneeId === member.userId
  );
}

export function canDeleteTask(member: Actor, task: Pick<Task, "creatorId">): boolean {
  return isAdminOrOwner(member.role) || task.creatorId === member.userId;
}

export function canEditEvent(member: Actor, event: Pick<Event, "creatorId">): boolean {
  return isAdminOrOwner(member.role) || event.creatorId === member.userId;
}

export function canDeleteEvent(member: Actor, event: Pick<Event, "creatorId">): boolean {
  return canEditEvent(member, event);
}

export function canDeleteSharedResource(member: Actor, creatorId: string): boolean {
  return isAdminOrOwner(member.role) || creatorId === member.userId;
}
