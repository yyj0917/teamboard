# SCHEMA.md — TeamBoard 데이터베이스 스키마

> **Drizzle ORM + NeonDB (Postgres)** 기반의 전체 데이터 모델.
> 이 파일의 코드는 그대로 `src/db/schema.ts`에 복사할 수 있는 상태로 작성한다.

---

## 1. 도메인 다이어그램

```
                      ┌──────────┐
                      │  users   │  (Auth.js 관리)
                      └────┬─────┘
                           │
          ┌────────────────┼────────────────┬─────────────────┐
          ▼                ▼                ▼                 ▼
    ┌─────────┐      ┌──────────┐     ┌──────────┐     ┌────────────┐
    │accounts │      │ sessions │     │workspace │     │ quickLinks │
    │(OAuth)  │      │ (JWT 시) │     │_members  │     │            │
    └─────────┘      └──────────┘     └────┬─────┘     └────────────┘
                                           │
                                  ┌────────▼─────────┐
                                  │   workspaces     │
                                  └────────┬─────────┘
                                           │
                          ┌────────────────┼────────────────┐
                          ▼                ▼                ▼
                    ┌─────────┐      ┌──────────┐    ┌────────────┐
                    │  tasks  │      │  events  │    │ activities │
                    └─────────┘      └──────────┘    └────────────┘
```

---

## 2. 설계 원칙

### 2.1 PK는 항상 UUID

```ts
id: uuid("id").primaryKey().defaultRandom();
```

이유:

- 클라이언트에서 미리 ID를 만들어 옵티미스틱 업데이트 가능
- 분산 환경에서 충돌 없음
- URL에 노출되어도 enumerable하지 않음

### 2.2 모든 테이블에 timestamp 페어

```ts
createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
```

`$onUpdate`는 Drizzle이 update 호출 시 자동으로 새 값을 넣어준다.

### 2.3 Soft delete는 P0에서 안 함

복잡도 증가 대비 가치 낮음. 필요하면 P3에서 `deletedAt` 컬럼 추가하는 것으로 대응.

### 2.4 Workspace 단위로 격리

P2부터 팀 기능이 들어오므로 **모든 도메인 테이블에 `workspaceId` FK**를 둔다. P0~P1에서는 사용자별 "Personal" 워크스페이스를 자동 생성해서 동일한 쿼리 패턴을 유지한다.

### 2.5 인덱스는 쿼리 작성 시 함께 추가

쿼리 패턴이 명확해진 후가 아니라, 쿼리를 짤 때 동시에 인덱스를 추가한다. EXPLAIN을 자주 본다.

---

## 3. 전체 스키마 코드

`src/db/schema.ts` — 단일 파일로 관리한다 (도메인이 작을 때는 분리보다 단일이 낫다).

