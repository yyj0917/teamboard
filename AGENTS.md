# CLAUDE.md — TeamBoard 코드베이스 가이드

> 이 문서는 **Claude Code, Cursor, GitHub Copilot 등 AI 코딩 에이전트**가 이 저장소에서 작업할 때 가장 먼저 읽는 진입점이다. 모든 컨벤션, 의사결정, 참조할 다른 문서가 여기에서 시작된다.

---

## 0. 한 줄 요약

**TeamBoard**는 Google Calendar와 통합된 PWA 기반 팀 업무 대시보드다. **Next.js 15 (App Router) + Drizzle ORM + NeonDB + Auth.js v5** 스택으로 만든다.

---

## 1. 작업 시작 전 체크리스트

새로운 기능을 시작하기 전에 항상 다음 순서를 따른다.

1. ✅ [`PRD.md`](./PRD.md) 에서 해당 기능의 우선순위(P0~P4)와 인수 조건을 확인한다
2. ✅ [`ARCHITECTURE.md`](./ARCHITECTURE.md) 의 폴더 구조 / 패턴이 이 작업에 어떻게 적용되는지 확인한다
3. ✅ [`SCHEMA.md`](./SCHEMA.md) 에서 관련 테이블이 이미 있는지 확인한다 (있으면 재사용, 없으면 마이그레이션 추가)
4. ✅ [`DESIGNS.md`](./DESIGNS.md) 의 컬러·간격·컴포넌트 토큰을 따른다
5. ✅ [`API.md`](./API.md) 에 명시된 Server Action / Route Handler 패턴을 따른다

**하나라도 모순이 있으면 코드를 짜지 말고 사용자에게 먼저 물어본다.**

---

## 2. 기술 스택 (정확한 버전)

| 영역 | 선택 | 버전 | 이유 |
|---|---|---|---|
| Framework | Next.js | 15.x (latest) | RSC, Server Actions, Turbopack |
| UI | React | 19.x | Actions, useOptimistic, Suspense |
| 언어 | TypeScript | 5.x | strict mode 필수 |
| 스타일 | TailwindCSS | 4.x | CSS-first config, Lightning CSS |
| ORM | Drizzle | latest | type-safe, edge-compatible |
| DB | NeonDB | — | serverless Postgres, 무료 티어 |
| 인증 | Auth.js | 5.x (beta-stable) | App Router 지원, Drizzle adapter |
| 데이터 페칭 (서버) | RSC + Server Actions | — | 기본값 |
| 데이터 페칭 (클라이언트) | Tanstack Query | 5.x | 옵티미스틱 업데이트 필요한 곳만 |
| 폼 | React Hook Form + Zod | — | resolver 패턴 |
| 검증 | Zod | 3.x | Server Actions 입력 검증 |
| 날짜 | date-fns | 3.x | tree-shakable, 함수형 |
| 아이콘 | lucide-react | latest | filled 변형 사용 (디자인 가이드 준수) |
| 패키지 매니저 | pnpm | — | lock 파일 일관성 |
| Lint / Format | Biome | latest | ESLint + Prettier 통합 |
| 테스트 | Vitest + Playwright | — | 단위 + E2E |
| 배포 | Vercel | — | Next.js 네이티브 |

### 의존성 추가 시 규칙

- **새 라이브러리를 추가하려면 PR 설명에 "왜 표준 라이브러리/Next 기본으로 안 되는지"를 명시**한다
- 번들 사이즈 검토 (bundlephobia)
- 마지막 업데이트가 1년 이상 지난 라이브러리는 추가 금지

---

## 3. 폴더 구조 (요약)

상세는 [`ARCHITECTURE.md`](./ARCHITECTURE.md) 참조.

```
src/
├── app/                  # Next.js App Router
│   ├── (auth)/           # 로그인 등 — 인증 불필요 그룹
│   ├── (app)/            # 인증 필수 그룹
│   │   ├── dashboard/
│   │   ├── calendar/
│   │   ├── tasks/
│   │   └── settings/
│   ├── api/              # Route Handlers
│   └── layout.tsx
├── components/
│   ├── ui/               # shadcn 스타일 primitive
│   └── features/         # 도메인 컴포넌트
├── db/
│   ├── schema.ts         # Drizzle 스키마 (단일 파일)
│   ├── index.ts          # db 클라이언트
│   └── migrations/       # drizzle-kit 생성물
├── lib/
│   ├── auth.ts
│   ├── google/
│   ├── utils.ts
│   └── validations/      # Zod 스키마
├── server/
│   ├── actions/          # Server Actions (mutations)
│   └── queries/          # 서버 데이터 조회 함수
└── styles/
    └── globals.css       # Tailwind v4 @theme
```

**파일을 어디에 둘지 모르겠으면 사용자에게 묻기 전에 위 구조의 가장 가까운 자리에 둔다.**

---

## 4. 코드 컨벤션

### 4.1 TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true` 필수
- `any` 절대 금지. 타입 모를 때는 `unknown` + 좁히기
- 함수 반환 타입 명시 (인라인 추론 ❌)

