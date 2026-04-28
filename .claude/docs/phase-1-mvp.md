# Phase 1 — MVP (7일)

> 목표: **혼자 쓰면서 매일 아침 여는 도구가 됨.**
> Phase 0과 달리 여기서부터는 진짜 비즈니스 로직과 UI가 들어온다. 한 단위마다 직접 동작 확인을 빼먹지 말 것.

---

## 1.1 도메인 스키마 추가

**소요 시간**: ~1h
**선행 조건**: Phase 0 완료
**참고 문서**: SCHEMA.md (§3 전체)

### 프롬프트

```
TeamBoard Phase 1.1을 시작합니다.

Phase 0에서 Auth.js 4종 + workspaces, workspaceMembers 만 만들었습니다.
이제 SCHEMA.md §3을 따라 나머지 도메인 테이블을 추가합니다.

1. src/db/schema.ts에 다음을 추가:
   - 누락된 enum: taskStatusEnum, taskPriorityEnum, eventSourceEnum, activityActionEnum, activityTargetEnum
   - 테이블: tasks, events, quickLinks, activities
   - 각 테이블의 인덱스 (SCHEMA.md에 명시된 모든 인덱스)
   - relations: tasksRelations, eventsRelations, quickLinksRelations, activitiesRelations
   - 기존 usersRelations, workspacesRelations 갱신 (새 테이블들 포함)
   - inferred types: Task, NewTask, Event, NewEvent, QuickLink, NewQuickLink, Activity, NewActivity

2. events 테이블의 partial unique index 주의:
   - googleEventId IS NOT NULL 인 행에 대해서만 unique
   - 이건 drizzle의 `.where(sql\`...\`)` 구문으로 표현
   - sql import 누락 안 되도록

3. pnpm db:generate 실행 → 마이그레이션 파일 생성
4. 생성된 SQL 검토 (특히 partial index 부분)
5. pnpm db:migrate 실행
6. pnpm db:studio 에서 새 테이블 확인

7. src/db/seed.ts 작성 (SCHEMA.md §8):
   - 본인 계정으로 이미 가입한 상태이므로, 본인 user 찾아서 워크스페이스에 샘플 데이터 추가
   - 또는 기존 personal workspace를 찾아서 거기에 샘플 task 3-5개, quick link 3-4개 추가
8. package.json에 "db:seed": "tsx src/db/seed.ts" 추가
9. pnpm db:seed 실행해서 본인 워크스페이스에 데이터 들어가는지 확인

10. Drizzle Studio에서 다음 확인:
    - tasks 6개 컬럼 (id, workspaceId, creatorId, assigneeId, title, description, status, priority, dueAt, completedAt, position, createdAt, updatedAt)
    - events 컬럼 모두 (특히 googleEventId, googleEtag, googleSyncedAt 포함)
    - 인덱스 모두 적용

문제 있으면 멈추고 알려주세요. 특히 마이그레이션 SQL 안에 누락된 인덱스가 있는지 꼭 확인.
```

### 검증 기준 (DoD)

- [ ] Drizzle Studio에서 9개 테이블 모두 확인
- [ ] 본인 워크스페이스에 샘플 데이터 3-5개 들어있음
- [ ] `pnpm typecheck` 무에러
- [ ] partial unique index가 SQL에 정확히 표현됨 (`WHERE google_event_id IS NOT NULL`)

### 다음 단계
→ 1.2 Tailwind v4 + 디자인 토큰

---

## 1.2 Tailwind v4 + 디자인 토큰

**소요 시간**: ~2h
**선행 조건**: 1.1 완료
**참고 문서**: DESIGNS.md (§12 토큰), CLAUDE.md (§4.5 스타일링)

### 프롬프트

```
TeamBoard Phase 1.2를 시작합니다.

DESIGNS.md §12 토큰을 Tailwind v4 globals.css에 매핑합니다.
이 단계에서 코드에 raw hex 색이 절대 들어가면 안 됩니다.

1. src/app/globals.css 작성:

@import "tailwindcss";

@theme {
  /* Surface Pastels */
  --color-sky-bg: #E8F1FE;
  --color-sky-text: #1E5FCC;
  --color-sky-accent: #4B89F0;

  --color-mint-bg: #E6F4EA;
  --color-mint-text: #1E7E3C;
  --color-mint-accent: #34A853;

  --color-coral-bg: #FCEBE2;
  --color-coral-text: #C44A1F;
  --color-coral-accent: #F08560;

  --color-lavender-bg: #F1EAFB;
  --color-lavender-text: #6B4BC8;
  --color-lavender-accent: #9479E0;

  /* Pills */
  --color-pill-blue: #4B7BEC;
  --color-pill-blue-deep: #3F5FC9;

  /* Brand */
  --color-brand-from: #7B6FF0;
  --color-brand-to: #A593F2;

  /* Neutrals */
  --color-bg-page: #F7F8FA;
  --color-bg-surface: #FFFFFF;
  --color-bg-subtle: #F2F4F7;
  --color-text-primary: #1F2937;
  --color-text-secondary: #6B7280;
  --color-text-tertiary: #9CA3AF;
  --color-border-default: #EAECEF;
  --color-border-subtle: #F2F4F7;

  /* Status */
  --color-urgent: #DC4A2D;

  /* Radius */
  --radius-card: 14px;
  --radius-panel: 20px;
  --radius-page: 24px;

  /* Font */
  --font-sans: 'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
}

body {
  background: var(--color-bg-page);
  color: var(--color-text-primary);
  font-family: var(--font-sans);
}

2. Pretendard 웹폰트 추가:
   - public/fonts/ 에 Pretendard Variable 다운로드 (또는 CDN 사용)
   - globals.css에 @font-face 선언 또는 layout.tsx에서 next/font 사용
   - 권장: pnpm add pretendard 후 import (npm 패키지 있음)

3. src/lib/utils.ts 작성:
   - cn() 함수 (clsx + tailwind-merge)
   - pnpm add clsx tailwind-merge

4. src/components/ui/Button.tsx 작성:
   - variant: 'primary' | 'secondary' | 'ghost'
   - size: 'sm' | 'md' | 'lg'
   - DESIGNS.md §6 그림자 거의 없음 원칙 준수
   - 라운드 var(--radius-card) 또는 더 작게

5. src/components/ui/Input.tsx 작성:
   - 기본 input 스타일링
   - 라운드 10px
   - 포커스 시 border 색만 변화

6. src/components/ui/Checkbox.tsx 작성:
   - 18×18 px
   - 비활성: border 1.5px var(--color-border-default)
   - 활성: bg var(--color-mint-accent) + 흰색 체크 SVG

7. src/components/ui/Card.tsx 작성:
   - props: variant 'surface' | 'sky' | 'mint' | 'coral' | 'lavender'
   - surface = 흰 배경 + 0.5px border
   - 나머지는 해당 파스텔 bg
   - 패딩 20px 24px
   - 라운드 var(--radius-panel)

8. src/components/ui/TimePill.tsx 작성:
   - DESIGNS.md §8.2의 Time Pill 패턴
   - bg: var(--color-pill-blue), 텍스트 흰색
   - padding 10px 14px, radius 6px, font 12px/500
   - props: time (string), variant ('default' | 'deep' | 'mint' | 'coral')

9. /dashboard 페이지에 위 컴포넌트들의 샘플 갤러리 만들기 (임시):
   - 다양한 variant 보이게
   - 본인이 눈으로 확인하면서 토큰 일치 확인

10. 검증:
    grep -r "#[0-9a-fA-F]\{6\}" src/components/ src/app/ --include="*.tsx" --include="*.ts"
    → globals.css 외에는 결과 없어야 함

11. 혹시 결과 나오면 모두 토큰으로 교체

작업 끝나면 ui/* 컴포넌트 리스트와 화면 캡처(말로 묘사) 알려주세요.
```

### 검증 기준 (DoD)

- [ ] globals.css에 모든 토큰 정의됨
- [ ] Button, Input, Checkbox, Card, TimePill 5개 primitive 동작
- [ ] tsx 파일에 raw hex 색 0개 (grep 통과)
- [ ] /dashboard 임시 갤러리에서 시각적으로 DESIGNS.md 톤이 나옴
- [ ] git 커밋: `feat(ui): add design tokens + 5 primitives`

### 다음 단계
→ 1.3 레이아웃 셸

---

## 1.3 레이아웃 셸 (TopBar + BottomNav)

**소요 시간**: ~2h
**선행 조건**: 1.2 완료
**참고 문서**: DESIGNS.md (§8.7 BottomNav, §9 레이아웃)

### 프롬프트

```
TeamBoard Phase 1.3을 시작합니다.

(app) 라우트 그룹의 공통 레이아웃을 만듭니다.

1. src/components/layout/TopBar.tsx (RSC):
   - 좌측: TeamBoard 로고 텍스트 (브랜드 퍼플 색)
   - 가운데: 오늘 날짜 ("2026년 4월 28일 화요일")
   - 우측: 사용자 아바타 (이미지 또는 이니셜 fallback)
   - 높이 56px, padding 16px 24px
   - 배경: 흰색, 하단에 0.5px border
   - 모바일에서는 가운데 날짜 숨김

2. src/components/layout/BottomNav.tsx ('use client'):
   - DESIGNS.md §8.7 정확히 따르기
   - 6개 탭: 홈(Sky), 캘린더(Coral), 할 일(Mint), 팀원(Lavender), 리포트(Sky), 설정(Gray)
   - 활성 탭: 카테고리 파스텔 bg + accent 텍스트 색
   - 비활성: 투명 + text-secondary
   - usePathname으로 활성 탭 판별
   - 각 탭 클릭 시 해당 경로로 이동
   - 데스크톱(≥1024px)에서는 좌측 사이드바로, 모바일에서는 하단 고정
   - 일단 좌측 사이드바 모드만 구현, 모바일 대응은 1.7에서

3. src/app/(app)/layout.tsx 갱신:
   - 인증 체크는 그대로
   - Layout: 좌측 60-72px BottomNav (사이드바 모드), 우측 메인
   - 메인 안에 TopBar + children
   - max-width 1280px, 가운데 정렬, padding 24px

4. /dashboard, /calendar, /tasks, /settings 4개 라우트의 page.tsx 빈 페이지로 생성
   - 각각 그냥 <h1>{페이지 이름}</h1> 만

5. 4개 탭을 클릭하면 각 페이지로 이동, 활성 탭이 시각적으로 구분되는지 확인

6. 모바일 뷰포트 (DevTools)에서는 일단 깨져 보여도 OK (1.7에서 처리)

작업 끝나면 데스크톱에서 4개 페이지 클릭하며 네비 동작 확인 결과 알려주세요.
```

### 검증 기준 (DoD)

- [ ] 4개 페이지 전환 시 활성 탭이 정확히 표시
- [ ] TopBar에 사용자 아바타 + 한국어 날짜
- [ ] DESIGNS.md 토큰만 사용 (raw hex 0개)
- [ ] git 커밋: `feat(layout): add app shell with sidebar nav`

### 다음 단계
→ 1.4 대시보드 — 스탯 + 다음 일정

---

## 1.4 대시보드 — 스탯 카드 + 다음 일정

**소요 시간**: ~2h
**선행 조건**: 1.3 완료
**참고 문서**: SCHEMA.md (§6.2, §6.3), API.md (§9), DESIGNS.md (§8.1, §8.2)

### 프롬프트

```
TeamBoard Phase 1.4를 시작합니다.

대시보드의 스탯 카드 4개와 다음 일정 위젯을 만듭니다. 이 단계에서는 데이터를 RSC에서 직접 페치합니다.

1. src/server/queries/dashboard.ts 작성:
   - SCHEMA.md §6.2의 getDashboardStats (4개 카운트 병렬)
   - SCHEMA.md §6.3의 getUpcomingEvents
   - SCHEMA.md §6.4의 getTodayTasks
   - 모두 react cache()로 래핑 (API.md §9 참고)

2. src/components/features/dashboard/StatCard.tsx (RSC):
   - DESIGNS.md §8.1 정확히 따르기
   - props: { label: string, value: number, unit: string, hint?: string, variant: 'sky' | 'mint' | 'coral' | 'lavender', icon: ReactNode }
   - icon은 lucide-react에서 가져오기 (lucide-react 설치)
   - DESIGNS.md §7의 컬러 매핑:
     - sky: Calendar 아이콘
     - mint: CheckCircle 아이콘
     - coral: Flag 아이콘
     - lavender: Trophy 아이콘
   - 숫자는 32px 600, 단위는 14px 400
   - hint는 있을 때만 12px secondary

3. src/components/features/dashboard/StatsGrid.tsx (RSC):
   - 4개 StatCard를 grid-cols-4 gap-3로 배치
   - 데이터를 받아서 4개 카드 렌더
   - props: { stats: DashboardStats }

4. src/components/features/dashboard/UpcomingEvents.tsx (RSC):
   - DESIGNS.md §8.2 List Row 패턴
   - 각 행: TimePill (좌) + 타이틀/부제 (가운데) + D-time (우)
   - D-time 계산: date-fns의 formatDistanceToNowStrict(startAt, { locale: ko, addSuffix: false })
   - pnpm add date-fns
   - 빈 상태: "오늘 일정이 없어요" 메시지 (작은 회색)
   - 헤더: "다음 일정" + "+ 일정 추가" 버튼 (실제 동작은 다음 단계)

5. src/app/(app)/dashboard/page.tsx 갱신:
   - 인증 체크 (이미 layout에서 하지만 user 받기 위해)
   - workspaceId = session.user.activeWorkspaceId
   - Promise.all로 stats + events 병렬 페치
   - StatsGrid + UpcomingEvents 배치 (오늘의 할 일은 1.5에서)
   - layout: stats 위, 그 아래 grid-cols-2 (왼쪽 events, 오른쪽 비워둠)

6. 데이터가 안 보이면:
   - seed 데이터의 startAt이 미래인지 확인 (과거면 다음 일정 안 잡힘)
   - workspaceId가 정확한지 확인

7. loading.tsx, error.tsx 4개 라우트에 추가 (단순 한 줄 텍스트):
   - dashboard/loading.tsx: 스켈레톤 (스탯 카드 4개 회색 박스)
   - dashboard/error.tsx: ARCHITECTURE.md §7.3 패턴

8. 동작 확인:
   - 새로고침 → 1초 안에 데이터 보임
   - 스탯 4개 카드 모두 정확한 카운트
   - 다음 일정 D-time이 한국어로

이 단계에서 API.md의 react cache() 패턴 동작 확인 — 같은 페이지 안에서 같은 쿼리가 여러 번 호출돼도 한 번만 실행되어야 함.
```

### 검증 기준 (DoD)

- [ ] 대시보드 첫 진입 < 1초
- [ ] 스탯 4개 카드 정확한 카운트
- [ ] 다음 일정 위젯에 시간 칩 + D-time 표시
- [ ] 빈 상태 메시지 동작 (이벤트 0개일 때)
- [ ] DESIGNS.md 톤 일치 (눈으로 검증)
- [ ] git 커밋: `feat(dashboard): add stats grid + upcoming events`

### 다음 단계
→ 1.5 할 일 CRUD

---

## 1.5 할 일 CRUD (Server Action + 옵티미스틱)

**소요 시간**: ~3h
**선행 조건**: 1.4 완료
**참고 문서**: API.md (§3.1, §5.1), ARCHITECTURE.md (§3.4 옵티미스틱)

### 프롬프트

```
TeamBoard Phase 1.5를 시작합니다. MVP의 핵심 기능입니다.

1. src/lib/validations/tasks.ts 작성 (API.md §3.1 그대로 복사):
   - createTaskInput, updateTaskInput, toggleTaskInput, deleteTaskInput, reorderTasksInput

2. src/server/actions/tasks.ts 작성 (API.md §5.1 그대로 복사):
   - createTask: 트랜잭션 내에서 task 삽입 + activities 로그 + position max+1
   - updateTask: ownership 체크 후 update
   - toggleTask: status 토글 + completedAt 갱신 + activity 로그
   - deleteTask: 삭제 + activity 로그
   - reorderTasks: orderedIds로 position 일괄 업데이트
   - 모든 액션 첫 줄에 requireAuth 호출
   - 모든 mutation 후 revalidatePath('/dashboard'), revalidatePath('/tasks')

3. src/components/features/tasks/TaskRow.tsx ('use client'):
   - DESIGNS.md §8.3 정확히 따르기
   - 좌측: Checkbox (1.2의 ui/Checkbox 재사용)
   - 가운데: title (완료 시 line-through + opacity 50%)
   - 우측: 마감 시간 (마감 임박 시 var(--color-urgent))
   - props: { task: Task }
   - 체크박스 토글 시 useOptimistic + useTransition으로 즉시 반응

4. src/components/features/tasks/TaskInput.tsx ('use client'):
   - DESIGNS.md §8.3 마지막 행의 점선 인풋 패턴
   - 점선 보더 1px dashed var(--color-border-default), 라운드 8px, padding 10px
   - 좌측 + 아이콘 (text-tertiary)
   - input placeholder "새로운 할 일 추가하기..."
   - Enter 키로 createTask 호출
   - useTransition으로 isPending 동안 disabled
   - 성공 시 input clear

5. src/components/features/tasks/TodayTasks.tsx (RSC):
   - 헤더: "오늘의 할 일" + "{완료}/{전체} 완료" (우측)
   - TaskRow 리스트
   - 가장 아래에 TaskInput
   - 빈 상태: "오늘 할 일이 없어요. 새로 추가해보세요!"

6. src/app/(app)/dashboard/page.tsx 갱신:
   - getTodayTasks 호출 추가 (Promise.all에)
   - UpcomingEvents 옆에 TodayTasks 배치 (grid-cols-2 우측)

7. 동작 확인 시나리오:
   a. 인풋에 "테스트 할 일" 타이핑 + Enter → 즉시 리스트에 추가
   b. 체크박스 클릭 → 100ms 안에 line-through (옵티미스틱)
   c. 새로고침 → 변경사항 유지
   d. 다른 탭에서 같은 페이지 → 새로고침 시 동기화 (DB만 통한 동기화)
   e. activities 테이블에 'created'/'completed' 로그 들어가는지 확인 (Drizzle Studio)

8. 마감 임박 표시:
   - dueAt이 오늘 안이면 시간 색이 var(--color-urgent)
   - dueAt이 미래면 secondary
   - dueAt이 없으면 시간 표시 안 함

9. 정렬:
   - getTodayTasks가 ORDER BY position ASC, due_at ASC 따르는지 확인 (SCHEMA.md §6.4)

10. 추가/삭제(우클릭 메뉴 X, 일단 X 버튼)도 동작하는지 확인:
    - TaskRow 우측에 hover 시 작은 X 버튼 (text-tertiary)
    - 클릭 시 deleteTask

이 단계가 가장 중요합니다. 옵티미스틱 업데이트가 정확히 동작해야 합니다 — DB 응답을 기다리지 않고 UI가 즉시 반응해야 함.
```

### 검증 기준 (DoD)

- [ ] 인풋 → Enter → 즉시 리스트 추가
- [ ] 체크박스 토글 < 100ms 시각 반응
- [ ] 마감 임박 시간이 빨간색
- [ ] activities 테이블에 활동 로그 자동 기록
- [ ] 새로고침 후 데이터 유지
- [ ] git 커밋: `feat(tasks): add CRUD with optimistic toggle`

### 다음 단계
→ 1.6 빠른 링크 + OG 추출

---

## 1.6 빠른 링크 + OG 추출

**소요 시간**: ~2h
**선행 조건**: 1.5 완료
**참고 문서**: API.md (§3.3, §5.2, §8), DESIGNS.md (§8.4)

### 프롬프트

```
TeamBoard Phase 1.6을 시작합니다.

1. pnpm add node-html-parser

2. src/lib/og-fetch.ts 작성 (API.md §8 그대로):
   - 5초 타임아웃
   - og:title, og:description, og:image, favicon 추출
   - favicon은 /favicon.ico fallback

3. src/lib/validations/quick-links.ts 작성 (API.md §3.3)

4. src/server/actions/quick-links.ts 작성 (API.md §5.2):
   - createQuickLink: og 자동 추출 + position max+1
   - updateQuickLink, deleteQuickLink (tasks와 동일 패턴)

5. src/server/queries/quick-links.ts 작성:
   - getQuickLinks(workspaceId, userId): 본인 링크 + isShared 링크 union, position 정렬

6. src/app/api/og/route.ts 작성 (API.md §6.4):
   - GET /api/og?url=...
   - 인증 필수
   - og 데이터 반환

7. src/components/features/quick-links/QuickLinkRow.tsx (RSC):
   - DESIGNS.md §8.4 정확히 따르기
   - favicon 32×32 라운드 10px (이미지 또는 이니셜 fallback)
   - 사이트명 13px 500
   - URL 11px text-tertiary
   - 우측: 외부 링크 화살표 (lucide ExternalLink)
   - 행 호버 시 bg var(--color-bg-subtle)
   - 클릭 시 새 탭으로 열기

8. src/components/features/quick-links/AddLinkDialog.tsx ('use client'):
   - shadcn/ui 스타일 다이얼로그 (자체 구현 또는 라이브러리)
   - URL 입력 → blur 시 /api/og 호출 → og 미리보기 표시
   - 사용자가 title 수정 가능
   - "추가" 버튼으로 createQuickLink 호출

9. src/components/features/quick-links/QuickLinkList.tsx (RSC):
   - 헤더: "빠른 실행" + "+ 추가" 버튼
   - 리스트 + AddLinkDialog 트리거

10. dashboard에 통합:
    - 우측 사이드 영역에 QuickLinkList 추가
    - getQuickLinks Promise.all에 포함

11. 동작 확인:
    - + 추가 → 다이얼로그 → URL 입력 ("https://figma.com")
    - blur 시 favicon + title 자동 채워짐
    - 추가 버튼 → 리스트에 즉시 반영
    - 행 클릭 → 새 탭에서 figma.com 열림

함정:
- 일부 사이트는 og 응답이 느림 → 5초 타임아웃 후에도 링크는 저장 (fallback: hostname)
- favicon이 상대 경로일 수 있음 → URL(iconHref, parsed.origin).href로 절대 경로 변환
```

### 검증 기준 (DoD)

- [ ] URL 입력 → og 자동 추출 → 미리보기
- [ ] 추가된 링크가 dashboard에 즉시 보임
- [ ] favicon이 정확히 표시되거나 이니셜 fallback
- [ ] 행 클릭 시 새 탭으로 열림
- [ ] git 커밋: `feat(links): add quick links with OG extraction`

### 다음 단계
→ 1.7 반응형 + 빈 상태

---

## 1.7 반응형 + 빈 상태

**소요 시간**: ~2h
**선행 조건**: 1.6 완료
**참고 문서**: DESIGNS.md (§9 레이아웃)

### 프롬프트

```
TeamBoard Phase 1.7을 시작합니다. 폴리싱 단계입니다.

1. 반응형 — DESIGNS.md §9 정확히:
   - 모바일 (<768px):
     - 단일 컬럼 스택
     - StatsGrid: grid-cols-2 (2×2)
     - BottomNav: 좌측 사이드바 → 하단 고정 (fixed bottom-0)
     - TopBar: 가운데 날짜 숨김, 좌우만
     - 페이지 패딩 16px
   - 태블릿 (768~1023):
     - 1:1 좌우 분할
     - StatsGrid: grid-cols-4 유지
     - 사이드바 유지
   - 데스크톱 (≥1024):
     - 1.2:1 메인:사이드바
     - 모든 위젯 풀 레이아웃

2. layout.tsx, BottomNav.tsx, dashboard/page.tsx에 반응형 클래스 추가:
   - Tailwind: sm: md: lg: 브레이크포인트
   - BottomNav 컴포넌트 안에서 viewport 따라 mode 분기 (사이드바 vs 하단)

3. 빈 상태 컴포넌트 4종:
   - src/components/ui/EmptyState.tsx 만들기
     - props: { icon, title, description, action?: ReactNode }
     - 100×100 영역에 lucide 아이콘 (lucide-react inbox/calendar/link/check)
   - 적용:
     - UpcomingEvents: 일정 없을 때 "오늘 일정이 비어있어요" + Calendar 아이콘
     - TodayTasks: "할 일을 추가하고 시작하세요" + CheckCircle 아이콘
     - QuickLinkList: "자주 쓰는 사이트를 추가하세요" + Link 아이콘

4. 로딩 스켈레톤 — src/components/ui/Skeleton.tsx:
   - bg var(--color-bg-subtle), 라운드 var(--radius-card)
   - 펄스 애니메이션 (animate-pulse Tailwind)
   - dashboard/loading.tsx 갱신:
     - StatsGrid 자리: 4개 회색 박스
     - UpcomingEvents 자리: 3개 행 회색 박스
     - TodayTasks 자리: 5개 행 회색 박스

5. 호버 상태 정리:
   - DESIGNS.md §10: 카드 자체를 들지 않음 (translateY X), 배경색만 미세 변화
   - 모든 인터랙티브 요소에 hover:bg-bg-subtle 적용
   - transition: 150ms

6. 모바일 viewport (DevTools)에서 다음 확인:
   - 스탯 4개 → 2×2
   - 일정/할 일/링크가 세로 스택
   - 하단 네비가 fixed로 화면 하단에 고정
   - 페이지 콘텐츠가 하단 네비에 가리지 않음 (padding-bottom 추가)

7. 태블릿(iPad)에서 동작 확인

이 단계 후에 본인이 본인 폰으로 dashboard를 열어보고, 어색한 부분 메모.
```

### 검증 기준 (DoD)

- [ ] 모바일/태블릿/데스크톱 3개 viewport에서 모두 정상
- [ ] 빈 상태 4개 모두 동작 (데이터 모두 삭제 후 확인)
- [ ] 로딩 스켈레톤 자연스러움
- [ ] git 커밋: `feat(ui): responsive + empty + loading states`

### 다음 단계
→ 1.8 dogfooding

---

## 1.8 본인 dogfooding 1일

**소요 시간**: 하루 종일 (실 사용)
**선행 조건**: 1.7 완료
**참고 문서**: 없음 — 실제 사용

### 작업 내용

Cursor/Claude Code에 던질 프롬프트가 없는 단계. **본인이 직접 사용한다.**

#### 아침
- [ ] 다른 도구(노션, 캘린더 등) 안 열고 TeamBoard부터 연다
- [ ] 오늘 할 일 5개 입력
- [ ] 자주 쓰는 사이트 3-5개 빠른 링크 추가

#### 점심
- [ ] 마감 시간 설정한 할 일이 빨갛게 잘 표시되는지
- [ ] 토글 시 옵티미스틱이 자연스러운지

#### 저녁
- [ ] 마찰 지점 메모 (어디서 멈췄는가, 어디서 헷갈렸는가)
- [ ] 스마트폰으로도 사용해보기
- [ ] 발견된 버그 정리

### 발견된 버그 수정 프롬프트 템플릿

```
TeamBoard 1.8 dogfooding 중 발견된 버그를 수정합니다.

[발견된 버그 리스트 — 본인이 채워넣기]
1. ...
2. ...
3. ...

각 버그를 다음 순서로 처리해주세요:
- 가장 자주 발생/짜증나는 것부터
- 한 번에 하나씩, 수정 후 확인
- 핵심 기능 안 깨지는지 회귀 테스트

각 수정마다 별도 git 커밋으로.
```

### 검증 기준 (Phase 1 완료)

- [ ] 본인이 하루 종일 TeamBoard만으로 업무 시작 가능
- [ ] Lighthouse 성능 점수 90+ (모바일)
- [ ] `pnpm typecheck` `pnpm lint` `pnpm build` 모두 통과
- [ ] 스탯 4개, 다음 일정, 오늘의 할 일, 빠른 실행 모두 정상 동작
- [ ] git 태그: `v0.1.0-mvp`

### 다음 단계
→ Phase 2 — [phase-2-calendar.md](./phase-2-calendar.md)

---

## Phase 1 회고 질문

다음 Phase 시작 전에 본인에게 묻기:

1. **가장 좋아하는 기능은?** → Phase 2~4에서 이 정신을 유지
2. **가장 헷갈렸던 코드 부분은?** → 그 부분을 ARCHITECTURE.md / CLAUDE.md에 추가
3. **DESIGNS.md에서 부족했던 토큰은?** → DESIGNS.md 갱신 후 Phase 2 진입
4. **dogfooding 중 정말 못 견디는 마찰은?** → Phase 5(베타) 전에 반드시 해결
