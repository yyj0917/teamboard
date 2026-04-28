import { describe, expect, it } from "vitest";
import {
  canDeleteEvent,
  canDeleteSharedResource,
  canDeleteTask,
  canEditEvent,
  canEditTask,
  canInviteMembers,
  canRemoveMember,
  canUpdateMemberRole,
} from "../../src/lib/permissions";

const owner = { userId: "owner", role: "owner" as const };
const admin = { userId: "admin", role: "admin" as const };
const member = { userId: "member", role: "member" as const };
const otherMember = { userId: "other", role: "member" as const };

describe("workspace permissions", () => {
  it("allows owner/admin to invite members", () => {
    expect(canInviteMembers(owner)).toBe(true);
    expect(canInviteMembers(admin)).toBe(true);
    expect(canInviteMembers(member)).toBe(false);
  });

  it("allows only owners to update roles", () => {
    expect(canUpdateMemberRole(owner)).toBe(true);
    expect(canUpdateMemberRole(admin)).toBe(false);
    expect(canUpdateMemberRole(member)).toBe(false);
  });

  it("prevents removing owners and limits admin removals to members", () => {
    expect(canRemoveMember(owner, otherMember)).toBe(true);
    expect(canRemoveMember(admin, otherMember)).toBe(true);
    expect(canRemoveMember(admin, { role: "admin" })).toBe(false);
    expect(canRemoveMember(owner, { role: "owner" })).toBe(false);
  });

  it("allows members to edit assigned or created tasks only", () => {
    expect(canEditTask(member, { creatorId: "member", assigneeId: null })).toBe(true);
    expect(canEditTask(member, { creatorId: "other", assigneeId: "member" })).toBe(true);
    expect(canEditTask(member, { creatorId: "other", assigneeId: null })).toBe(false);
    expect(canEditTask(admin, { creatorId: "other", assigneeId: null })).toBe(true);
  });

  it("allows members to delete their own tasks only", () => {
    expect(canDeleteTask(member, { creatorId: "member" })).toBe(true);
    expect(canDeleteTask(member, { creatorId: "other" })).toBe(false);
    expect(canDeleteTask(owner, { creatorId: "other" })).toBe(true);
  });

  it("allows members to edit/delete own events only", () => {
    expect(canEditEvent(member, { creatorId: "member" })).toBe(true);
    expect(canDeleteEvent(member, { creatorId: "other" })).toBe(false);
    expect(canDeleteEvent(admin, { creatorId: "other" })).toBe(true);
  });

  it("allows owner/admin to delete shared resources", () => {
    expect(canDeleteSharedResource(member, "member")).toBe(true);
    expect(canDeleteSharedResource(member, "other")).toBe(false);
    expect(canDeleteSharedResource(admin, "other")).toBe(true);
  });
});
