"use client";

import { Download, Trash2 } from "lucide-react";
import { signOut } from "next-auth/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getErrorMessage } from "@/lib/errors";
import { deleteMyAccount, exportMyData } from "@/server/actions/account";

type DataControlsProps = {
  email: string;
};

export function DataControls({ email }: DataControlsProps): React.ReactNode {
  const [confirmEmail, setConfirmEmail] = useState("");
  const [isPending, startTransition] = useTransition();

  function downloadData(): void {
    startTransition(async () => {
      const result = await exportMyData();
      if (!result.success) {
        toast.error(getErrorMessage(result.error));
        return;
      }

      const blob = new Blob([JSON.stringify(result.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `teamboard-export-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("내 데이터를 다운로드했어요.");
    });
  }

  function deleteAccount(): void {
    startTransition(async () => {
      const result = await deleteMyAccount({ email: confirmEmail });
      if (!result.success) {
        toast.error(
          result.error === "EMAIL_MISMATCH"
            ? "이메일이 일치하지 않습니다."
            : getErrorMessage(result.error),
        );
        return;
      }

      toast.success("계정을 삭제했어요.");
      await signOut({ callbackUrl: "/" });
    });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 rounded-[10px] bg-bg-subtle p-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">내 데이터 다운로드</p>
          <p className="mt-1 text-xs text-text-tertiary">
            할 일, 일정, 빠른 링크, 활동을 JSON으로 받습니다.
          </p>
        </div>
        <Button disabled={isPending} onClick={downloadData} variant="ghost">
          <Download className="size-4" aria-hidden="true" />
          다운로드
        </Button>
      </div>
      <div className="rounded-[10px] border border-coral-bg bg-coral-bg/40 p-3">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-[8px] bg-bg-surface text-urgent">
            <Trash2 className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">계정 영구 삭제</p>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              삭제하려면 가입 이메일 <span className="font-medium text-text-primary">{email}</span>{" "}
              을 입력하세요.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
              <Input
                onChange={(event) => setConfirmEmail(event.target.value)}
                placeholder={email}
                value={confirmEmail}
              />
              <Button
                className="bg-urgent text-brand-purple-text hover:bg-coral-accent"
                disabled={isPending || confirmEmail !== email}
                onClick={deleteAccount}
              >
                영구 삭제
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
