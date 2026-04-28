import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type CardVariant = "surface" | "sky" | "mint" | "coral" | "lavender";

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: "article" | "section" | "div";
  variant?: CardVariant;
};

const variantClassNames: Record<CardVariant, string> = {
  surface: "border border-border-default bg-bg-surface",
  sky: "bg-sky-bg text-sky-text",
  mint: "bg-mint-bg text-mint-text",
  coral: "bg-coral-bg text-coral-text",
  lavender: "bg-lavender-bg text-lavender-text",
};

export function Card({
  as: Component = "section",
  className,
  variant = "surface",
  ...props
}: CardProps): React.ReactNode {
  return (
    <Component
      className={cn("rounded-panel p-5 md:p-6", variantClassNames[variant], className)}
      {...props}
    />
  );
}
