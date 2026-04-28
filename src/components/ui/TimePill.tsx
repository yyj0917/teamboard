import { cn } from "@/lib/utils";

type TimePillVariant = "default" | "deep" | "mint" | "coral";

type TimePillProps = {
  time: string;
  variant?: TimePillVariant;
  className?: string;
};

const variantClassNames: Record<TimePillVariant, string> = {
  default: "bg-pill-blue",
  deep: "bg-pill-blue-deep",
  mint: "bg-mint-accent",
  coral: "bg-coral-accent",
};

export function TimePill({ time, variant = "default", className }: TimePillProps): React.ReactNode {
  return (
    <span
      className={cn(
        "inline-flex min-w-[86px] justify-center rounded-[6px] px-3.5 py-2.5 text-xs font-medium leading-4 text-white",
        variantClassNames[variant],
        className,
      )}
    >
      {time}
    </span>
  );
}
