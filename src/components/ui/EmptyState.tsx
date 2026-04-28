import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps): React.ReactNode {
  return (
    <div className={cn("grid min-h-[156px] place-items-center text-center", className)}>
      <div>
        <div className="mx-auto grid size-[52px] place-items-center rounded-[14px] bg-bg-subtle text-text-tertiary">
          {icon}
        </div>
        <p className="mt-3 text-sm font-medium text-text-primary">{title}</p>
        <p className="mt-1 text-xs text-text-secondary">{description}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}
