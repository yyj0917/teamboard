# ARCHITECTURE.md — TeamBoard 기술 아키텍처

> 이 문서는 **"왜 이렇게 만들었는가"**를 기록한다. 코드만 봐서는 알 수 없는 의사결정의 근거.
> 새로운 패턴을 도입할 때는 여기에 먼저 합의를 추가하고 코드를 짠다.

---

## 1. 시스템 개요

```
┌────────────────────────────────────────────────────────────┐
│                       Browser (PWA)                         │
│  Next.js Client (RSC + Client Components)                   │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
┌────────────────────────▼────────────────────────────────────┐
│                  Vercel Edge / Node                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Next.js Server                                       │   │
│  │  - RSC (Server Components)                            │   │
│  │  - Server Actions (mutations)                         │   │
│  │  - Route Handlers (Google webhook, OAuth callback)    │   │
│  └──────────────────────────────────────────────────────┘   │
└──────┬──────────────────────────────────────────┬───────────┘
       │                                          │
       ▼                                          ▼
┌─────────────┐                         ┌──────────────────┐
│   NeonDB    │                         │  Google Calendar │
│ (Postgres)  │                         │      API         │
└─────────────┘                         └──────────────────┘
```

### 핵심 결정

| 결정      | 선택                  | 거부한 대안                  | 근거                                                                  |
| --------- | --------------------- | ---------------------------- | --------------------------------------------------------------------- |
| Framework | Next.js 15 App Router | Remix, SvelteKit             | RSC + Server Actions로 보일러플레이트 최소화. Vercel 배포 1-click.    |
| ORM       | Drizzle               | Prisma                       | 번들 사이즈 작음(중요: edge runtime), 타입 추론 강력, SQL-like 직관성 |
| DB        | Neon (Postgres)       | Supabase, PlanetScale, Turso | 서버리스 + 무료 티어 + Postgres (관계형 + JSONB)                      |
| Auth      | Auth.js v5            | Clerk, Lucia, Better Auth    | 무료, OAuth 다양, Drizzle adapter 공식 지원                           |
| Styling   | Tailwind v4           | CSS Modules, Stitches        | DESIGNS.md 토큰을 `@theme`로 직접 매핑 가능                           |
| 호스팅    | Vercel                | Cloudflare Workers, Railway  | Next.js 100% 호환, 무료 티어 충분                                     |

---

## 2. 폴더 구조 (전체)

