import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { AnalyticsOptOut } from "@/components/settings/AnalyticsOptOut";
import { DataControls } from "@/components/settings/DataControls";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { ShortcutGuide } from "@/components/settings/ShortcutGuide";
import { ThemeSelector } from "@/components/settings/ThemeSelector";
import { auth } from "@/lib/auth";

export default async function SettingsPage(): Promise<React.ReactNode> {
  const session = await auth();
  const email = session?.user?.email ?? "";

  return (
    <div className="grid gap-4">
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h1 className="text-base font-semibold">설정</h1>
        <a
          className="mt-4 inline-flex rounded-[10px] bg-bg-subtle px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border-default"
          href="/settings/connections"
        >
          Google Calendar 연동
        </a>
        <a
          className="ml-2 mt-4 inline-flex rounded-[10px] bg-bg-subtle px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border-default"
          href="/settings/workspace"
        >
          워크스페이스 관리
        </a>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h2 className="text-base font-semibold">데스크톱 앱</h2>
        <p className="mt-1 text-sm text-text-secondary">
          설치하면 독립 창에서 TeamBoard를 열고, 오프라인에서도 캐시된 화면을 볼 수 있습니다.
        </p>
        <div className="mt-4">
          <InstallPrompt />
        </div>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h2 className="text-base font-semibold">테마</h2>
        <div className="mt-4">
          <ThemeSelector />
        </div>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h2 className="text-base font-semibold">알림</h2>
        <div className="mt-4">
          <NotificationSettings />
        </div>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h2 className="text-base font-semibold">분석</h2>
        <div className="mt-4">
          <AnalyticsOptOut />
        </div>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h2 className="text-base font-semibold">키보드 단축키</h2>
        <div className="mt-4">
          <ShortcutGuide />
        </div>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <h2 className="text-base font-semibold">내 데이터</h2>
        <div className="mt-4">
          <DataControls email={email} />
        </div>
      </section>
      <section className="rounded-panel bg-bg-surface p-5 text-sm text-text-secondary md:p-6">
        <h2 className="text-base font-semibold text-text-primary">법적 문서</h2>
        <div className="mt-3 flex gap-4">
          <a className="font-medium text-pill-blue" href="/privacy">
            Privacy
          </a>
          <a className="font-medium text-pill-blue" href="/terms">
            Terms
          </a>
        </div>
      </section>
    </div>
  );
}
