import { CalendarDays, CheckCircle2 } from "lucide-react";
import { redirect } from "next/navigation";
import { SyncCalendarButton } from "@/components/features/calendar/SyncCalendarButton";
import { auth, signIn } from "@/lib/auth";
import { hasImportedCalendar, importInitialEvents } from "@/lib/google/calendar-import";
import { getGoogleCalendarConnection } from "@/lib/google/client";

type ConnectionsPageProps = {
  searchParams: Promise<{ imported?: string }>;
};

export default async function ConnectionsPage({
  searchParams,
}: ConnectionsPageProps): Promise<React.ReactNode> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const params = await searchParams;
  const connection = await getGoogleCalendarConnection(session.user.id);
  const alreadyImported = await hasImportedCalendar(session.user.id);
  let importMessage: string | null = null;

  if (params.imported === "1" && connection.hasCalendarScope && !alreadyImported) {
    const result = await importInitialEvents(session.user.id);
    importMessage = `${result.imported}개 일정을 가져왔습니다.`;
  }

  return (
    <div className="grid gap-4">
      <section className="rounded-panel bg-bg-surface p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="grid size-10 place-items-center rounded-[12px] bg-sky-bg text-sky-accent">
              <CalendarDays className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-semibold">Google Calendar</h1>
              <p className="mt-1 text-sm text-text-secondary">
                Google Calendar 일정을 TeamBoard로 가져오고, TeamBoard 일정도 Google에 반영합니다.
              </p>
              {connection.hasCalendarScope ? (
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-mint-text">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  연동됨
                </p>
              ) : (
                <p className="mt-3 text-sm text-text-secondary">
                  캘린더 권한을 부여하면 첫 동기화를 시작합니다.
                </p>
              )}
              {importMessage ? (
                <p className="mt-2 text-xs text-text-secondary">{importMessage}</p>
              ) : null}
            </div>
          </div>
          {connection.hasCalendarScope ? (
            <SyncCalendarButton />
          ) : (
            <form
              action={async () => {
                "use server";
                await signIn("google", {
                  redirectTo: "/settings/connections?imported=1",
                });
              }}
            >
              <button
                className="rounded-[10px] bg-pill-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-pill-blue-deep"
                type="submit"
              >
                캘린더 권한 부여
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
