"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { type ThemeMode, useTheme } from "@/providers/theme-provider";

const options: Array<{ value: ThemeMode; label: string; icon: typeof Monitor }> = [
  { value: "system", label: "시스템", icon: Monitor },
  { value: "light", label: "라이트", icon: Sun },
  { value: "dark", label: "다크", icon: Moon },
];

export function ThemeSelector(): React.ReactNode {
  const { theme, setTheme } = useTheme();

  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;
        return (
          <button
            className={cn(
              "flex items-center justify-center gap-2 rounded-[10px] border border-border-default px-3 py-2 text-sm font-medium transition-colors hover:bg-bg-subtle",
              active && "border-pill-blue bg-sky-bg text-sky-text",
            )}
            key={option.value}
            onClick={() => setTheme(option.value)}
            type="button"
          >
            <Icon className="size-4" aria-hidden="true" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
