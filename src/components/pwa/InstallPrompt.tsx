"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { trackPWAInstalled } from "@/lib/analytics";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "teamboard.installDismissedAt";
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function recentlyDismissed(): boolean {
  const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY) ?? 0);
  return Date.now() - dismissedAt < DISMISS_DURATION_MS;
}

export function InstallPrompt(): React.ReactNode {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    function handleBeforeInstallPrompt(event: Event): void {
      event.preventDefault();
      if (!recentlyDismissed()) {
        setInstallEvent(event as BeforeInstallPromptEvent);
      }
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  async function install(): Promise<void> {
    if (!installEvent) {
      return;
    }

    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "dismissed") {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } else {
      trackPWAInstalled();
    }
    setInstallEvent(null);
  }

  if (!installEvent) {
    return (
      <div className="rounded-[12px] bg-bg-subtle p-4 text-sm text-text-secondary">
        Chrome/Edge에서는 주소창의 설치 아이콘을 사용할 수 있고, iOS Safari에서는 공유 메뉴에서 홈
        화면에 추가를 선택하세요.
      </div>
    );
  }

  return (
    <Button onClick={() => void install()} variant="secondary">
      <Download className="size-4" aria-hidden="true" />
      데스크톱에 추가
    </Button>
  );
}
