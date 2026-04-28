# API.md — TeamBoard API 명세

> **Server Actions** (mutations) + **Route Handlers** (외부 통신 + OAuth) + **Validation Schemas** (Zod).
> 이 파일의 코드는 그대로 `src/server/actions`, `src/app/api`, `src/lib/validations`에 들어갈 수 있다.

---

## 1. API 표면 한눈에 보기

```
┌──────────────────────────────────────────────────────────────┐
│  Server Actions (RSC/Client Component → Server)               │
├──────────────────────────────────────────────────────────────┤
│  tasks.ts                                                     │
│    createTask, updateTask, toggleTask, deleteTask, reorderTasks│
│  events.ts                                                    │
│    createEvent, updateEvent, deleteEvent                      │
│  quick-links.ts                                               │
│    createQuickLink, updateQuickLink, deleteQuickLink, reorderLinks│
│  workspace.ts                                                 │
│    createWorkspace, inviteMember, removeMember, updateRole    │
│  account.ts                                                   │
│    exportMyData, deleteMyAccount                              │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│  Route Handlers (HTTP → Server)                               │
├──────────────────────────────────────────────────────────────┤
│  GET/POST /api/auth/[...nextauth]    (Auth.js)                │
│  POST     /api/google/webhook        (Google Calendar push)   │
│  POST     /api/google/sync           (수동 동기화)             │
│  GET      /api/og                    (URL → favicon, og:title)│
│  GET      /api/search                (Command Palette search) │
│  GET      /api/notifications/upcoming(PWA reminder polling)   │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. 응답 형식 표준

### 2.1 Server Action

```ts
type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: ErrorCode; message?: string };
```

### 2.2 Route Handler

성공:

```ts
return Response.json({ data }); // 200
```

실패:

```ts
return Response.json({ error: "CODE", message: "..." }, { status: 400 });
```

---

## 3. Validation Schemas (Zod)

`src/lib/validations/`에 도메인별 분리. **Server Action 입력은 모두 이 파일에서 import한다** — 절대 액션 파일 안에서 inline schema 작성 금지.

### 3.1 `tasks.ts`

```ts
import { z } from "zod";

export const createTaskInput = z.object({
  title: z.string().min(1, "제목을 입력해주세요").max(200, "제목은 200자 이내"),
  description: z.string().max(2000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  dueAt: z.coerce.date().optional(),
  assigneeId: z.string().uuid().optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskInput>;

export const updateTaskInput = createTaskInput.partial().extend({
  id: z.string().uuid(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskInput>;

export const toggleTaskInput = z.object({ id: z.string().uuid() });

export const deleteTaskInput = z.object({ id: z.string().uuid() });

export const reorderTasksInput = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});
```

### 3.2 `events.ts`

```ts
import { z } from "zod";

export const createEventInput = z
  .object({
    title: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    location: z.string().max(200).optional(),
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
    allDay: z.boolean().default(false),
    syncToGoogle: z.boolean().default(true),
  })
  .refine((data) => data.endAt > data.startAt, {
    message: "종료 시간은 시작 시간 이후여야 합니다",
    path: ["endAt"],
  });
export type CreateEventInput = z.infer<typeof createEventInput>;

export const updateEventInput = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  location: z.string().max(200).optional(),
  startAt: z.coerce.date().optional(),
  endAt: z.coerce.date().optional(),
  allDay: z.boolean().optional(),
});

export const deleteEventInput = z.object({ id: z.string().uuid() });
```

### 3.3 `quick-links.ts`

```ts
import { z } from "zod";

const safeUrl = z
  .string()
  .url()
  .refine(
    (url) => {
      try {
        const parsed = new URL(url);
        return ["http:", "https:"].includes(parsed.protocol);
      } catch {
        return false;
      }
    },
    { message: "http(s) URL만 허용됩니다" },
  );

export const createQuickLinkInput = z.object({
  title: z.string().min(1).max(200).optional(), // 비워두면 og:title 자동
  url: safeUrl,
  description: z.string().max(500).optional(),
  isShared: z.boolean().default(false),
});
export type CreateQuickLinkInput = z.infer<typeof createQuickLinkInput>;

export const updateQuickLinkInput = createQuickLinkInput.partial().extend({
  id: z.string().uuid(),
});

export const deleteQuickLinkInput = z.object({ id: z.string().uuid() });
```

### 3.4 `workspace.ts`

```ts
import { z } from "zod";

export const createWorkspaceInput = z.object({
  name: z.string().min(1).max(50),
  slug: z
    .string()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "slug는 소문자/숫자/하이픈만"),
});

export const inviteMemberInput = z.object({
  workspaceId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(["admin", "member"]).default("member"),
});

export const removeMemberInput = z.object({
  workspaceId: z.string().uuid(),
  userId: z.string().uuid(),
});

export const updateRoleInput = z.object({
  workspaceId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(["admin", "member"]),
});
```

### 3.5 `account.ts`

계정 삭제는 본인 이메일 재입력을 요구한다.

```ts
export const deleteAccountInput = z.object({
  email: z.string().email(),
});
```

---

## 4. 인증 헬퍼 (`src/lib/auth-helpers.ts`)

모든 Server Action에서 첫 줄로 호출. `null` 반환 시 액션 종료.

```ts
import { auth } from "./auth";
import { db } from "@/db";
import { workspaceMembers } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false as const, error: "UNAUTHORIZED" as const };
  }
  return { ok: true as const, user: session.user };
}

