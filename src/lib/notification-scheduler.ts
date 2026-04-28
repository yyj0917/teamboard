import { sendNotification } from "@/lib/notifications";

export type ScheduledNotificationItem = {
  id: string;
  type: "event" | "task";
  title: string;
  notifyAt: string;
};

const SENT_KEY = "teamboard.sentNotifications";

function getSentIds(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

function setSentIds(ids: Set<string>): void {
  sessionStorage.setItem(SENT_KEY, JSON.stringify([...ids]));
}

export async function checkScheduledNotifications(): Promise<void> {
  if (document.visibilityState !== "hidden") {
    return;
  }

  const response = await fetch("/api/notifications/upcoming");
  if (!response.ok) {
    return;
  }

  const body = (await response.json()) as { data?: ScheduledNotificationItem[] };
  const sentIds = getSentIds();
  const now = Date.now();

  for (const item of body.data ?? []) {
    const notifyAt = new Date(item.notifyAt).getTime();
    if (notifyAt > now || sentIds.has(item.id)) {
      continue;
    }

    sendNotification({
      title: item.type === "event" ? "곧 시작하는 일정" : "마감 임박 할 일",
      body: item.title,
      tag: item.id,
    });
    sentIds.add(item.id);
  }

  setSentIds(sentIds);
}