```ts
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ============================================================ */
/* ENUMS                                                        */
/* ============================================================ */

export const memberRoleEnum = pgEnum("member_role", [
  "owner",
  "admin",
  "member",
]);
export const taskStatusEnum = pgEnum("task_status", [
  "todo",
  "in_progress",
  "done",
  "archived",
]);
export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);
export const eventSourceEnum = pgEnum("event_source", ["native", "google"]);
export const activityActionEnum = pgEnum("activity_action", [
  "created",
  "updated",
  "completed",
  "reopened",
  "deleted",
  "assigned",
  "invited",
]);
export const activityTargetEnum = pgEnum("activity_target", [
  "task",
  "event",
  "quick_link",
  "member",
]);

/* ============================================================ */
/* AUTH.JS TABLES                                               */
/*   - 공식 Drizzle adapter 권장 스키마                          */
/* ============================================================ */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // 'oauth' | 'email' ...
    provider: text("provider").notNull(), // 'google'
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"), // 암호화 권장 (P3)
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.provider, t.providerAccountId] }),
    userIdIdx: index("accounts_user_id_idx").on(t.userId),
  }),
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { withTimezone: true }).notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.identifier, t.token] }),
  }),
);

/* ============================================================ */
/* WORKSPACES                                                   */
/* ============================================================ */

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(), // URL-friendly, 가입 시 자동 생성
    isPersonal: boolean("is_personal").notNull().default(false), // 가입 시 자동 생성되는 개인 워크스페이스 표시
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    ownerIdx: index("workspaces_owner_id_idx").on(t.ownerId),
  }),
);

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRoleEnum("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.workspaceId, t.userId] }),
    userIdx: index("workspace_members_user_id_idx").on(t.userId),
  }),
);

/* ============================================================ */
/* TASKS                                                        */
/* ============================================================ */

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    assigneeId: uuid("assignee_id").references(() => users.id, {
      onDelete: "set null",
    }),

    title: text("title").notNull(),
    description: text("description"),
    status: taskStatusEnum("status").notNull().default("todo"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),

    dueAt: timestamp("due_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),

    /* 같은 사용자/워크스페이스 내에서의 정렬 순서 (drag-drop 용) */
    position: integer("position").notNull().default(0),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    /* 대시보드 메인 쿼리: "내 워크스페이스의 todo + in_progress, dueAt 오름차순" */
    workspaceStatusIdx: index("tasks_workspace_status_idx").on(
      t.workspaceId,
      t.status,
    ),
    /* 담당자별 조회 */
    assigneeIdx: index("tasks_assignee_idx").on(t.assigneeId),
    /* 마감일 정렬 */
    dueAtIdx: index("tasks_due_at_idx").on(t.dueAt),
  }),
);

/* ============================================================ */
/* EVENTS (캘린더 일정)                                          */
/*   - native: TeamBoard에서 만든 일정                            */
/*   - google: Google Calendar에서 동기화된 일정                  */
/* ============================================================ */

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),

    title: text("title").notNull(),
    description: text("description"),
    location: text("location"),

    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    allDay: boolean("all_day").notNull().default(false),

    /* Google 동기화 메타 */
    source: eventSourceEnum("source").notNull().default("native"),
    googleEventId: text("google_event_id"),
    googleCalendarId: text("google_calendar_id"),
    googleEtag: text("google_etag"), // 변경 감지용
    googleSyncedAt: timestamp("google_synced_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    /* 대시보드: "오늘부터 N일치 일정 시작순" */
    workspaceStartIdx: index("events_workspace_start_idx").on(
      t.workspaceId,
      t.startAt,
    ),
    /* Google 일정 중복 방지: 한 캘린더 안에서 googleEventId는 유일 */
    googleUnique: uniqueIndex("events_google_unique_idx")
      .on(t.googleCalendarId, t.googleEventId)
      .where(sql`${t.googleEventId} IS NOT NULL`), // partial index
  }),
);

/* ============================================================ */
/* QUICK LINKS                                                  */
/* ============================================================ */

export const quickLinks = pgTable(
  "quick_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),

    title: text("title").notNull(),
    url: text("url").notNull(),
    description: text("description"),
    faviconUrl: text("favicon_url"),
    /* 워크스페이스 전체에 공유할지, 본인만 볼지 */
    isShared: boolean("is_shared").notNull().default(false),
    position: integer("position").notNull().default(0),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    /* "내 워크스페이스의 내 링크 + 공유 링크" 쿼리 최적화 */
    workspaceCreatorIdx: index("quick_links_workspace_creator_idx").on(
      t.workspaceId,
      t.creatorId,
    ),
    workspaceSharedIdx: index("quick_links_workspace_shared_idx").on(
      t.workspaceId,
      t.isShared,
    ),
  }),
);

/* ============================================================ */
/* ACTIVITIES (팀 활동 피드)                                    */
/* ============================================================ */

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    action: activityActionEnum("action").notNull(),
    targetType: activityTargetEnum("target_type").notNull(),
    targetId: uuid("target_id").notNull(), // FK 안 검 (대상 삭제돼도 활동 로그는 남음)

    metadata: jsonb("metadata").$type<Record<string, unknown>>(), // 자유 형식 (제목 스냅샷 등)

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    /* 활동 피드 쿼리: "워크스페이스의 최근 활동 시간 역순" */
    workspaceCreatedIdx: index("activities_workspace_created_idx").on(
      t.workspaceId,
      t.createdAt,
    ),
  }),
);

/* ============================================================ */
/* RELATIONS                                                    */
/* ============================================================ */

export const usersRelations = relations(users, ({ many }) => ({
  ownedWorkspaces: many(workspaces),
  memberships: many(workspaceMembers),
  createdTasks: many(tasks, { relationName: "creator" }),
  assignedTasks: many(tasks, { relationName: "assignee" }),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, { fields: [workspaces.ownerId], references: [users.id] }),
  members: many(workspaceMembers),
  tasks: many(tasks),
  events: many(events),
  quickLinks: many(quickLinks),
  activities: many(activities),
}));

export const workspaceMembersRelations = relations(
  workspaceMembers,
  ({ one }) => ({
    workspace: one(workspaces, {
      fields: [workspaceMembers.workspaceId],
      references: [workspaces.id],
    }),
    user: one(users, {
      fields: [workspaceMembers.userId],
      references: [users.id],
    }),
  }),
);

export const tasksRelations = relations(tasks, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [tasks.workspaceId],
    references: [workspaces.id],
  }),
  creator: one(users, {
    fields: [tasks.creatorId],
    references: [users.id],
    relationName: "creator",
  }),
  assignee: one(users, {
    fields: [tasks.assigneeId],
    references: [users.id],
    relationName: "assignee",
  }),
}));

export const eventsRelations = relations(events, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [events.workspaceId],
    references: [workspaces.id],
  }),
  creator: one(users, { fields: [events.creatorId], references: [users.id] }),
}));

export const quickLinksRelations = relations(quickLinks, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [quickLinks.workspaceId],
    references: [workspaces.id],
  }),
  creator: one(users, {
    fields: [quickLinks.creatorId],
    references: [users.id],
  }),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [activities.workspaceId],
    references: [workspaces.id],
  }),
  actor: one(users, { fields: [activities.actorId], references: [users.id] }),
}));

/* ============================================================ */
/* INFERRED TYPES                                               */
/*   - 다른 파일에서 import { type Task } from '@/db/schema'    */
/* ============================================================ */

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type QuickLink = typeof quickLinks.$inferSelect;
export type NewQuickLink = typeof quickLinks.$inferInsert;
export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
```

