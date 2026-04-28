"use client";

import { UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { trackMemberInvited } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/errors";
import { inviteMember } from "@/server/actions/workspace";

type InviteMemberDialogProps = {
  workspaceId: string;
};

export function InviteMemberDialog({ workspaceId }: InviteMemberDialogProps): React.ReactNode {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [isPending, startTransition] = useTransition();

  function submit(): void {
    startTransition(async () => {
      const result = await inviteMember({ workspaceId, email, role });
      if (result.success) {
        trackMemberInvited();
        toast.success(`${email}님을 초대했어요.`);
        setEmail("");
        setRole("member");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.message ?? getErrorMessage(result.error));
      }
    });
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} variant="secondary">
        <UserPlus className="size-4" aria-hidden="true" />
        멤버 초대
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-text-primary/30 p-4">
          <div className="w-full max-w-sm rounded-panel bg-bg-surface p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">멤버 초대</h3>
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
                onChange={(event) => setEmail(event.target.value)}
                placeholder="teammate@example.com"
                type="email"
                value={email}
              />
              <select
                className="h-10 w-full rounded-[10px] border border-border-default bg-bg-surface px-3 text-sm text-text-primary outline-none focus:border-pill-blue"
                onChange={(event) => setRole(event.target.value as "admin" | "member")}
                value={role}
              >
                <option value="member">member</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={() => setOpen(false)} variant="ghost">
                취소
              </Button>
              <Button disabled={isPending || !email.trim()} onClick={submit}>
                초대
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