```
teamboard/
├── .github/
│   └── workflows/
│       └── ci.yml                      # 타입체크, lint, 빌드
├── .vscode/
│   └── settings.json                   # Biome 권장 설정
├── public/
│   ├── icons/                          # PWA 아이콘 (192, 512)
│   ├── favicon.ico
│   └── manifest.json                   # PWA manifest
├── src/
│   ├── app/                            # ──────── Next.js App Router
│   │   ├── (auth)/                     # 인증 불필요 그룹
│   │   │   ├── login/page.tsx
│   │   │   └── layout.tsx
│   │   ├── (app)/                      # 인증 필수 그룹
│   │   │   ├── layout.tsx              # 사이드바, 하단 네비, auth 체크
│   │   │   ├── dashboard/
│   │   │   │   ├── page.tsx            # RSC, 메인 대시보드
│   │   │   │   ├── loading.tsx
│   │   │   │   └── error.tsx
│   │   │   ├── calendar/
│   │   │   │   └── page.tsx
│   │   │   ├── tasks/
│   │   │   │   └── page.tsx
│   │   │   └── settings/
│   │   │       ├── page.tsx
│   │   │       ├── connections/page.tsx  # Google 계정 연동
│   │   │       └── workspace/page.tsx
│   │   ├── api/                        # ──────── Route Handlers
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── google/
│   │   │   │   ├── webhook/route.ts    # Calendar push 알림
│   │   │   │   └── sync/route.ts       # 수동 동기화 트리거
│   │   │   └── og/route.ts             # quickLink favicon/og 추출
│   │   ├── layout.tsx                  # 루트 레이아웃
│   │   ├── globals.css                 # Tailwind v4 @theme
│   │   ├── not-found.tsx
│   │   └── error.tsx
│   ├── components/
│   │   ├── ui/                         # ──────── shadcn 스타일 primitive
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── popover.tsx
│   │   │   └── ...
│   │   ├── features/                   # ──────── 도메인 컴포넌트
│   │   │   ├── dashboard/
│   │   │   │   ├── StatCard.tsx
│   │   │   │   ├── StatsGrid.tsx
│   │   │   │   ├── UpcomingEvents.tsx
│   │   │   │   ├── TodayTasks.tsx
│   │   │   │   └── DashboardHeader.tsx
│   │   │   ├── calendar/
│   │   │   │   ├── MiniCalendar.tsx
│   │   │   │   ├── EventDot.tsx
│   │   │   │   └── EventDialog.tsx
│   │   │   ├── tasks/
│   │   │   │   ├── TaskRow.tsx
│   │   │   │   ├── TaskList.tsx
│   │   │   │   ├── TaskInput.tsx
│   │   │   │   └── TaskCheckbox.tsx
│   │   │   ├── quick-links/
│   │   │   │   ├── QuickLinkRow.tsx
│   │   │   │   ├── QuickLinkList.tsx
│   │   │   │   └── AddLinkDialog.tsx
│   │   │   └── activity/
│   │   │       └── ActivityFeed.tsx
│   │   └── layout/
│   │       ├── BottomNav.tsx
│   │       ├── TopBar.tsx
│   │       └── Sidebar.tsx
│   ├── db/
│   │   ├── schema.ts                   # 단일 파일 스키마
│   │   ├── index.ts                    # db client
│   │   ├── seed.ts
│   │   └── migrations/                 # drizzle-kit 생성
│   ├── lib/
│   │   ├── auth.ts                     # Auth.js 설정
│   │   ├── auth-helpers.ts             # 서버 컴포넌트용 헬퍼
│   │   ├── google/
│   │   │   ├── client.ts               # googleapis 인스턴스 팩토리
│   │   │   ├── calendar-sync.ts        # 양방향 동기화 로직
│   │   │   └── webhook.ts              # 변경 알림 처리
│   │   ├── validations/                # Zod 스키마
│   │   │   ├── tasks.ts
│   │   │   ├── events.ts
│   │   │   ├── quick-links.ts
│   │   │   └── workspace.ts
│   │   ├── utils.ts                    # cn(), formatDate() 등
│   │   ├── constants.ts
│   │   └── og-fetch.ts                 # URL → favicon, og:title 추출
│   ├── server/                         # 서버 전용 로직
│   │   ├── actions/                    # ──────── Server Actions
│   │   │   ├── tasks.ts
│   │   │   ├── events.ts
│   │   │   ├── quick-links.ts
│   │   │   └── workspace.ts
│   │   └── queries/                    # ──────── 서버 데이터 조회
│   │       ├── dashboard.ts
│   │       ├── tasks.ts
│   │       ├── events.ts
│   │       ├── quick-links.ts
│   │       └── activities.ts
│   ├── hooks/                          # 클라이언트 훅
│   │   ├── use-optimistic-tasks.ts
│   │   ├── use-toast.ts
│   │   └── use-media-query.ts
│   ├── providers/                      # 클라이언트 컨텍스트
│   │   ├── query-provider.tsx          # Tanstack Query
│   │   └── theme-provider.tsx
│   └── types/
│       └── index.ts                    # 도메인 외 공용 타입
├── tests/
│   ├── e2e/                            # Playwright
│   └── unit/                           # Vitest
├── drizzle.config.ts
├── next.config.ts
├── tailwind.config.ts                  # v4는 거의 비어있음 (CSS-first)
├── tsconfig.json
├── biome.json
├── package.json
├── pnpm-lock.yaml
├── .env.example
├── .gitignore
├── README.md
├── CLAUDE.md
├── PRD.md
├── ARCHITECTURE.md                     # 이 파일
├── SCHEMA.md
├── API.md
├── DESIGNS.md
└── ROADMAP.md
```

### 폴더 명명 규칙

- **`(group)`** = 라우트 그룹화 (URL에 영향 없음)
- **`features/`** vs **`ui/`**: ui는 도메인 무지성 primitive, features는 비즈니스 로직 포함
- **`server/queries/`** vs **`server/actions/`**: queries는 read, actions는 write (`'use server'` 디렉티브 유무)

---

## 3. 데이터 페칭 패턴

## Phase 3 PWA Runtime

PWA는 외부 라이브러리 없이 직접 관리한다.

- Manifest: `public/manifest.json`
- Service worker: `public/sw.js`
- 등록 컴포넌트: `src/components/pwa/PWARegister.tsx`
- 오프라인 fallback: `src/app/offline/page.tsx`

Service worker 전략:

