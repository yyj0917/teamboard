"use client";

import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useEffect } from "react";

type PostHogProviderProps = {
  children: React.ReactNode;
};

export function PostHogProvider({ children }: PostHogProviderProps): React.ReactNode {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || posthog.__loaded) {
      return;
    }

    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com",
      capture_pageview: true,
      capture_pageleave: true,
      persistence: "localStorage+cookie",
      loaded: (client) => {
        if (localStorage.getItem("teamboard.analyticsOptOut") === "1") {
          client.opt_out_capturing();
        }
      },
    });

    window.addEventListener("error", (event) => {
      posthog.capture("client_error", {
        message: event.message,
        source: event.filename,
      });
    });
  }, []);

  return <PHProvider client={posthog}>{children}</PHProvider>;
}

type PostHogIdentifyProps = {
  userId: string;
};

export function PostHogIdentify({ userId }: PostHogIdentifyProps): React.ReactNode {
  useEffect(() => {
    if (posthog.__loaded) {
      posthog.identify(userId);
    }
  }, [userId]);

  return null;
}