export async function requireWorkspaceMember(
  userId: string,
  workspaceId: string,
) {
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

  if (!member) {
    return { ok: false as const, error: "FORBIDDEN" as const };
  }
  return { ok: true as const, member };
}
```

---

## 5. Server Actions

### 5.1 Account Actions

`src/server/actions/account.ts`

- `exportMyData()`:
  - 인증 사용자만 허용
  - 본인 사용자 프로필, 워크스페이스 멤버십, 본인이 소유한 워크스페이스, 본인이 생성한 tasks/events/quickLinks, 본인 actor 활동 로그를 JSON 직렬화 가능한 객체로 반환
- `deleteMyAccount({ email })`:
  - 인증 사용자만 허용
  - 입력 이메일이 실제 계정 이메일과 일치해야 함
  - 본인이 생성한 domain row를 먼저 삭제해 `creatorId` restrict FK 충돌을 피함
  - Google sync token, membership, owned workspace, session/account/user 순서로 삭제
  - 클라이언트는 성공 후 `next-auth/react`의 `signOut({ callbackUrl: "/" })` 호출

### 5.2 Analytics Events

`src/lib/analytics.ts`는 PostHog 클라이언트 헬퍼만 포함한다. Server Action에서 직접 호출하지 않고,
성공 응답을 받은 클라이언트 컴포넌트에서 이벤트를 기록한다.

- `task_created`
- `task_completed`
- `event_created`
- `quick_link_added`
- `workspace_created`
- `member_invited`
- `pwa_installed`
- `google_calendar_connected`
- `client_error`

### Phase 2 추가: Events (`src/server/actions/events.ts`)

Google Calendar 연동 이후 이벤트 mutation은 TeamBoard DB를 source of truth로 두고 Google Calendar를 best-effort mirror로 반영한다.

Export:

- `createEvent(rawInput)` — native event 생성 후 `syncToGoogle=true`이면 Google Calendar에 insert, 성공 시 `googleEventId`/`googleEtag` 저장
- `updateEvent(rawInput)` — DB 업데이트 후 연결된 Google event가 있으면 update
- `deleteEvent(rawInput)` — 연결된 Google event delete를 시도한 뒤 DB event 삭제

Google API 실패 시 액션은 `{ success: true, warning: "GOOGLE_SYNC_FAILED" }`를 반환할 수 있다. 이 경우 TeamBoard 일정은 저장된 상태다.

### Phase 2 추가: Google Routes

- `POST /api/google/sync` — 인증된 사용자의 Google Calendar 변경분을 수동 동기화
- `POST /api/google/webhook` — Google Calendar Watch API push notification 수신
- `GET /api/events/month?year=YYYY&month=M` — 월간 미니 캘린더용 이벤트 조회
- `GET /api/search?q=...` — Cmd/Ctrl+K 커맨드 팔레트용 할 일/일정/빠른 링크 통합 검색
- `GET /api/notifications/upcoming` — 클라이언트 알림 스케줄러가 1분마다 확인하는 마감/회의 알림 후보

Webhook은 `x-goog-channel-token`을 `GOOGLE_CALENDAR_WEBHOOK_TOKEN`과 비교한다. `x-goog-resource-state=sync` 초기 등록 알림은 즉시 200을 반환하고, 변경 알림은 `syncCalendarChanges(userId)`를 비동기로 시작한다.

### Phase 3 추가: 에러 메시지

사용자-facing 에러 메시지는 `src/lib/errors.ts`의 `errorMessages`를 기준으로 한국어화한다.

```ts
UNAUTHORIZED -> "로그인이 필요해요"
FORBIDDEN -> "이 작업을 할 권한이 없어요"
NOT_FOUND -> "찾을 수 없어요"
INVALID_INPUT -> "입력값을 확인해주세요"
GOOGLE_SYNC_FAILED -> "Google 동기화에 실패했어요. 잠시 후 자동 재시도됩니다."
```

### Phase 4 추가: Workspace Actions

`src/server/actions/workspace.ts`:

- `createWorkspace({ name, slug })` — 팀 워크스페이스 생성 후 `active-workspace-id` cookie 전환
- `switchWorkspace({ workspaceId })` — 멤버십 검증 후 active workspace 전환
- `inviteMember({ workspaceId, email, role })` — owner/admin 전용, 가입된 사용자만 초대
- `updateMemberRole({ workspaceId, userId, role })` — owner 전용
- `removeMember({ workspaceId, userId })` — owner/admin 전용, owner 제거 불가
- `leaveWorkspace({ workspaceId })` — owner는 나갈 수 없음

현재 워크스페이스는 `src/lib/workspace-context.ts`의 `getActiveWorkspace(userId)`가 결정한다. cookie가 없거나 유효하지 않으면 personal workspace로 fallback한다.

### 5.1 Tasks (`src/server/actions/tasks.ts`)

```ts
"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { tasks, activities } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import {
  createTaskInput,
  updateTaskInput,
  toggleTaskInput,
  deleteTaskInput,
  reorderTasksInput,
} from "@/lib/validations/tasks";
import type { Task } from "@/db/schema";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; message?: string };

