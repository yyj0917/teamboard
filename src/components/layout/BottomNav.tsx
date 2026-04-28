"use client";

import { BarChart3, CalendarDays, CheckCircle2, Home, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "홈", icon: Home, active: "bg-sky-bg text-sky-text" },
  { href: "/calendar", label: "캘린더", icon: CalendarDays, active: "bg-coral-bg text-coral-text" },
  { href: "/tasks", label: "할 일", icon: CheckCircle2, active: "bg-mint-bg text-mint-text" },
  { href: "/team", label: "팀원", icon: Users, active: "bg-lavender-bg text-lavender-text" },
  { href: "/reports", label: "리포트", icon: BarChart3, active: "bg-sky-bg text-sky-text" },
  { href: "/settings", label: "설정", icon: Settings, active: "bg-bg-subtle text-text-primary" },
];

export function BottomNav(): React.ReactNode {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-3 bottom-3 z-40 rounded-panel border border-border-default bg-bg-surface p-2 md:static">
      <ul className="grid grid-cols-6 gap-1">
        {items.map((item) => (
          <li key={`${item.href}-${item.label}`}>
            <Link
              className={cn(
                "flex flex-col items-center gap-1 rounded-card px-2 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-subtle",
                pathname === item.href && item.active,
              )}
              href={item.href}
            >
              <item.icon className="size-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
