"use client";

import { Bell } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useNotificationPermission } from "@/hooks/use-notification-permission";

const permissionLabels = {
  default: "아직 선택하지 않았어요",
  granted: "켜짐",
  denied: "브라우저에서 차단됨",
  unsupported: "이 브라우저에서는 지원하지 않아요",
};

export function NotificationSettings(): React.ReactNode {
  const { permission, requestPermission } = useNotificationPermission();

  return (
    <div className="rounded-[12px] bg-bg-subtle p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-lavender-bg text-lavender-text">
            <Bell className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">브라우저 알림</p>
            <p className="mt-1 text-xs text-text-secondary">상태: {permissionLabels[permission]}</p>
            <div className="mt-3 space-y-2 text-xs text-text-secondary">
              <label className="flex items-center gap-2">
                <input className="size-4 accent-pill-blue" defaultChecked type="checkbox" />
                회의 5분 전
              </label>
              <label className="flex items-center gap-2">
                <input className="size-4 accent-pill-blue" defaultChecked type="checkbox" />
                마감 30분 전
              </label>
              <label className="flex items-center gap-2">
                <input className="size-4 accent-pill-blue" type="checkbox" />
                멘션 알림
              </label>
            </div>
          </div>
        </div>
        {permission === "default" ? (
          <Button onClick={() => void requestPermission()} size="sm" variant="secondary">
            알림 켜기
          </Button>
        ) : null}
      </div>
      {permission === "denied" ? (
        <p className="mt-3 text-xs text-urgent">
          이미 차단되어 있어요. 브라우저 사이트 설정에서 알림 권한을 변경해주세요.
        </p>
      ) : null}
    </div>
  );
}