/* ─── createTask ─────────────────────────────────────────── */
export async function createTask(
  rawInput: unknown,
): Promise<ActionResult<Task>> {
  const authResult = await requireAuth();
  if (!authResult.ok) return { success: false, error: authResult.error };

  const parsed = createTaskInput.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "INVALID_INPUT",
      message: parsed.error.message,
    };
  }

  const { user } = authResult;
  const workspaceId = user.activeWorkspaceId;

  const [task] = await db.transaction(async (tx) => {
    // 1. 새 task 삽입 (position은 max + 1)
    const [maxPos] = await tx
      .select({ max: sql<number>`COALESCE(MAX(${tasks.position}), -1)` })
      .from(tasks)
      .where(eq(tasks.workspaceId, workspaceId));

    const [newTask] = await tx
      .insert(tasks)
      .values({
        ...parsed.data,
        workspaceId,
        creatorId: user.id,
        assigneeId: parsed.data.assigneeId ?? user.id,
        position: (maxPos?.max ?? -1) + 1,
      })
      .returning();

    // 2. 활동 로그
    await tx.insert(activities).values({
      workspaceId,
      actorId: user.id,
      action: "created",
      targetType: "task",
      targetId: newTask.id,
      metadata: { title: newTask.title },
    });

    return [newTask];
  });

  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { success: true, data: task };
}