```ts
// ✅
export async function getTasks(userId: string): Promise<Task[]> {
  return await db.select().from(tasks).where(eq(tasks.userId, userId));
}

// ❌
export async function getTasks(userId: string) {  // 반환 타입 없음
  return await db.select().from(tasks).where(eq(tasks.userId, userId));
}
```

### 4.2 React 컴포넌트

- **기본은 RSC (Server Component).** `'use client'`는 정말 필요할 때만 (이벤트 핸들러, 훅, 브라우저 API)
- 컴포넌트 파일명: PascalCase, 1파일 1컴포넌트
- props 인터페이스: `ComponentNameProps` 명명
- 디폴트 export 금지 (refactor 친화). 항상 named export

```tsx
// components/features/dashboard/StatCard.tsx
type StatCardProps = {
  label: string;
  value: number;
  unit: string;
  variant: 'sky' | 'mint' | 'coral' | 'lavender';
};

export function StatCard({ label, value, unit, variant }: StatCardProps) {
  return (/* ... */);
}
```

### 4.3 데이터 페칭 패턴

| 상황 | 패턴 |
|---|---|
| 페이지 첫 진입 데이터 | RSC에서 `await` (Drizzle 직접) |
| 폼 제출 / mutation | Server Action |
| 클라이언트에서 옵티미스틱 업데이트 | Tanstack Query + Server Action |
| 외부 API (Google Calendar) | Route Handler |

**외부 fetch 호출은 절대 컴포넌트에서 직접 하지 않는다.** `server/queries` 또는 `server/actions`에 함수로 분리.

### 4.4 Server Actions

- 파일 최상단 `'use server'` 디렉티브
- 입력은 항상 Zod로 파싱
- 결과는 `{ success: true, data } | { success: false, error }` 형태로 통일
- mutation 후 `revalidatePath` 호출

```ts
// server/actions/tasks.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { tasks } from '@/db/schema';

const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  dueAt: z.coerce.date().optional(),
});

export async function createTask(input: z.infer<typeof createTaskSchema>) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'UNAUTHORIZED' } as const;

  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: 'INVALID_INPUT' } as const;

  const [task] = await db
    .insert(tasks)
    .values({ ...parsed.data, userId: session.user.id })
    .returning();

  revalidatePath('/dashboard');
  return { success: true, data: task } as const;
}
```

### 4.5 스타일링

- TailwindCSS v4의 `@theme` 디렉티브로 디자인 토큰을 CSS 변수화
- `DESIGNS.md`의 토큰을 그대로 매핑 (예: `bg-sky-bg`, `text-sky-text`)
- 인라인 `style={{}}` 절대 금지 (동적 값은 CSS 변수 사용)
- `cn()` 유틸로 조건부 클래스 합성 (`tailwind-merge` + `clsx`)

### 4.6 네이밍

| 종류 | 규칙 | 예 |
|---|---|---|
| 파일 | kebab-case (라우트), PascalCase (컴포넌트) | `quick-links/page.tsx`, `StatCard.tsx` |
| 변수/함수 | camelCase | `getUserTasks` |
| 컴포넌트 | PascalCase | `TaskList` |
| 상수 | UPPER_SNAKE | `MAX_TASK_TITLE_LENGTH` |
| 타입/인터페이스 | PascalCase | `Task`, `StatCardProps` |
| Drizzle 테이블 | camelCase (TS) ↔ snake_case (DB) | `tasks` → `tasks` (자동) |
| 한국어 변수 | 금지 | `const 할일 = ...` ❌ |

---

## 5. 자주 하는 작업 (Recipes)

### 5.1 새 페이지 추가하기

1. `src/app/(app)/<route>/page.tsx` 생성
2. 인증이 필요하면 `(app)` 그룹에 둔다 (layout에서 redirect 처리)
3. 데이터는 RSC에서 직접 fetch
4. `loading.tsx`, `error.tsx` 함께 추가

### 5.2 새 테이블 추가하기

1. `src/db/schema.ts`에 테이블 정의 추가
2. `pnpm db:generate` — 마이그레이션 SQL 생성
3. 생성된 SQL 검토 (특히 destructive 변경)
4. `pnpm db:migrate` — Neon에 적용
5. 관련 query/action 함수 추가

### 5.3 새 Server Action 추가하기

1. `src/lib/validations/<domain>.ts`에 Zod 스키마 추가
2. `src/server/actions/<domain>.ts`에 액션 함수 추가
3. **반드시 `auth()` 체크** — 인증되지 않은 요청 차단
4. 호출하는 컴포넌트는 클라이언트 컴포넌트일 가능성 높음 (`useTransition` 또는 form action)

### 5.4 새 컴포넌트 추가하기

1. `components/features/<domain>/<Name>.tsx`
2. 디자인 토큰만 사용 (raw hex 금지)
3. props 인터페이스를 위에 명시
4. 기본은 RSC. 클라이언트가 필요하면 wrapper로 분리

