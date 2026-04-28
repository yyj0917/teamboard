"use client";

import { useEffect } from "react";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
}

function focusTask(offset: number): void {
  const rows = [...document.querySelectorAll<HTMLElement>("[data-task-row]")];
  if (rows.length === 0) {
    return;
  }

  const currentIndex = rows.indexOf(document.activeElement as HTMLElement);
  const nextIndex = currentIndex === -1 ? 0 : (currentIndex + offset + rows.length) % rows.length;
  rows[nextIndex]?.focus();
}

export function GlobalShortcuts(): React.ReactNode {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isTypingTarget(event.target)) {
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>("[data-task-input]")?.focus();
      } else if (event.key.toLowerCase() === "j") {
        event.preventDefault();
        focusTask(1);
      } else if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        focusTask(-1);
      } else if (event.key.toLowerCase() === "x") {
        document.querySelector<HTMLInputElement>("[data-task-row]:focus")?.click();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return null;
}