/* ─── updateTask ─────────────────────────────────────────── */
export async function updateTask(
  rawInput: unknown,
): Promise<ActionResult<Task>> {
  const authResult = await requireAuth();
  if (!authResult.ok) return { success: false, error: authResult.error };

  const parsed = updateTaskInput.safeParse(rawInput);
  if (!parsed.success) return { success: false, error: "INVALID_INPUT" };

  const { id, ...patch } = parsed.data;
  const { user } = authResult;

  const [task] = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.id, id), eq(tasks.workspaceId, user.activeWorkspaceId)),
      )
      .limit(1);
    if (!existing) throw new Error("NOT_FOUND");

    const [updated] = await tx
      .update(tasks)
      .set(patch)
      .where(eq(tasks.id, id))
      .returning();

    await tx.insert(activities).values({
      workspaceId: user.activeWorkspaceId,
      actorId: user.id,
      action: "updated",
      targetType: "task",
      targetId: id,
      metadata: { title: updated.title },
    });

    return [updated];
  });

  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { success: true, data: task };
}

/* ─── toggleTask ─────────────────────────────────────────── */
export async function toggleTask(
  rawInput: unknown,
): Promise<ActionResult<Task>> {
  const authResult = await requireAuth();
  if (!authResult.ok) return { success: false, error: authResult.error };

  const parsed = toggleTaskInput.safeParse(rawInput);
  if (!parsed.success) return { success: false, error: "INVALID_INPUT" };

  const { id } = parsed.data;
  const { user } = authResult;

  const [task] = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.id, id), eq(tasks.workspaceId, user.activeWorkspaceId)),
      )
      .limit(1);
    if (!existing) throw new Error("NOT_FOUND");

    const isCompleting = existing.status !== "done";
    const [updated] = await tx
      .update(tasks)
      .set({
        status: isCompleting ? "done" : "todo",
        completedAt: isCompleting ? new Date() : null,
      })
      .where(eq(tasks.id, id))
      .returning();

    await tx.insert(activities).values({
      workspaceId: user.activeWorkspaceId,
      actorId: user.id,
      action: isCompleting ? "completed" : "reopened",
      targetType: "task",
      targetId: id,
      metadata: { title: updated.title },
    });

    return [updated];
  });

  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { success: true, data: task };
}

/* ─── deleteTask ─────────────────────────────────────────── */
export async function deleteTask(
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) return { success: false, error: authResult.error };

  const parsed = deleteTaskInput.safeParse(rawInput);
  if (!parsed.success) return { success: false, error: "INVALID_INPUT" };

  const { id } = parsed.data;
  const { user } = authResult;

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.id, id), eq(tasks.workspaceId, user.activeWorkspaceId)),
      )
      .limit(1);
    if (!existing) throw new Error("NOT_FOUND");

    await tx.delete(tasks).where(eq(tasks.id, id));
    await tx.insert(activities).values({
      workspaceId: user.activeWorkspaceId,
      actorId: user.id,
      action: "deleted",
      targetType: "task",
      targetId: id,
      metadata: { title: existing.title },
    });
  });

  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { success: true, data: { id } };
}