> 위 코드 안의 `sql` import가 빠져있다. 실제로는 파일 최상단에 `import { sql } from 'drizzle-orm';` 추가 필요.

---

## 4. DB 클라이언트 (`src/db/index.ts`)

```ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

const sql = neon(process.env.DATABASE_URL);

export const db = drizzle(sql, {
  schema,
  logger: process.env.NODE_ENV === "development",
});

export type DB = typeof db;
```

### Edge runtime용 클라이언트 (옵션)

Vercel Edge Functions에서 쓰려면 `neon-http`가 필수 (TCP 연결 X). 위 코드 그대로 Edge 호환.

**주의:** 트랜잭션이 필요하면 `neon-http`는 미지원. 트랜잭션 쓰는 라우트는 Node runtime으로 강제한다.

```ts
// route.ts 또는 page.tsx 최상단
export const runtime = "nodejs";
```

---

## 5. drizzle-kit 설정 (`drizzle.config.ts`)

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED!, // 마이그레이션은 unpooled 권장
  },
  verbose: true,
  strict: true,
});
```

`package.json` 스크립트:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio",
    "db:push": "drizzle-kit push"
  }
}
```

> `db:push`는 개발 초기에만 사용 (마이그레이션 파일을 안 만듦). **프로덕션 DB에는 절대 push 금지.** generate → migrate 흐름 고정.

---

## 6. 자주 쓰는 쿼리 패턴

### Phase 2 추가: Google Calendar Sync Tokens

