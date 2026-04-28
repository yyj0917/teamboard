import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps): React.ReactNode {
  return <div className={cn("animate-pulse rounded-card bg-bg-subtle", className)} {...props} />;
}