/* ─── reorderTasks ───────────────────────────────────────── */
export async function reorderTasks(
  rawInput: unknown,
): Promise<ActionResult<{ count: number }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) return { success: false, error: authResult.error };

  const parsed = reorderTasksInput.safeParse(rawInput);
  if (!parsed.success) return { success: false, error: "INVALID_INPUT" };

  const { orderedIds } = parsed.data;
  const { user } = authResult;

  // 같은 워크스페이스 task만 허용
  const owned = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(
      and(
        inArray(tasks.id, orderedIds),
        eq(tasks.workspaceId, user.activeWorkspaceId),
      ),
    );
  if (owned.length !== orderedIds.length) {
    return { success: false, error: "FORBIDDEN" };
  }

  // 일괄 업데이트
  await db.transaction(async (tx) => {
    await Promise.all(
      orderedIds.map((id, idx) =>
        tx.update(tasks).set({ position: idx }).where(eq(tasks.id, id)),
      ),
    );
  });

  revalidatePath("/dashboard");
  return { success: true, data: { count: orderedIds.length } };
}
```

### 5.2 Quick Links (`src/server/actions/quick-links.ts`)

```ts
"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { quickLinks, activities } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import { fetchOpenGraph } from "@/lib/og-fetch";
import {
  createQuickLinkInput,
  updateQuickLinkInput,
  deleteQuickLinkInput,
} from "@/lib/validations/quick-links";

export async function createQuickLink(rawInput: unknown) {
  const authResult = await requireAuth();
  if (!authResult.ok)
    return { success: false as const, error: authResult.error };

  const parsed = createQuickLinkInput.safeParse(rawInput);
  if (!parsed.success)
    return { success: false as const, error: "INVALID_INPUT" };

  const { user } = authResult;
  const workspaceId = user.activeWorkspaceId;

  // og:title, favicon 자동 추출
  let { title, url, description } = parsed.data;
  let faviconUrl: string | undefined;

  try {
    const og = await fetchOpenGraph(url);
    title = title ?? og.title ?? new URL(url).hostname;
    description = description ?? og.description;
    faviconUrl = og.favicon;
  } catch {
    // 추출 실패 시 fallback
    title = title ?? new URL(url).hostname;
  }

  const [maxPos] = await db
    .select({ max: sql<number>`COALESCE(MAX(${quickLinks.position}), -1)` })
    .from(quickLinks)
    .where(eq(quickLinks.workspaceId, workspaceId));

  const [link] = await db
    .insert(quickLinks)
    .values({
      ...parsed.data,
      title: title!,
      faviconUrl,
      workspaceId,
      creatorId: user.id,
      position: (maxPos?.max ?? -1) + 1,
    })
    .returning();

  revalidatePath("/dashboard");
  return { success: true as const, data: link };
}

// updateQuickLink, deleteQuickLink는 tasks.ts와 동일 패턴 — 생략
```

### 5.3 Events with Google Sync (`src/server/actions/events.ts`)

```ts
"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, activities } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import { getGoogleClient } from "@/lib/google/client";
import {
  createEventInput,
  updateEventInput,
  deleteEventInput,
} from "@/lib/validations/events";

export async function createEvent(rawInput: unknown) {
  const authResult = await requireAuth();
  if (!authResult.ok)
    return { success: false as const, error: authResult.error };

  const parsed = createEventInput.safeParse(rawInput);
  if (!parsed.success)
    return { success: false as const, error: "INVALID_INPUT" };

  const { user } = authResult;
  const workspaceId = user.activeWorkspaceId;

  // 1. 먼저 native event 생성 (Google 동기화 실패해도 데이터는 남음)
  const [event] = await db
    .insert(events)
    .values({
      ...parsed.data,
      workspaceId,
      creatorId: user.id,
      source: "native",
    })
    .returning();

  // 2. Google 동기화 (best effort)
  if (parsed.data.syncToGoogle) {
    try {
      const calendar = await getGoogleClient(user.id);
      const googleResp = await calendar.events.insert({
        calendarId: "primary",
        requestBody: {
          summary: event.title,
          description: event.description ?? undefined,
          location: event.location ?? undefined,
          start: event.allDay
            ? { date: event.startAt.toISOString().split("T")[0] }
            : { dateTime: event.startAt.toISOString() },
          end: event.allDay
            ? { date: event.endAt.toISOString().split("T")[0] }
            : { dateTime: event.endAt.toISOString() },
        },
      });

      // 3. Google ID 저장
      await db
        .update(events)
        .set({
          source: "google",
          googleEventId: googleResp.data.id,
          googleCalendarId: "primary",
          googleEtag: googleResp.data.etag,
          googleSyncedAt: new Date(),
        })
        .where(eq(events.id, event.id));
    } catch (err) {
      console.error("[Google sync failed]", err);
      // 일정은 native로 남고, 다음에 재시도
    }
  }

  await db.insert(activities).values({
    workspaceId,
    actorId: user.id,
    action: "created",
    targetType: "event",
    targetId: event.id,
    metadata: { title: event.title, startAt: event.startAt.toISOString() },
  });

  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  return { success: true as const, data: event };
}