- `/_next/static/*`, `/icons/*`: cache-first
- HTML navigation: network-first, 실패 시 `/offline`
- `/api/*`: network only

개발 모드에서는 HMR과 캐시 충돌을 피하기 위해 등록된 service worker를 unregister한다. 설치 가능 여부와 Lighthouse PWA 점수는 production build 또는 Vercel preview에서 확인한다.

## Phase 4 Workspace Permissions

현재 워크스페이스는 HTTP-only cookie `active-workspace-id`로 관리한다. 모든 RSC page, route handler, server action은 `getActiveWorkspace(userId)` 또는 명시적 `requireWorkspaceMember(userId, workspaceId)`로 멤버십을 확인해야 한다.

권한 매트릭스는 `src/lib/permissions.ts`에 함수로 둔다.

| 액션 | owner | admin | member |
|---|---:|---:|---:|
| 멤버 초대 | ✓ | ✓ | - |
| 멤버 역할 변경 | ✓ | - | - |
| 멤버 제거 | ✓ | member만 | - |
| 할 일 생성 | ✓ | ✓ | ✓ |
| 자기/담당 할 일 수정 | ✓ | ✓ | ✓ |
| 남의 할 일 수정 | ✓ | ✓ | - |
| 자기 할 일 삭제 | ✓ | ✓ | ✓ |
| 남의 할 일 삭제 | ✓ | ✓ | - |
| 자기 일정 수정/삭제 | ✓ | ✓ | ✓ |
| 남의 일정 수정/삭제 | ✓ | ✓ | - |
| 공유 링크 삭제 | ✓ | ✓ | 자기 것만 |

보안 체크리스트:

- 모든 Server Action 첫 단계에서 `requireAuth()`
- 모든 mutation 전 `workspaceId` 일치 확인
- 멤버십이 필요한 명시적 workspace action은 `requireWorkspaceMember()`
- 객체 수정/삭제는 `permissions.ts` 권한 함수 사용
- 객체 존재 여부 누설을 줄이기 위해 외부에는 `FORBIDDEN`/`NOT_FOUND`를 구체적으로 설명하지 않는다

### 3.1 의사결정 트리

```
요청이 들어오면:

  ┌─ 페이지 첫 진입에 필요한가?
  │     ├─ Y → RSC에서 server/queries 직접 호출 (await)
  │     └─ N → 다음으로
  │
  ├─ 폼 제출 또는 액션인가?
  │     ├─ Y → Server Action (server/actions)
  │     └─ N → 다음으로
  │
  ├─ 외부 webhook 또는 OAuth callback인가?
  │     ├─ Y → Route Handler (app/api/...)
  │     └─ N → 다음으로
  │
  ├─ 클라이언트에서 옵티미스틱 업데이트가 필요한가?
  │     ├─ Y → Tanstack Query + Server Action
  │     └─ N → 다음으로
  │
  └─ 그 외 → 사용자에게 명확화 요청
```

### 3.2 RSC 기반 페이지 (가장 흔한 패턴)

```tsx
// app/(app)/dashboard/page.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  getDashboardStats,
  getUpcomingEvents,
  getTodayTasks,
} from "@/server/queries/dashboard";
import { StatsGrid } from "@/components/features/dashboard/StatsGrid";
import { UpcomingEvents } from "@/components/features/dashboard/UpcomingEvents";
import { TodayTasks } from "@/components/features/dashboard/TodayTasks";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const workspaceId = session.user.activeWorkspaceId;

  // 병렬 페치
  const [stats, events, tasks] = await Promise.all([
    getDashboardStats(workspaceId),
    getUpcomingEvents(workspaceId),
    getTodayTasks(workspaceId, session.user.id),
  ]);

  return (
    <div className="space-y-4">
      <StatsGrid stats={stats} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <UpcomingEvents events={events} />
        <TodayTasks tasks={tasks} />
      </div>
    </div>
  );
}
```

### 3.3 Server Action 호출 (mutation)

```tsx
// components/features/tasks/TaskInput.tsx
"use client";

import { useTransition, useState } from "react";
import { createTask } from "@/server/actions/tasks";

export function TaskInput() {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");

  function handleSubmit() {
    if (!title.trim()) return;
    startTransition(async () => {
      const result = await createTask({ title });
      if (result.success) setTitle("");
    });
  }

  return (
    <input
      value={title}
      onChange={(e) => setTitle(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
      disabled={isPending}
      placeholder="새로운 할 일 추가하기..."
    />
  );
}
```

