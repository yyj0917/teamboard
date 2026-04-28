import { ArrowRight, Calendar, CheckCircle2, Monitor, RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "TeamBoard - 팀이 매일 아침 처음 여는 한 페이지",
  description: "Google Calendar와 통합된 PWA 팀 업무 대시보드. 도구 분산을 끝냅니다.",
  openGraph: {
    title: "TeamBoard - 팀이 매일 아침 처음 여는 한 페이지",
    description: "Google Calendar와 통합된 PWA 팀 업무 대시보드. 도구 분산을 끝냅니다.",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "TeamBoard dashboard preview" },
    ],
    locale: "ko_KR",
  },
  twitter: {
    card: "summary_large_image",
    title: "TeamBoard - 팀이 매일 아침 처음 여는 한 페이지",
    description: "Google Calendar와 통합된 PWA 팀 업무 대시보드. 도구 분산을 끝냅니다.",
    images: ["/og-image.png"],
  },
};

const previewTasks = [
  { title: "PRD 초안 정리", time: "09:00", done: true },
  { title: "홈화면 와이어프레임", time: "13:00", done: false },
  { title: "팀 회고 노트 작성", time: "17:00", done: false },
];

const features = [
  {
    icon: Calendar,
    title: "한 화면에 다",
    description: "오늘 일정, 할 일, 자주 쓰는 링크. 스크롤 없이 한 화면.",
    className: "bg-sky-bg text-sky-text",
  },
  {
    icon: RefreshCw,
    title: "양방향 Google 동기화",
    description: "TeamBoard에서 만든 일정도 Google에 즉시. 둘 중 하나만 써도 OK.",
    className: "bg-mint-bg text-mint-text",
  },
  {
    icon: Monitor,
    title: "데스크톱 위젯",
    description: "PWA로 설치하면 진짜 앱처럼. 시작 시 자동 실행.",
    className: "bg-lavender-bg text-lavender-text",
  },
];

export default async function HomePage(): Promise<React.ReactNode> {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-dvh bg-bg-page text-text-primary">
      <section className="mx-auto grid min-h-[72dvh] max-w-7xl items-center gap-10 px-5 py-10 md:grid-cols-[1.05fr_0.95fr] md:px-8 lg:px-10">
        <div className="max-w-3xl">
          <Link
            className="inline-flex items-center gap-2 rounded-full bg-bg-surface px-3 py-1.5 text-xs font-semibold text-pill-blue shadow-sm"
            href="/login"
          >
            베타 공개 중
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <h1 className="mt-6 max-w-2xl text-5xl font-medium leading-tight tracking-normal text-text-primary md:text-6xl">
            팀이 매일 아침
            <br />
            처음 여는 한 페이지
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-text-secondary">
            Google Calendar와 통합된 PWA 팀 업무 대시보드. 도구 분산을 끝냅니다.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex h-12 items-center justify-center rounded-[12px] bg-brand-purple-from px-6 text-sm font-semibold text-brand-purple-text transition-colors hover:bg-brand-purple-to"
              href="/login"
            >
              Google로 시작하기
            </Link>
            <a
              className="inline-flex h-12 items-center justify-center rounded-[12px] bg-bg-surface px-6 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-subtle"
              href="#features"
            >
              데모 보기
            </a>
          </div>
          <p className="mt-3 text-sm text-text-tertiary">신용카드 불필요 · 30초 가입</p>
        </div>

        <div className="hidden md:block">
          <div className="rounded-page bg-bg-surface p-4 shadow-lg">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-card bg-sky-bg p-4">
                <p className="text-xs font-semibold text-sky-text">오늘 회의</p>
                <p className="mt-4 text-3xl font-semibold text-text-primary">2</p>
                <p className="mt-1 text-xs text-sky-text">10:30, 14:00</p>
              </div>
              <div className="rounded-card bg-mint-bg p-4">
                <p className="text-xs font-semibold text-mint-text">할 일</p>
                <p className="mt-4 text-3xl font-semibold text-text-primary">5</p>
                <p className="mt-1 text-xs text-mint-text">진행 중 3개</p>
              </div>
              <div className="rounded-card bg-coral-bg p-4">
                <p className="text-xs font-semibold text-coral-text">마감 임박</p>
                <p className="mt-4 text-3xl font-semibold text-text-primary">1</p>
                <p className="mt-1 text-xs text-coral-text">오늘 18:00</p>
              </div>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-card border border-border-subtle p-4">
                <p className="text-sm font-semibold">다음 일정</p>
                <div className="mt-4 space-y-3">
                  {["10:30 AM 팀 미팅", "02:00 PM 디자인 리뷰", "04:30 PM 1:1 체크인"].map(
                    (item) => (
                      <div className="flex items-center gap-3" key={item}>
                        <span className="rounded-[8px] bg-pill-blue px-3 py-2 text-xs font-semibold text-brand-purple-text">
                          {item.slice(0, 8)}
                        </span>
                        <span className="text-sm font-medium">{item.slice(9)}</span>
                      </div>
                    ),
                  )}
                </div>
              </div>
              <div className="rounded-card border border-border-subtle p-4">
                <p className="text-sm font-semibold">오늘의 할 일</p>
                <div className="mt-4 space-y-3">
                  {previewTasks.map((task) => (
                    <div
                      className="grid grid-cols-[auto_1fr_auto] items-center gap-2"
                      key={task.title}
                    >
                      <span className="grid size-5 place-items-center rounded-[6px] border border-border-default bg-bg-surface">
                        {task.done ? (
                          <CheckCircle2 className="size-4 text-mint-accent" aria-hidden="true" />
                        ) : null}
                      </span>
                      <span
                        className={
                          task.done ? "text-sm text-text-tertiary line-through" : "text-sm"
                        }
                      >
                        {task.title}
                      </span>
                      <span
                        className={
                          task.time === "13:00"
                            ? "text-xs text-urgent"
                            : "text-xs text-text-tertiary"
                        }
                      >
                        {task.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-10 md:px-8 lg:px-10" id="features">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <article className="rounded-panel bg-bg-surface p-5" key={feature.title}>
              <span
                className={`grid size-10 place-items-center rounded-[12px] ${feature.className}`}
              >
                <feature.icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-border-subtle bg-bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm text-text-tertiary md:flex-row md:items-center md:justify-between md:px-8 lg:px-10">
          <p>
            <span className="font-semibold text-text-primary">TeamBoard</span> · 팀이 매일 아침 처음
            여는 한 페이지
          </p>
          <nav className="flex gap-4">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="https://github.com" rel="noreferrer" target="_blank">
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