// updateEvent, deleteEvent는 동일하게 native 먼저 → Google 동기화 패턴
```

### 5.4 Workspace (`src/server/actions/workspace.ts`)

```ts
"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workspaces, workspaceMembers, users, activities } from "@/db/schema";
import { requireAuth, requireWorkspaceMember } from "@/lib/auth-helpers";
import {
  createWorkspaceInput,
  inviteMemberInput,
  removeMemberInput,
  updateRoleInput,
} from "@/lib/validations/workspace";

export async function inviteMember(rawInput: unknown) {
  const authResult = await requireAuth();
  if (!authResult.ok)
    return { success: false as const, error: authResult.error };

  const parsed = inviteMemberInput.safeParse(rawInput);
  if (!parsed.success)
    return { success: false as const, error: "INVALID_INPUT" };

  const { workspaceId, email, role } = parsed.data;
  const { user } = authResult;

  // 1. 권한 체크 (owner/admin만 초대 가능)
  const memberResult = await requireWorkspaceMember(user.id, workspaceId);
  if (!memberResult.ok)
    return { success: false as const, error: memberResult.error };
  if (!["owner", "admin"].includes(memberResult.member.role)) {
    return { success: false as const, error: "FORBIDDEN" };
  }

  // 2. 가입된 사용자인지 확인
  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (!target) {
    // 향후: 이메일 초대 토큰 발송 (P3)
    return {
      success: false as const,
      error: "NOT_FOUND",
      message: "아직 가입하지 않은 사용자입니다",
    };
  }

  // 3. 이미 멤버인지 확인
  const [existing] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, target.id),
      ),
    )
    .limit(1);
  if (existing) {
    return { success: false as const, error: "ALREADY_MEMBER" };
  }

  // 4. 추가
  await db.insert(workspaceMembers).values({
    workspaceId,
    userId: target.id,
    role,
  });

  await db.insert(activities).values({
    workspaceId,
    actorId: user.id,
    action: "invited",
    targetType: "member",
    targetId: target.id,
    metadata: { email, role },
  });

  revalidatePath("/settings/workspace");
  return { success: true as const, data: { userId: target.id } };
}

// createWorkspace, removeMember, updateRole 생략 (동일 패턴)
```

---

## 6. Route Handlers

### 6.1 Auth.js (`src/app/api/auth/[...nextauth]/route.ts`)

```ts
import { handlers } from "@/lib/auth";
export const { GET, POST } = handlers;
```

### 6.2 Google Webhook (`src/app/api/google/webhook/route.ts`)

Google Calendar의 push notification을 받아 변경된 일정만 동기화.

```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { syncCalendarChanges } from "@/lib/google/calendar-sync";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // 1. Google이 보내는 헤더 검증
  const channelId = req.headers.get("x-goog-channel-id");
  const channelToken = req.headers.get("x-goog-channel-token");
  const resourceId = req.headers.get("x-goog-resource-id");
  const resourceState = req.headers.get("x-goog-resource-state");

  if (!channelId || !resourceId) {
    return NextResponse.json({ error: "INVALID_HEADERS" }, { status: 400 });
  }

  // 2. token 검증 (저장한 webhook secret과 비교)
  if (channelToken !== process.env.GOOGLE_CALENDAR_WEBHOOK_TOKEN) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  // 3. 'sync' 상태(초기 등록)는 무시
  if (resourceState === "sync") {
    return NextResponse.json({ ok: true });
  }

  // 4. channelId로 사용자 식별 → 동기화
  // (channelId는 사용자별 watch 등록 시 'user_${userId}' 형태로 만들었다고 가정)
  const userId = channelId.replace(/^user_/, "");

  // 5. 비동기 처리 (Google은 200 응답을 빠르게 받기를 기대)
  syncCalendarChanges(userId).catch((err) => {
    console.error("[webhook sync failed]", userId, err);
  });

  return NextResponse.json({ ok: true });
}
```

### 6.3 수동 동기화 (`src/app/api/google/sync/route.ts`)

```ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { syncCalendarChanges } from "@/lib/google/calendar-sync";