### 3.4 옵티미스틱 업데이트 (체크박스 토글)

```tsx
// components/features/tasks/TaskCheckbox.tsx
"use client";

import { useOptimistic, useTransition } from "react";
import { toggleTask } from "@/server/actions/tasks";

export function TaskCheckbox({ taskId, initialDone }: Props) {
  const [optimisticDone, setOptimisticDone] = useOptimistic(initialDone);
  const [, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      setOptimisticDone(!optimisticDone);
      await toggleTask(taskId);
    });
  }

  return <Checkbox checked={optimisticDone} onCheckedChange={handleToggle} />;
}
```

> **`useOptimistic`은 React 19 신규 훅.** form 제출이나 transition 안에서만 동작한다.

### 3.5 Tanstack Query 쓸 때 (드물게)

다음 경우에만 사용:

- 무한 스크롤
- 폴링이 필요한 경우 (활동 피드 — P2)
- 복잡한 클라이언트 캐시 무효화 패턴

```tsx
// providers/query-provider.tsx
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
```

---

## 4. 인증 (Auth.js v5)

### 4.1 설정 파일

`src/lib/auth.ts`:

```ts
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import { users, accounts, sessions, verificationTokens } from "@/db/schema";

export const { auth, handlers, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/calendar.events",
          ].join(" "),
          access_type: "offline", // refresh_token 받기 위해
          prompt: "consent", // 매번 동의 (토큰 갱신 안정성)
        },
      },
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      // 사용자의 활성 워크스페이스 ID를 세션에 주입
      const personalWs = await getPersonalWorkspace(user.id);
      return {
        ...session,
        user: {
          ...session.user,
          id: user.id,
          activeWorkspaceId: personalWs?.id,
        },
      };
    },
  },
  events: {
    async createUser({ user }) {
      // 가입 시 개인 워크스페이스 자동 생성
      await createPersonalWorkspace(user.id);
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "database" }, // JWT 대신 DB session
});
```

### 4.2 미들웨어 (선택적)

`middleware.ts`:

```ts
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const isAuthPage = req.nextUrl.pathname.startsWith("/login");

  if (!isLoggedIn && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
```

> **세션 전략은 'database'** — Calendar 토큰을 안전하게 다루기 위해 JWT보다 DB 방식 선호.

---

## 5. Google Calendar 통합

### 5.1 동기화 전략

**1) 초기 동기화 (가입 직후)**

- 사용자의 모든 캘린더 → 1차 캘린더만 import (다중 캘린더는 P3)
- 지난 30일~앞으로 90일 범위
- `events.source = 'google'`로 저장
- 응답 헤더의 `Sync Token` 저장

**2) 증분 동기화 (Push Notification)**

- Google Calendar의 [Watch API](https://developers.google.com/calendar/api/v3/reference/events/watch) 사용
- 변경 시 `/api/google/webhook`으로 알림
- 알림 받으면 저장된 Sync Token으로 변경분만 가져옴

**3) TeamBoard → Google (양방향)**

- Server Action에서 native event 생성/수정/삭제 시
- 같은 트랜잭션 내에서 Google API 호출
- 실패 시 native만 반영하고 로그 (P0~P1) → 재시도 큐 (P3)

### 5.2 토큰 갱신

```ts
// lib/google/client.ts
import { google } from "googleapis";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function getGoogleClient(userId: string) {
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  if (!account) throw new Error("Google account not connected");

  const oauth2 = new google.auth.OAuth2(
    process.env.AUTH_GOOGLE_ID,
    process.env.AUTH_GOOGLE_SECRET,
  );

  oauth2.setCredentials({
    access_token: account.access_token!,
    refresh_token: account.refresh_token!,
    expiry_date: account.expires_at ? account.expires_at * 1000 : undefined,
  });

  // 토큰이 갱신되면 DB에 저장
  oauth2.on("tokens", async (tokens) => {
    await db
      .update(accounts)
      .set({
        access_token: tokens.access_token,
        expires_at: tokens.expiry_date
          ? Math.floor(tokens.expiry_date / 1000)
          : undefined,
        ...(tokens.refresh_token
          ? { refresh_token: tokens.refresh_token }
          : {}),
      })
      .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")));
  });

  return google.calendar({ version: "v3", auth: oauth2 });
}
```

---

## 6. 캐싱 전략

### 6.1 4계층 캐시

