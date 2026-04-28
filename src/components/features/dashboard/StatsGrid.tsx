import { CalendarDays, CheckCircle2, Flag, Trophy } from "lucide-react";
import { StatCard } from "@/components/features/dashboard/StatCard";
import type { DashboardStats } from "@/server/queries/dashboard";

type StatsGridProps = {
  stats: DashboardStats;
};

export function StatsGrid({ stats }: StatsGridProps): React.ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard
        icon={CalendarDays}
        label="오늘 일정"
        unit="건"
        value={stats.todayEvents}
        variant="sky"
      />
      <StatCard
        icon={CheckCircle2}
        label="할 일"
        unit="개"
        value={stats.openTasks}
        variant="mint"
      />
      <StatCard icon={Flag} label="마감 임박" unit="건" value={stats.urgentTasks} variant="coral" />
      <StatCard
        icon={Trophy}
        label="이번 주 완료"
        unit="개"
        value={stats.completedThisWeek}
        variant="lavender"
      />
    </div>
  );
}