---

## 6. 절대 하지 말 것 (Anti-patterns)

다음을 발견하면 **코드 짜기 전에 사용자에게 알린다.**

- ❌ 컴포넌트 안에서 직접 `fetch('/api/...')` 호출
- ❌ `'use client'` 컴포넌트에서 DB 쿼리 또는 Drizzle import
- ❌ Server Action 안에서 `auth()` 체크 누락
- ❌ Zod 검증 없이 `formData`를 그대로 DB에 넣음
- ❌ `any` 타입 사용
- ❌ inline `style={{ color: '#...' }}` 또는 raw hex 색상
- ❌ DESIGNS.md에 없는 색을 임의로 추가
- ❌ 새 라이브러리를 PRD/ARCHITECTURE 갱신 없이 추가
- ❌ migration 파일 수동 수정 (drizzle-kit이 생성한 것을 신뢰)
- ❌ `.env`를 커밋
- ❌ `console.log` 커밋 (개발 중에는 OK, PR 전에 제거)

---

## 7. 환경 변수

```bash
# .env.local
DATABASE_URL="postgres://..."         # Neon 연결 문자열 (pooled)
DATABASE_URL_UNPOOLED="postgres://..."# 마이그레이션용

AUTH_SECRET=""                        # openssl rand -base64 32
AUTH_URL="http://localhost:3000"      # 프로덕션은 자동 감지
AUTH_GOOGLE_ID=""                     # Google Cloud Console
AUTH_GOOGLE_SECRET=""

GOOGLE_CALENDAR_WEBHOOK_TOKEN=""      # 임의 시크릿, webhook 검증용
```

`.env.local` 추가 시 항상 `.env.example`도 동기화한다.

---

## 8. 커밋 / PR 규칙

### 커밋 메시지

[Conventional Commits](https://www.conventionalcommits.org/) 따른다.

```
feat(tasks): add inline create input on dashboard
fix(auth): handle expired refresh token on calendar sync
chore(db): add index on tasks.userId+dueAt
docs: update SCHEMA.md after activities table
```

### 브랜치 네이밍

```
feat/<짧은-설명>      # 새 기능
fix/<짧은-설명>       # 버그 수정
chore/<짧은-설명>     # 인프라, 설정
docs/<짧은-설명>      # 문서만
```

### PR 체크리스트

- [ ] 타입 에러 없음 (`pnpm typecheck`)
- [ ] Lint 통과 (`pnpm lint`)
- [ ] 새 의존성 추가 시 이유 명시
- [ ] 스키마 변경 시 마이그레이션 포함
- [ ] 디자인 토큰 추가 시 `DESIGNS.md` 갱신
- [ ] Server Action 추가 시 `API.md` 갱신
- [ ] 스크린샷 첨부 (UI 변경 시)

---

## 9. AI 에이전트에게 — 자주 받는 요청 처리법

### "이 페이지에 [기능]을 추가해줘"

1. PRD에서 해당 기능의 우선순위 확인 → **P0~P2 아니면** "이게 현재 스코프에 있는지 확인이 필요해요"라고 답한다
2. 필요한 테이블/컬럼이 SCHEMA에 있는지 확인 → 없으면 마이그레이션부터
3. Server Action/Query 함수가 있는지 확인 → 없으면 그것부터
4. 마지막에 UI 컴포넌트 작성

### "스타일이 좀 더 [형용사]했으면 좋겠어"

→ DESIGNS.md의 토큰 안에서만 변경한다. 새 색을 임의로 만들지 않는다. 토큰이 부족하면 사용자에게 "DESIGNS.md에 새 토큰 추가가 필요해 보입니다"라고 먼저 묻는다.

### "데이터를 좀 더 빠르게 가져올 수 없을까"

가능한 최적화 순서:
1. RSC 캐싱 (`unstable_cache` 또는 `fetch` cache)
2. `Promise.all`로 병렬화
3. DB 인덱스 추가 (SCHEMA.md 갱신)
4. `loading.tsx` + Suspense로 점진적 렌더링
5. (마지막 수단) Tanstack Query 클라이언트 캐싱

### "여기에 AI 기능 넣을 수 있어?"

PRD에 따르면 **AI는 P5+로 out of scope**. "이번 사이클에는 빠져있는 항목인데, PRD를 갱신할까요?"라고 묻는다.

---

## 10. 추가로 읽을 문서

- [`PRD.md`](./PRD.md) — 무엇을 만드는가
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — 어떻게 구조화하는가
- [`SCHEMA.md`](./SCHEMA.md) — 데이터가 어떻게 생겼는가
- [`API.md`](./API.md) — 서버와 어떻게 대화하는가
- [`DESIGNS.md`](./DESIGNS.md) — UI가 어떻게 보이는가
- [`ROADMAP.md`](./ROADMAP.md) — 언제 무엇을 만드는가

이 6개 문서가 모순될 때는 **PRD가 최종 권위**다. 다른 문서를 PRD에 맞춰 갱신한다.