export const runtime = "nodejs";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const result = await syncCalendarChanges(session.user.id);
    return NextResponse.json({ data: result });
  } catch (err) {
    console.error("[manual sync failed]", err);
    return NextResponse.json({ error: "SYNC_FAILED" }, { status: 500 });
  }
}
```

### 6.4 OG 추출 (`src/app/api/og/route.ts`)

빠른 링크 등록 시 클라이언트에서 미리 미리보기 보여주기 위해.

```ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { fetchOpenGraph } from "@/lib/og-fetch";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "MISSING_URL" }, { status: 400 });

  try {
    const og = await fetchOpenGraph(url);
    return NextResponse.json({ data: og });
  } catch (err) {
    return NextResponse.json({ error: "FETCH_FAILED" }, { status: 502 });
  }
}
```

---

## 7. Google Calendar 동기화 로직 (`src/lib/google/calendar-sync.ts`)

```ts
import { db } from "@/db";
import { events, accounts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getGoogleClient } from "./client";
import { revalidateTag } from "next/cache";

type SyncResult = {
  added: number;
  updated: number;
  deleted: number;
};

export async function syncCalendarChanges(userId: string): Promise<SyncResult> {
  const calendar = await getGoogleClient(userId);

  // 1. 저장된 sync token 가져오기 (없으면 처음)
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  // syncToken은 별도 테이블 또는 accounts에 컬럼 추가 필요 — 여기서는 가정
  // (실제 구현 시 schema에 google_sync_tokens 테이블 추가 권장)

  let pageToken: string | undefined;
  let nextSyncToken: string | undefined;
  const result = { added: 0, updated: 0, deleted: 0 };

  // 2. 변경된 이벤트 가져오기 (페이징)
  do {
    const resp = await calendar.events.list({
      calendarId: "primary",
      syncToken: /* 저장된 토큰 */ undefined,
      pageToken,
      singleEvents: true,
      maxResults: 250,
    });

    for (const item of resp.data.items ?? []) {
      if (item.status === "cancelled") {
        // 삭제된 이벤트
        const deleted = await db
          .delete(events)
          .where(
            and(
              eq(events.googleEventId, item.id!),
              eq(events.googleCalendarId, "primary"),
            ),
          )
          .returning();
        if (deleted.length > 0) result.deleted++;
        continue;
      }

      if (!item.start || !item.end || !item.id) continue;

      const startAt = new Date(item.start.dateTime ?? item.start.date!);
      const endAt = new Date(item.end.dateTime ?? item.end.date!);
      const allDay = !item.start.dateTime;

      // upsert
      const [existing] = await db
        .select()
        .from(events)
        .where(
          and(
            eq(events.googleEventId, item.id),
            eq(events.googleCalendarId, "primary"),
          ),
        )
        .limit(1);

      if (existing) {
        if (existing.googleEtag !== item.etag) {
          await db
            .update(events)
            .set({
              title: item.summary ?? "(제목 없음)",
              description: item.description ?? null,
              location: item.location ?? null,
              startAt,
              endAt,
              allDay,
              googleEtag: item.etag,
              googleSyncedAt: new Date(),
            })
            .where(eq(events.id, existing.id));
          result.updated++;
        }
      } else {
        // 새 이벤트 — 사용자의 활성 워크스페이스에 추가
        const ws = await getPersonalWorkspace(userId); // helper from queries
        if (!ws) continue;
        await db.insert(events).values({
          workspaceId: ws.id,
          creatorId: userId,
          title: item.summary ?? "(제목 없음)",
          description: item.description ?? null,
          location: item.location ?? null,
          startAt,
          endAt,
          allDay,
          source: "google",
          googleEventId: item.id,
          googleCalendarId: "primary",
          googleEtag: item.etag,
          googleSyncedAt: new Date(),
        });
        result.added++;
      }
    }

    pageToken = resp.data.nextPageToken ?? undefined;
    nextSyncToken = resp.data.nextSyncToken ?? undefined;
  } while (pageToken);

  // 3. 새 sync token 저장 (다음 동기화에서 사용)
  if (nextSyncToken) {
    // db.update(google_sync_tokens)... — 별도 테이블에 저장
  }

  // 4. 캐시 무효화
  revalidateTag("events");

  return result;
}
```

---

## 8. OG 추출 (`src/lib/og-fetch.ts`)

```ts
import { parse } from "node-html-parser";

