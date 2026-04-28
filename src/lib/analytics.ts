"use client";

import posthog from "posthog-js";

type EventProperties = Record<string, string | number | boolean | null | undefined>;

function canCapture(): boolean {
  return typeof window !== "undefined" && posthog.__loaded;
}

export function trackEvent(name: string, properties?: EventProperties): void {
  if (!canCapture()) {
    return;
  }

  posthog.capture(name, properties);
}

export function trackSignup(userId: string): void {
  trackEvent("signup", { userId });
}

export function trackTaskCreated(): void {
  trackEvent("task_created");
}

export function trackTaskCompleted(): void {
  trackEvent("task_completed");
}

export function trackEventCreated(properties: { syncToGoogle: boolean }): void {
  trackEvent("event_created", { syncToGoogle: properties.syncToGoogle });
}

export function trackQuickLinkAdded(): void {
  trackEvent("quick_link_added");
}

export function trackWorkspaceCreated(): void {
  trackEvent("workspace_created");
}

export function trackMemberInvited(): void {
  trackEvent("member_invited");
}

export function trackPWAInstalled(): void {
  trackEvent("pwa_installed");
}

export function trackGoogleCalendarConnected(): void {
  trackEvent("google_calendar_connected");
}

export function optOutAnalytics(): void {
  if (!canCapture()) {
    localStorage.setItem("teamboard.analyticsOptOut", "1");
    return;
  }

  posthog.opt_out_capturing();
  localStorage.setItem("teamboard.analyticsOptOut", "1");
}

export function optInAnalytics(): void {
  if (!canCapture()) {
    localStorage.removeItem("teamboard.analyticsOptOut");
    return;
  }

  posthog.opt_in_capturing();
  localStorage.removeItem("teamboard.analyticsOptOut");
}

export function isAnalyticsOptedOut(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    localStorage.getItem("teamboard.analyticsOptOut") === "1" || posthog.has_opted_out_capturing()
  );
}
