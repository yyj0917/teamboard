"use client";

import { useEffect } from "react";
import { checkScheduledNotifications } from "@/lib/notification-scheduler";

export function NotificationProvider(): React.ReactNode {
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void checkScheduledNotifications();
    }, 60_000);

    void checkScheduledNotifications();

    return () => window.clearInterval(intervalId);
  }, []);

  return null;
}
