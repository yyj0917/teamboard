import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatCardVariant = "sky" | "mint" | "coral" | "lavender";

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  unit: string;
  value: number;
  hint?: string;
  variant: StatCardVariant;
};

const variantClassNames: Record<StatCardVariant, string> = {
  sky: "bg-sky-bg text-sky-text",
  mint: "bg-mint-bg text-mint-text",
  coral: "bg-coral-bg text-coral-text",
  lavender: "bg-lavender-bg text-lavender-text",
};

export function StatCard({
  icon: Icon,
  label,
  unit,
  value,
  hint,
  variant,
}: StatCardProps): React.ReactNode {
  return (
    <article className={cn("rounded-card p-4", variantClassNames[variant])}>
      <div className="flex items-center gap-2 text-xs font-medium leading-4">
        <span className="grid size-7 place-items-center rounded-[8px] bg-white/45">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span>{label}</span>
      </div>
      <p className="mt-5 flex items-baseline gap-1">
        <span className="text-[32px] font-semibold leading-9">{value.toLocaleString("ko-KR")}</span>
        <span className="text-sm font-normal">{unit}</span>
      </p>
      {hint ? <p className="mt-1 text-xs font-normal leading-4 opacity-90">{hint}</p> : null}
    </article>
  );
}
