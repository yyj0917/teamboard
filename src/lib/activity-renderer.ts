import { formatDistanceToNowStrict } from "date-fns";
import { ko } from "date-fns/locale";
import type { ActivityFeedItem } from "@/server/queries/activities";

function metadataString(metadata: Record<string, unknown> | null | undefined, key: string): string {
  const value = metadata?.[key];
  return typeof value === "string" ? value : "";
}

function targetLabel(targetType: ActivityFeedItem["targetType"]): string {
  if (targetType === "task") {
    return "할 일";
  }
  if (targetType === "event") {
    return "일정";
  }
  if (targetType === "quick_link") {
    return "빠른 링크";
  }
  return "멤버";
}

export function renderActivity(activity: ActivityFeedItem): { text: string; time: string } {
  const actorName = activity.actor.name ?? activity.actor.email ?? "누군가";
  const title = metadataString(activity.metadata, "title");
  const email = metadataString(activity.metadata, "email");
  const target = targetLabel(activity.targetType);
  const quotedTitle = title ? `'${title}' ` : "";

  let text: string;
  if (activity.action === "completed") {
    text = `${actorName}님이 ${quotedTitle}${target}을 완료했어요`;
  } else if (activity.action === "invited") {
    text = `${actorName}님이 ${email || "새 멤버"}님을 초대했어요`;
  } else if (activity.action === "deleted") {
    text = `${actorName}님이 ${quotedTitle}${target}을 삭제했어요`;
  } else if (activity.action === "updated") {
    text = `${actorName}님이 ${quotedTitle}${target}을 수정했어요`;
  } else if (activity.action === "reopened") {
    text = `${actorName}님이 ${quotedTitle}${target}을 다시 열었어요`;
  } else {
    text = `${actorName}님이 ${quotedTitle}${target}을 추가했어요`;
  }

  return {
    text,
    time: `${formatDistanceToNowStrict(activity.createdAt, { locale: ko })} 전`,
  };
}
