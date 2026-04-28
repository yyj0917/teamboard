import { redirect } from "next/navigation";
import { ActivityFeed } from "@/components/features/activity/ActivityFeed";
import { auth } from "@/lib/auth";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { getActivityFeed } from "@/server/queries/activities";

export default async function ActivitiesPage(): Promise<React.ReactNode> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const active = await getActiveWorkspace(session.user.id);
  if (!active) {
    return <div className="rounded-panel bg-bg-surface p-6">워크스페이스가 필요합니다.</div>;
  }

  const activities = await getActivityFeed(active.workspace.id, { limit: 30 });

  return <ActivityFeed activities={activities} />;
}