```
┌─────────────────────────────────────────────────────┐
│  1. CDN 캐시 (Vercel Edge)                          │
│     - 정적 자산: 영구 캐시                           │
│     - public 페이지: 60s SWR                        │
├─────────────────────────────────────────────────────┤
│  2. Next.js Data Cache                              │
│     - fetch() 자동 캐싱                              │
│     - revalidatePath / revalidateTag로 무효화       │
├─────────────────────────────────────────────────────┤
│  3. React cache() — 요청 단위 메모이제이션            │
│     - 같은 RSC 요청 안에서 같은 쿼리 한 번만 실행    │
├─────────────────────────────────────────────────────┤
│  4. Tanstack Query (클라이언트)                      │
│     - 옵티미스틱 + 폴링 (선택적)                     │
└─────────────────────────────────────────────────────┘
```

### 6.2 무효화 규칙

| Action                                     | 무효화 대상                                                 |
| ------------------------------------------ | ----------------------------------------------------------- |
| `createTask` / `updateTask` / `deleteTask` | `revalidatePath('/dashboard'); revalidatePath('/tasks')`    |
| `toggleTask`                               | 같음                                                        |
| `createEvent` (Google 동기화 포함)         | `revalidatePath('/dashboard'); revalidatePath('/calendar')` |
| `createQuickLink`                          | `revalidatePath('/dashboard')`                              |
| Google webhook 도착                        | `revalidateTag('events:${workspaceId}')`                    |

### 6.3 React cache 활용

```ts
// server/queries/dashboard.ts
import { cache } from "react";

export const getDashboardStats = cache(async (workspaceId: string) => {
  // ... db 쿼리
});
```

같은 페이지 렌더 안에서 다른 컴포넌트가 또 호출해도 한 번만 실행된다.

---

## 7. 에러 처리

### 7.1 계층별 에러 응답

| 계층          | 패턴                                            |
| ------------- | ----------------------------------------------- |
| Server Action | `{ success: false, error: 'CODE' }` 객체 반환   |
| Route Handler | `Response.json({ error }, { status: 4xx/5xx })` |
| RSC           | throw → `error.tsx` 처리                        |
| Client        | `try/catch` + toast                             |

### 7.2 에러 코드 표준

```ts
// lib/errors.ts
export const ErrorCode = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  INVALID_INPUT: "INVALID_INPUT",
  RATE_LIMITED: "RATE_LIMITED",
  GOOGLE_SYNC_FAILED: "GOOGLE_SYNC_FAILED",
  INTERNAL: "INTERNAL",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
```

### 7.3 error.tsx 파일

```tsx
// app/(app)/dashboard/error.tsx
"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="...">
      <h2>문제가 발생했어요</h2>
      <p>{error.message}</p>
      <button onClick={reset}>다시 시도</button>
    </div>
  );
}
```

---

## 8. 성능 최적화 체크리스트

### 8.1 빌드 시 확인

- [ ] `next build` 출력에서 각 라우트의 First Load JS < 200KB
- [ ] 모든 라우트가 ✓ Static 또는 ƒ Dynamic으로 마크되어 있고 의도와 일치
- [ ] `'use client'` 컴포넌트의 비중이 30% 이하

### 8.2 런타임 측정

- Vercel Analytics + Web Vitals
- Vercel Speed Insights 켜기
- Production에서 Chrome DevTools Performance로 LCP 측정

### 8.3 흔한 안티패턴

- ❌ RSC 안에서 `cookies()`/`headers()` 호출 (dynamic 강제됨)
- ❌ 큰 라이브러리를 RSC에서 import (모든 곳에서 import 안 되도록 dynamic)
- ❌ `images: { domains: ['*'] }` (성능 + 보안)
- ❌ `_app.tsx`/Pages Router 흔적

---

## 9. 보안

### 9.1 인증/인가

- 모든 Server Action 첫 줄에서 `auth()` 체크
- Workspace 멤버십 확인 (다른 워크스페이스 데이터 접근 차단)

```ts
async function requireWorkspaceMember(userId: string, workspaceId: string) {
  const [member] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.userId, userId),
        eq(workspaceMembers.workspaceId, workspaceId),
      ),
    )
    .limit(1);
  if (!member) throw new Error("FORBIDDEN");
  return member;
}
```

### 9.2 입력 검증

- 모든 외부 입력은 Zod로 파싱
- URL 입력은 `z.string().url()` + 도메인 화이트리스트 (XSS 방지)
- HTML 출력 시 `dangerouslySetInnerHTML` 절대 금지 (DOMPurify 통과 필수)

