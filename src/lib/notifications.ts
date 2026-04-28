export type NotificationPayload = {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
};

export type BrowserNotificationPermission = "default" | "granted" | "denied" | "unsupported";

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return await Notification.requestPermission();
}

export function sendNotification({
  title,
  body,
  icon = "/icons/icon-192.png",
  tag,
}: NotificationPayload): void {
  if (getNotificationPermission() !== "granted") {
    return;
  }

  new Notification(title, { body, icon, tag });
}
