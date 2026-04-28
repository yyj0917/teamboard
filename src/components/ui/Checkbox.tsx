"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  checked: boolean;
};

export function Checkbox({ checked, className, ...props }: CheckboxProps): React.ReactNode {
  return (
    <input
      checked={checked}
      className={cn(
        "size-[18px] shrink-0 appearance-none rounded-[6px] border transition-all duration-150 checked:border-mint-accent checked:bg-mint-accent",
        checked
          ? "scale-100 border-mint-accent bg-mint-accent"
          : "border-border-default bg-bg-surface hover:border-mint-accent",
        className,
      )}
      readOnly
      type="checkbox"
      {...props}
    />
  );
}
