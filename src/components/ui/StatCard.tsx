import type { LucideIcon } from "lucide-react";

type StatCardVariant = "sky" | "mint" | "coral" | "lavender";

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  unit: string;
  value: number;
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
  variant,
}: StatCardProps): React.ReactNode {
  return (
    <article className={`rounded-card p-4 ${variantClassNames[variant]}`}>
      <div className="flex items-center gap-2 text-xs font-medium">
        <span className="grid size-7 place-items-center rounded-[8px] bg-white/45">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </div>
      <p className="mt-5 flex items-baseline gap-1">
        <span className="text-[32px] font-semibold leading-9">{value.toLocaleString("ko-KR")}</span>
        <span className="text-sm font-normal">{unit}</span>
      </p>
    </article>
  );
}
