"use client";

import { Command } from "cmdk";
import { CalendarPlus, CheckSquare, ExternalLink, LinkIcon, RefreshCw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import type { SearchResult } from "@/server/queries/search";

type SearchResponse = {
  data?: SearchResult[];
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
}

export function CommandPalette(): React.ReactNode {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
        return;
      }

      if (event.key === "/" && !isTypingTarget(event.target)) {
        event.preventDefault();
        setOpen(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(async () => {
      if (!query.trim()) {
        setResults([]);
        return;
      }

      const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      if (!response.ok) {
        setResults([]);
        return;
      }

      const body = (await response.json()) as SearchResponse;
      setResults(body.data ?? []);
    }, 180);

    return () => window.clearTimeout(timeoutId);
  }, [query]);

  function selectResult(result: SearchResult): void {
    setOpen(false);
    if (result.type === "quick_link") {
      window.open(result.href, "_blank", "noopener,noreferrer");
      return;
    }

    router.push(result.href);
  }

  function syncCalendar(): void {
    startTransition(async () => {
      const response = await fetch("/api/google/sync", { method: "POST" });
      if (response.ok) {
        toast.success("Google Calendar 동기화가 완료됐어요.");
        router.refresh();
      } else {
        toast.error("Google 동기화에 실패했어요.");
      }
    });
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 p-4 pt-[12vh]">
      <button
        aria-label="커맨드 팔레트 닫기"
        className="absolute inset-0 bg-text-primary/30"
        onClick={() => setOpen(false)}
        type="button"
      />
      <Command className="relative mx-auto max-w-xl overflow-hidden rounded-panel border border-border-default bg-bg-surface">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
          <Search className="size-4 text-text-tertiary" aria-hidden="true" />
          <Command.Input
            autoFocus
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-tertiary"
            onValueChange={setQuery}
            placeholder="할 일, 일정, 링크 검색..."
            value={query}
          />
        </div>
        <Command.List className="max-h-[420px] overflow-y-auto p-2">
          <Command.Empty className="px-3 py-8 text-center text-sm text-text-secondary">
            검색 결과가 없어요.
          </Command.Empty>
          <Command.Group heading="빠른 실행" className="text-xs text-text-tertiary">
            <Command.Item
              className="flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-text-primary aria-selected:bg-bg-subtle"
              onSelect={() => {
                setOpen(false);
                router.push("/dashboard");
                requestAnimationFrame(() =>
                  document.querySelector<HTMLInputElement>("[data-task-input]")?.focus(),
                );
              }}
            >
              <CheckSquare className="size-4 text-mint-accent" aria-hidden="true" />새 할 일 추가
            </Command.Item>
            <Command.Item
              className="flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-text-primary aria-selected:bg-bg-subtle"
              onSelect={() => {
                setOpen(false);
                router.push("/calendar");
              }}
            >
              <CalendarPlus className="size-4 text-sky-accent" aria-hidden="true" />새 일정 추가
            </Command.Item>
            <Command.Item
              className="flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-text-primary aria-selected:bg-bg-subtle"
              disabled={isPending}
              onSelect={syncCalendar}
            >
              <RefreshCw className="size-4 text-lavender-accent" aria-hidden="true" />
              지금 동기화
            </Command.Item>
          </Command.Group>
          {results.length > 0 ? (
            <Command.Group heading="검색 결과" className="text-xs text-text-tertiary">
              {results.map((result) => (
                <Command.Item
                  className="flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-text-primary aria-selected:bg-bg-subtle"
                  key={`${result.type}-${result.id}`}
                  onSelect={() => selectResult(result)}
                >
                  {result.type === "quick_link" ? (
                    <ExternalLink className="size-4 text-lavender-accent" aria-hidden="true" />
                  ) : result.type === "event" ? (
                    <CalendarPlus className="size-4 text-sky-accent" aria-hidden="true" />
                  ) : (
                    <LinkIcon className="size-4 text-mint-accent" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{result.title}</span>
                    <span className="block truncate text-xs text-text-secondary">
                      {result.subtitle}
                    </span>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          ) : null}
        </Command.List>
      </Command>
    </div>
  );
}
