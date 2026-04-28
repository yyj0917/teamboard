import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps): React.ReactNode {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-[10px] border border-border-default bg-bg-surface px-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-tertiary focus:border-pill-blue disabled:cursor-not-allowed disabled:bg-bg-subtle disabled:text-text-tertiary",
        className,
      )}
      {...props}
    />
  );
}