### 9.3 환경 변수

- 클라이언트 노출 변수는 `NEXT_PUBLIC_` 접두사 명시
- 시크릿(token, secret 포함 변수)이 클라이언트 번들에 들어갔는지 빌드 후 체크

### 9.4 Rate Limiting (P2)

`@upstash/ratelimit` + Vercel KV

- 로그인 시도: 5회/분/IP
- Server Action: 100회/분/사용자

---

## 10. PWA

### 10.1 manifest.json

```json
{
  "name": "TeamBoard",
  "short_name": "TeamBoard",
  "description": "팀이 매일 아침 처음 여는 한 페이지",
  "start_url": "/dashboard",
  "display": "standalone",
  "background_color": "#F7F8FA",
  "theme_color": "#7B6FF0",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### 10.2 Service Worker

`next-pwa`보다 직접 작성을 선호 (Workbox는 오버킬). 최소 SW:

- 정적 자산 캐싱 (`/_next/static/*`)
- 네트워크 우선, 실패 시 캐시 (`/dashboard` 등)

`public/sw.js`에 직접 작성, layout.tsx에서 등록.

---

## 11. 배포 파이프라인

### 11.1 환경 분리

| 환경       | 브랜치    | URL            | DB              |
| ---------- | --------- | -------------- | --------------- |
| Production | `main`    | teamboard.app  | Neon main       |
| Preview    | PR 브랜치 | `*.vercel.app` | Neon branch     |
| Local      | —         | localhost:3000 | Neon dev branch |

### 11.2 배포 흐름

```
1. PR 생성
   → CI: typecheck, lint, test
   → Vercel: preview 배포
   → Neon: 자동 DB 브랜치 생성 (preview 환경에 연결)

2. PR merge to main
   → Vercel: production 배포
   → 마이그레이션 실행 (별도 step)
   → 헬스체크
```

### 11.3 GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI
on: [pull_request, push]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm lint
      - run: pnpm test
      - run: pnpm build
```

---

## 12. 확장 시나리오

### 12.1 사용자 1만 명 이상

- DB connection pool 모니터링 (Neon 무료 티어 100 connection)
- 리포트 페이지가 무거워지면 → 별도 분석 DB로 ETL
- 활동 피드가 너무 길어지면 → 30일 이상 된 데이터 archive 테이블로 이동

### 12.2 모바일 앱 필요해지면

- React Native or Expo로 별도 앱
- 동일한 Server Action을 호출하기 어려우므로 `app/api/v1/*` REST 또는 tRPC 추가

### 12.3 실시간 기능 필요해지면

- 단순 알림: Server-Sent Events (Vercel은 어렵지만 가능)
- 동시 편집: Liveblocks 또는 Supabase Realtime 도입

이런 변화는 **모두 PRD 갱신 후** 진행한다.

---

## 13. Phase 5 Launch Surface

### 13.1 Public Routes

공개 라우트는 App Router 그룹 `(public)`에 둔다.

- `/`: 로그인하지 않은 사용자를 위한 랜딩 페이지. `auth()`가 세션을 감지하면 `/dashboard`로 리다이렉트한다.
- `/privacy`: 개인정보처리방침. Google OAuth 동의 화면에 등록 가능한 공개 URL이다.
- `/terms`: 이용약관. 데이터 export와 베타 면책을 명시한다.

### 13.2 Account Data Controls

`src/server/actions/account.ts`가 계정 데이터 제어를 담당한다.

- export: 본인 프로필, 멤버십, owned workspace, 본인이 생성한 tasks/events/quickLinks, 본인 활동 로그를 JSON으로 반환
- delete: 이메일 확인 후 본인이 만든 domain row를 먼저 삭제하고, sync token/membership/session/account/user를 삭제

삭제 후 세션 쿠키는 클라이언트의 `signOut({ callbackUrl: "/" })`로 정리한다. JWT 세션 전략이라 DB row 삭제만으로는 브라우저 쿠키가 즉시 사라지지 않기 때문이다.

### 13.3 Analytics

전역 layout에는 Vercel Analytics, Speed Insights, PostHog provider만 배치한다. 이벤트 capture는 성공한 클라이언트 액션에서만 호출한다.

- 페이지뷰/Web Vitals: Vercel
- 제품 이벤트: PostHog
- opt-out: `localStorage.teamboard.analyticsOptOut` + `posthog.opt_out_capturing()`
