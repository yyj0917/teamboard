"use client";

import { useEffect, useState } from "react";
import { isAnalyticsOptedOut, optInAnalytics, optOutAnalytics } from "@/lib/analytics";

export function AnalyticsOptOut(): React.ReactNode {
  const [optedOut, setOptedOut] = useState(false);

  useEffect(() => {
    setOptedOut(isAnalyticsOptedOut());
  }, []);

  function toggle(nextValue: boolean): void {
    setOptedOut(nextValue);
    if (nextValue) {
      optOutAnalytics();
    } else {
      optInAnalytics();
    }
  }

  return (
    <label className="flex items-center justify-between gap-4 rounded-[10px] bg-bg-subtle p-3 text-sm">
      <span>
        <span className="block font-medium text-text-primary">분석 데이터 수집 거부</span>
        <span className="mt-1 block text-xs text-text-tertiary">
          페이지뷰와 제품 사용 이벤트 수집을 중지합니다.
        </span>
      </span>
      <input
        checked={optedOut}
        className="size-4 accent-pill-blue"
        onChange={(event) => toggle(event.target.checked)}
        type="checkbox"
      />
    </label>
  );
}
