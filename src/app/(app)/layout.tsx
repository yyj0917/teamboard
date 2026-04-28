import { redirect } from "next/navigation";
import { CommandPalette } from "@/components/CommandPalette";
import { GlobalShortcuts } from "@/components/GlobalShortcuts";
import { BottomNav } from "@/components/layout/BottomNav";
import { TopBar } from "@/components/layout/TopBar";
import { auth } from "@/lib/auth";
import { NotificationProvider } from "@/providers/notification-provider";
import { PostHogIdentify } from "@/providers/posthog-provider";

type AppLayoutProps = {
  children: React.ReactNode;
};

export default async function AppLayout({ children }: AppLayoutProps): Promise<React.ReactNode> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <div className="min-h-dvh bg-bg-page p-4 pb-28 text-text-primary md:p-6">
      <div className="mx-auto flex min-h-[calc(100dvh-32px)] max-w-7xl flex-col gap-4 md:min-h-[calc(100dvh-48px)]">
        <TopBar />
        <main className="flex-1">{children}</main>
        <BottomNav />
        <CommandPalette />
        <GlobalShortcuts />
        <NotificationProvider />
        <PostHogIdentify userId={session.user.id} />
      </div>
    </div>
  );
}
