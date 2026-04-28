"use client";

type DashboardErrorProps = {
  error: Error;
};

export default function DashboardError({ error }: DashboardErrorProps): React.ReactNode {
  return (
    <div className="rounded-panel bg-bg-surface p-6">
      <h2 className="text-base font-semibold">대시보드를 불러오지 못했습니다</h2>
      <p className="mt-2 text-sm text-text-secondary">{error.message}</p>
    </div>
  );
}
