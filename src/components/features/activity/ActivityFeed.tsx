import { CheckCircle2, LinkIcon, Trash2, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { renderActivity } from "@/lib/activity-renderer";
import { cn } from "@/lib/utils";
import type { ActivityFeedItem } from "@/server/queries/activities";

type ActivityFeedProps = {
  activities: ActivityFeedItem[];
  compact?: boolean;
};

const actionClassNames = {
  completed: "text-mint-accent",
  deleted: "text-text-tertiary",
  invited: "text-lavender-accent",
  created: "text-sky-accent",
  updated: "text-sky-accent",
  reopened: "text-mint-accent",
  assigned: "text-lavender-accent",
};

function ActivityIcon({ action }: { action: ActivityFeedItem["action"] }): React.ReactNode {
  if (action === "completed") {
    return <CheckCircle2 className="size-4" aria-hidden="true" />;
  }
  if (action === "deleted") {
    return <Trash2 className="size-4" aria-hidden="true" />;
  }
  if (action === "invited") {
    return <UserPlus className="size-4" aria-hidden="true" />;
  }
  return <LinkIcon className="size-4" aria-hidden="true" />;
}

function getHref(activity: ActivityFeedItem): string {
  if (activity.targetType === "task") {
    return `/tasks?highlight=${activity.targetId}`;
  }
  if (activity.targetType === "event") {
    return "/calendar";
  }
  if (activity.targetType === "member") {
    return "/settings/workspace";
  }
  return "/dashboard";
}

export function ActivityFeed({ activities, compact = false }: ActivityFeedProps): React.ReactNode {
  return (
    <section className="rounded-panel bg-bg-surface p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">팀 활동</h2>
        {compact ? (
          <Link
            className="text-xs font-medium text-text-secondary hover:text-sky-text"
            href="/activities"
          >
            전체 보기
          </Link>
        ) : null}
      </div>
      {activities.length === 0 ? (
        <p className="py-10 text-center text-sm text-text-secondary">아직 활동이 없어요.</p>
      ) : (
        <div className="mt-4 divide-y divide-border-subtle">
          {activities.map((activity) => {
            const rendered = renderActivity(activity);
            return (
              <Link
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-3 hover:bg-bg-subtle"
                href={getHref(activity)}
                key={activity.id}
              >
                {activity.actor.image ? (
                  <Image
                    alt={activity.actor.name ?? "사용자"}
                    className="size-8 rounded-full object-cover"
                    height={32}
                    src={activity.actor.image}
                    unoptimized
                    width={32}
                  />
                ) : (
                  <span className="grid size-8 place-items-center rounded-full bg-lavender-bg text-xs font-semibold text-lavender-text">
                    {(activity.actor.name ?? activity.actor.email ?? "U").charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm text-text-primary">{rendered.text}</span>
                  <span className="block text-xs text-text-tertiary">{rendered.time}</span>
                </span>
                <span
                  className={cn(
                    "grid size-7 place-items-center",
                    actionClassNames[activity.action],
                  )}
                >
                  <ActivityIcon action={activity.action} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