Google Calendar 증분 동기화와 Watch API 채널 메타는 `google_sync_tokens` 테이블에 저장한다.

```ts
export const googleSyncTokens = pgTable(
  "google_sync_tokens",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    calendarId: text("calendar_id").notNull().default("primary"),
    syncToken: text("sync_token"),
    channelId: text("channel_id"),
    resourceId: text("resource_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.calendarId] }),
    resourceIdx: index("google_sync_tokens_resource_idx").on(t.resourceId),
    channelIdx: index("google_sync_tokens_channel_idx").on(t.channelId),
  }),
);
```

용도:

- `syncToken`: `calendar.events.list({ syncToken })` 기반 증분 동기화
- `channelId`, `resourceId`, `expiresAt`: Google Calendar Watch API webhook 채널 갱신/검증
- 기본 `calendarId`: P1/P2에서는 `primary`

### 6.1 사용자의 기본 워크스페이스 가져오기

```ts
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";

export async function getPersonalWorkspace(userId: string) {
  const [ws] = await db
    .select()
    .from(workspaces)
    .where(and(eq(workspaces.ownerId, userId), eq(workspaces.isPersonal, true)))
    .limit(1);
  return ws;
}
```

### 6.2 대시보드 스탯 카드 데이터 (병렬 쿼리)

```ts
import { count, eq, and, gte, lte, isNull } from "drizzle-orm";
import { startOfDay, endOfDay, startOfWeek, endOfWeek } from "date-fns";

export async function getDashboardStats(workspaceId: string) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [eventsToday, openTasks, urgentTasks, completedThisWeek] =
    await Promise.all([
      db
        .select({ count: count() })
        .from(events)
        .where(
          and(
            eq(events.workspaceId, workspaceId),
            gte(events.startAt, todayStart),
            lte(events.startAt, todayEnd),
          ),
        ),
      db
        .select({ count: count() })
        .from(tasks)
        .where(
          and(eq(tasks.workspaceId, workspaceId), eq(tasks.status, "todo")),
        ),
      db
        .select({ count: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.workspaceId, workspaceId),
            eq(tasks.status, "todo"),
            lte(tasks.dueAt, todayEnd),
          ),
        ),
      db
        .select({ count: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.workspaceId, workspaceId),
            eq(tasks.status, "done"),
            gte(tasks.completedAt, weekStart),
            lte(tasks.completedAt, weekEnd),
          ),
        ),
    ]);

  return {
    eventsToday: eventsToday[0]?.count ?? 0,
    openTasks: openTasks[0]?.count ?? 0,
    urgentTasks: urgentTasks[0]?.count ?? 0,
    completedThisWeek: completedThisWeek[0]?.count ?? 0,
  };
}
```

### 6.3 다음 24시간 일정

```ts
export async function getUpcomingEvents(workspaceId: string, limit = 3) {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  return db
    .select()
    .from(events)
    .where(
      and(
        eq(events.workspaceId, workspaceId),
        gte(events.startAt, now),
        lte(events.startAt, tomorrow),
      ),
    )
    .orderBy(events.startAt)
    .limit(limit);
}
```

### 6.4 오늘의 할 일 (마감일 오름차순)

```ts
import { asc } from "drizzle-orm";

export async function getTodayTasks(workspaceId: string, userId: string) {
  const todayEnd = endOfDay(new Date());

  return db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.workspaceId, workspaceId),
        eq(tasks.assigneeId, userId),
        lte(tasks.dueAt, todayEnd),
      ),
    )
    .orderBy(asc(tasks.position), asc(tasks.dueAt));
}
```

### 6.5 활동 피드 (최근 20개, 사용자 정보 조인)

```ts
import { desc } from "drizzle-orm";

export async function getActivityFeed(workspaceId: string) {
  return db.query.activities.findMany({
    where: (a, { eq }) => eq(a.workspaceId, workspaceId),
    orderBy: (a, { desc }) => desc(a.createdAt),
    limit: 20,
    with: {
      actor: {
        columns: { id: true, name: true, image: true },
      },
    },
  });
}
```