type OpenGraphData = {
  title?: string;
  description?: string;
  image?: string;
  favicon?: string;
};

export async function fetchOpenGraph(url: string): Promise<OpenGraphData> {
  const parsed = new URL(url);

  // 5초 타임아웃
  const ac = new AbortController();
  const timeout = setTimeout(() => ac.abort(), 5000);

  try {
    const resp = await fetch(url, {
      signal: ac.signal,
      headers: { "user-agent": "TeamBoard/1.0 (link preview)" },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

    const html = await resp.text();
    const root = parse(html);

    const getMeta = (prop: string) =>
      root.querySelector(`meta[property="${prop}"]`)?.getAttribute("content") ??
      root.querySelector(`meta[name="${prop}"]`)?.getAttribute("content");

    const title = getMeta("og:title") ?? root.querySelector("title")?.text;
    const description = getMeta("og:description") ?? getMeta("description");
    const image = getMeta("og:image");

    // favicon: link[rel] 우선, 없으면 /favicon.ico
    const iconHref =
      root.querySelector('link[rel="icon"]')?.getAttribute("href") ??
      root.querySelector('link[rel="shortcut icon"]')?.getAttribute("href") ??
      "/favicon.ico";
    const favicon = new URL(iconHref, parsed.origin).href;

    return {
      title: title?.trim(),
      description: description?.trim(),
      image,
      favicon,
    };
  } finally {
    clearTimeout(timeout);
  }
}
```

---

## 9. Server Queries 사이드 (`src/server/queries/`)

`queries`는 `'use server'` 디렉티브 없이 일반 모듈. RSC에서 직접 import해서 await.

```ts
// server/queries/dashboard.ts
import { cache } from "react";
import { count, eq, and, gte, lte } from "drizzle-orm";
import { startOfDay, endOfDay, startOfWeek, endOfWeek } from "date-fns";
import { db } from "@/db";
import { events, tasks } from "@/db/schema";

export const getDashboardStats = cache(async (workspaceId: string) => {
  const now = new Date();
  // ... (SCHEMA.md의 6.2와 동일)
});

export const getUpcomingEvents = cache(
  async (workspaceId: string, limit = 3) => {
    // ... (SCHEMA.md의 6.3)
  },
);

export const getTodayTasks = cache(
  async (workspaceId: string, userId: string) => {
    // ... (SCHEMA.md의 6.4)
  },
);
```

---

## 10. 변경 이력

| 일자       | 변경      | 사유            |
| ---------- | --------- | --------------- |
| 2026-04-28 | 초안 작성 | MVP API surface |

새 액션을 추가하거나 시그니처를 바꿀 때 이 표에 기록한다.
