"use client";

import { useEffect, useState } from "react";
import {
  type BrowserNotificationPermission,
  getNotificationPermission,
  requestNotificationPermission,
} from "@/lib/notifications";

export function useNotificationPermission(): {
  permission: BrowserNotificationPermission;
  requestPermission: () => Promise<BrowserNotificationPermission>;
} {
  const [permission, setPermission] = useState<BrowserNotificationPermission>("default");

  useEffect(() => {
    setPermission(getNotificationPermission());
  }, []);

  async function requestPermission(): Promise<BrowserNotificationPermission> {
    const nextPermission = await requestNotificationPermission();
    setPermission(nextPermission);
    return nextPermission;
  }

  return { permission, requestPermission };
}
