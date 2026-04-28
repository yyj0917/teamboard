"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function OfflinePage(): React.ReactNode {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg-page p-6 text-text-primary">
      <section className="w-full max-w-sm rounded-panel bg-bg-surface p-6 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-[14px] bg-sky-bg text-sky-text">
          <RefreshCw className="size-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-base font-semibold">인터넷에 연결되어 있지 않아요</h1>
        <p className="mt-2 text-sm text-text-secondary">
          캐시된 화면은 계속 볼 수 있지만 새 데이터는 연결 후 다시 불러올 수 있습니다.
        </p>
        <Button className="mt-5" onClick={() => window.location.reload()}>
          다시 시도
        </Button>
      </section>
    </main>
  );
}