> **`db.query` (Drizzle Relational Queries) vs `db.select` 선택 기준:**
>
> - 단순 컬럼 조회/집계 → `db.select`
> - 관계 데이터 함께 → `db.query` (자동 nested object)

---

## 7. 마이그레이션 워크플로우

### 7.1 새 컬럼 추가

```bash
# 1. schema.ts 수정
# 2. SQL 생성
pnpm db:generate

# 3. 생성된 파일 확인
# src/db/migrations/0001_add_some_column.sql

# 4. 적용
pnpm db:migrate
```

### 7.2 컬럼 이름 변경

drizzle-kit은 컬럼명 변경을 자동 감지 못 한다 (drop + add로 인식). 데이터 손실 방지 위해 다음 흐름 따른다:

1. 새 컬럼 추가 (nullable로)
2. 데이터 백필 (수동 SQL 또는 마이그레이션 스크립트)
3. 코드를 새 컬럼 사용하도록 변경
4. 옛 컬럼 drop

### 7.3 인덱스 추가

```bash
# schema.ts에서 (t) => ({ ..., newIdx: index('...').on(t.col) })
pnpm db:generate
pnpm db:migrate
```

> **CONCURRENTLY로 인덱스 만들기:** Neon에서 큰 테이블은 `CREATE INDEX CONCURRENTLY`로 lock 없이 만들어야 한다. drizzle-kit이 만든 SQL을 수정해서 `CONCURRENTLY` 추가. (마이그레이션 파일 수정은 예외적으로 허용 — 단, 생성 직후에만.)

---

## 8. 시드 데이터 (개발용)

`src/db/seed.ts`:

```ts
import { db } from "./index";
import {
  users,
  workspaces,
  workspaceMembers,
  tasks,
  quickLinks,
} from "./schema";

async function main() {
  // 테스트 사용자
  const [user] = await db
    .insert(users)
    .values({
      email: "test@teamboard.dev",
      name: "테스트 사용자",
    })
    .returning();

  // 개인 워크스페이스
  const [ws] = await db
    .insert(workspaces)
    .values({
      name: "나의 워크스페이스",
      slug: `personal-${user.id.slice(0, 8)}`,
      isPersonal: true,
      ownerId: user.id,
    })
    .returning();

  await db.insert(workspaceMembers).values({
    workspaceId: ws.id,
    userId: user.id,
    role: "owner",
  });

  // 샘플 할 일
  await db.insert(tasks).values([
    {
      workspaceId: ws.id,
      creatorId: user.id,
      assigneeId: user.id,
      title: "PRD 초안 정리",
      status: "done",
      completedAt: new Date(),
      position: 0,
    },
    {
      workspaceId: ws.id,
      creatorId: user.id,
      assigneeId: user.id,
      title: "홈화면 와이어프레임 작성",
      priority: "high",
      dueAt: new Date(new Date().setHours(13, 0, 0, 0)),
      position: 1,
    },
  ]);

  // 샘플 빠른 링크
  await db.insert(quickLinks).values([
    {
      workspaceId: ws.id,
      creatorId: user.id,
      title: "Google Calendar",
      url: "https://calendar.google.com",
      faviconUrl: "https://www.google.com/calendar/about/favicon.ico",
      position: 0,
    },
    {
      workspaceId: ws.id,
      creatorId: user.id,
      title: "Notion",
      url: "https://notion.so",
      faviconUrl: "https://www.notion.so/images/favicon.ico",
      position: 1,
    },
  ]);

  console.log("✓ Seed completed");
}

main().catch(console.error);
```

`package.json`:

```json
{ "scripts": { "db:seed": "tsx src/db/seed.ts" } }
```

---

## 9. 변경 이력

| 일자       | 변경      | 사유       |
| ---------- | --------- | ---------- |
| 2026-04-28 | 초안 작성 | MVP 스키마 |

스키마 변경 시 이 표에 한 줄 추가한다.
