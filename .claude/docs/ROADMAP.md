# ROADMAP.md — TeamBoard 개발 로드맵

> 단계별 마일스톤. 각 Phase는 **명확한 인수 조건(Definition of Done)**을 가진다.
> 한 Phase가 끝나기 전에 다음으로 넘어가지 않는다 — 미완성 누적이 가장 큰 리스크.

---

## 전체 일정 요약

| Phase               | 기간 | 결과물                      | DoD                                             |
| ------------------- | ---- | --------------------------- | ----------------------------------------------- |
| **0. Setup**        | 2일  | 빈 프로젝트가 배포된 상태   | localhost와 vercel preview에서 "Hello"가 보인다 |
| **1. MVP**          | 7일  | 개인 대시보드 풀 동작       | 가입→할 일 추가→체크가 끊김 없이 됨             |
| **2. Calendar**     | 4일  | Google 양방향 동기화        | TeamBoard 일정이 Google에 5초 안에 반영         |
| **3. PWA + 폴리싱** | 3일  | 데스크톱 설치 가능          | "데스크톱에 추가" + 오프라인에서 캐시 동작      |
| **4. 팀 기능**      | 7일  | 워크스페이스/초대/활동 피드 | 2계정으로 같은 워크스페이스 공유 동작           |
| **5. 베타 출시**    | 1일  | 디스콰이엇/Twitter 공개     | 외부 사용자 10명 가입                           |

**총 24일 (4주 풀타임 / 8주 사이드 프로젝트).**

---

## Phase 0 — Setup (2일)

### 목표

"개발 환경이 갖춰져 있고 첫 PR이 머지 가능한 상태."

### 작업

**Day 1 — 저장소와 기본 스택**

- [ ] GitHub 저장소 생성 (private)
- [ ] `pnpm create next-app` (App Router, TypeScript, Tailwind v4)
- [ ] Biome 설치, 기본 설정
- [ ] `tsconfig.json`에 `strict: true`, `noUncheckedIndexedAccess: true` 추가
- [ ] `.env.example`, `.gitignore` 정리
- [ ] CLAUDE.md, PRD.md 등 6개 문서 커밋

**Day 2 — DB와 인증**

- [ ] NeonDB 프로젝트 생성, 연결 문자열 받기
- [ ] Drizzle 설치, `drizzle.config.ts` 작성
- [ ] `src/db/schema.ts`의 Auth.js 4개 테이블 + `workspaces` + `workspaceMembers`만 우선 작성
- [ ] `pnpm db:generate && pnpm db:migrate` 성공
- [ ] Auth.js v5 설치, Google OAuth 클라이언트 등록 (Google Cloud Console)
- [ ] `/login` 페이지로 Google 로그인 동작
- [ ] Vercel 프로젝트 연결, 환경 변수 등록
- [ ] `main` 푸시 → 배포 → 로그인 동작 확인

### 인수 조건

- ✅ `pnpm dev` 즉시 실행
- ✅ `pnpm build` 무에러
- ✅ `pnpm typecheck` `pnpm lint` 통과
- ✅ Vercel preview URL에서 Google 로그인 → 홈으로 리다이렉트

### 학습 포인트 (Generalist 관점)

- **Neon Branch**: PR마다 자동으로 DB 브랜치가 생기는 것이 어떤 이점을 주는지 직접 체험
- **Auth.js의 세션 전략**: JWT vs Database session의 트레이드오프

---

## Phase 1 — MVP (7일)

### 목표

"혼자 쓰면서 매일 아침 여는 도구가 됨."

### 작업

**Day 3 — 나머지 스키마 + 기본 RSC**

- [ ] `tasks`, `events`, `quickLinks`, `activities` 테이블 추가
- [ ] enum 4종 추가
- [ ] 인덱스 모두 적용
- [ ] `events.createUser` 콜백에서 개인 워크스페이스 자동 생성 동작
- [ ] `(app)/dashboard/page.tsx` 빈 상태 RSC

**Day 4 — 디자인 시스템 + 레이아웃**

- [ ] `globals.css`에 `@theme`로 DESIGNS.md 토큰 매핑
- [ ] `components/ui/*` 5개 primitive (Button, Input, Checkbox, Card, Pill)
- [ ] `BottomNav`, `TopBar` 레이아웃
- [ ] 4개 라우트 (dashboard/calendar/tasks/settings) 빈 페이지

**Day 5 — 스탯 카드 + 다음 일정**

- [ ] `server/queries/dashboard.ts` 작성
- [ ] `StatCard` 컴포넌트 (4 variant: sky/mint/coral/lavender)
- [ ] `StatsGrid` 4개 카드 그리드
- [ ] `UpcomingEvents` (다음 일정 3개)
- [ ] DashboardPage에서 병렬 페치

**Day 6 — 할 일 CRUD**

- [ ] `validations/tasks.ts` Zod 스키마
- [ ] `server/actions/tasks.ts` 5개 액션
- [ ] `TaskInput` (인라인 추가)
- [ ] `TaskRow` + `TaskCheckbox` (옵티미스틱 토글)
- [ ] `TaskList`
- [ ] D-time / 마감 시간 표시
- [ ] 활동 로그 기록

**Day 7 — 빠른 링크**

- [ ] `validations/quick-links.ts`
- [ ] `lib/og-fetch.ts` 구현
- [ ] `server/actions/quick-links.ts`
- [ ] `AddLinkDialog` (URL 입력 → og 미리보기 → 저장)
- [ ] `QuickLinkRow` + `QuickLinkList`
- [ ] favicon 표시 (없으면 fallback initial)

**Day 8 — 반응형 + 폴리싱**

- [ ] 모바일 (≤768): 단일 컬럼, 4-stat을 2×2로
- [ ] 태블릿 (768~1023): 1:1 좌우
- [ ] 데스크톱 (1024+): 1.2:1 좌우
- [ ] 빈 상태 UI 4종 (할 일 없음/일정 없음/링크 없음/활동 없음)
- [ ] 로딩 skeleton (스탯 카드, 리스트)

**Day 9 — 본인이 매일 써보는 날**

- [ ] 본인 데이터로 하루 종일 사용
- [ ] 마찰 지점 메모
- [ ] 발견된 버그 수정 (Day 10에 다시 안 함)

### 인수 조건

- ✅ 신규 가입자가 30초 안에 첫 할 일 추가 완료
- ✅ 할 일 토글이 100ms 안에 시각적 반응
- ✅ 새로고침 시 1초 안에 모든 데이터 표시
- ✅ Lighthouse 성능 점수 90+ (모바일)
- ✅ TypeScript strict mode 에러 0개

### 학습 포인트

- **RSC vs Client Component 분기점**: 어디서 `'use client'`를 그어야 하는지 감각 기르기
- **`useOptimistic` + `useTransition`**: React 19 신규 패턴
- **Drizzle 트랜잭션**: 활동 로그를 함께 쓸 때 일관성 보장

---

## Phase 2 — Google Calendar 통합 (4일)

### 목표

"Google Calendar를 안 보고 TeamBoard만 봐도 일정 관리가 됨."

### 작업

**Day 10 — OAuth Scope 확장 + 첫 동기화**

- [ ] Google Cloud Console에서 Calendar API 활성화
- [ ] Auth.js Google provider scope에 `calendar.events` 추가
- [ ] 기존 사용자 재로그인 유도 (settings에 "Calendar 권한 부여" 버튼)
- [ ] `lib/google/client.ts` (OAuth2 클라이언트, 토큰 자동 갱신)
- [ ] 가입 직후 일회성 import (지난 30일 ~ 앞으로 90일)

**Day 11 — 양방향 쓰기**

- [ ] `events` 테이블 source/googleEventId 컬럼 활용
- [ ] `server/actions/events.ts` 작성 (createEvent → Google 동시 호출)
- [ ] update/delete도 동일 패턴
- [ ] Google 호출 실패 시 native만 반영 + 로그
- [ ] 캘린더 페이지에 "Google 동기화 실패" 배너 (재시도 버튼)

**Day 12 — Push Notification (Webhook)**

- [ ] Calendar Watch API로 push 채널 등록
- [ ] `/api/google/webhook` 핸들러
- [ ] 토큰 검증, 비동기 처리
- [ ] `syncCalendarChanges` 함수로 변경분만 동기화
- [ ] `google_sync_tokens` 테이블 추가 (sync token 저장)

**Day 13 — 미니 캘린더 위젯**

- [ ] `MiniCalendar` 월간 뷰 컴포넌트
- [ ] 일정 있는 날 점 표시 (Google 컬러 매핑)
- [ ] 셀 클릭 → 해당 일 일정 popover
- [ ] ‹ › 월 네비게이션
- [ ] DESIGNS.md의 8.5 패턴 정확히 따르기

### 인수 조건

- ✅ TeamBoard에서 만든 일정이 Google Calendar에 5초 안에 보임
- ✅ Google에서 만든 일정이 30초 안에 TeamBoard에 보임 (webhook 기반)
- ✅ 토큰 만료 후 자동 갱신 동작
- ✅ Calendar API 쿼터 초과 시 graceful degradation (native만 동작)

### 학습 포인트

- **OAuth refresh token 흐름**: 잊기 쉬운 핵심 개념
- **Webhook 검증**: 외부에서 호출되는 엔드포인트의 보안
- **Eventual consistency**: 양방향 동기화에서 누가 source of truth인가

---

## Phase 3 — PWA + 폴리싱 (3일)

### 목표

"진짜 앱처럼 느껴진다."

### 작업

**Day 14 — PWA 설치 가능**

- [ ] `manifest.json` 작성
- [ ] 앱 아이콘 192/512 PNG 생성 (브랜드 퍼플 배경에 흰 T)
- [ ] `sw.js` 작성 (정적 자산 캐싱, /dashboard 네트워크-우선)
- [ ] `layout.tsx`에서 SW 등록
- [ ] Chrome에서 "데스크톱에 추가" 동작 확인
- [ ] iOS Safari "홈 화면에 추가" 확인

**Day 15 — 알림 + 키보드**

- [ ] 마감 임박 할 일 알림 (브라우저 Notification API)
- [ ] 회의 5분 전 알림
- [ ] Cmd+K 검색 (할 일/일정/링크 통합)
- [ ] J/K로 할 일 리스트 네비게이션
- [ ] X로 할 일 토글

**Day 16 — 다크 모드 + 디테일**

- [ ] 시스템 설정 따라가기 + 수동 토글
- [ ] DESIGNS.md 토큰의 다크 모드 매핑
- [ ] 빈 상태 일러스트 (간단 SVG)
- [ ] 토스트 알림 시스템
- [ ] 에러 바운더리 메시지 한국어

### 인수 조건

- ✅ Chrome에서 PWA 설치 후 독립 윈도우 실행
- ✅ 오프라인 상태에서 캐시된 데이터 표시
- ✅ 다크 모드에서 모든 텍스트 가독성 확보
- ✅ 키보드만으로 모든 핵심 작업 가능

### 학습 포인트

- **Service Worker lifecycle**: install → activate → fetch
- **Notification permission UX**: 너무 일찍 묻지 말기

---

## Phase 4 — 팀 기능 (7일)

### 목표

"2~3명 팀이 함께 쓸 수 있다."

### 작업

**Day 17 — 워크스페이스 생성/전환**

- [ ] `createWorkspace` action
- [ ] settings에서 워크스페이스 목록 + 생성 버튼
- [ ] TopBar에 워크스페이스 셀렉터
- [ ] 활성 워크스페이스 ID를 세션/쿠키에 저장

**Day 18 — 멤버 초대**

- [ ] `inviteMember` action
- [ ] 초대 모달 (이메일 입력 + 역할 선택)
- [ ] 멤버 목록 페이지
- [ ] 역할 변경 / 멤버 제거

**Day 19 — 공유 데이터**

- [ ] 할 일 담당자 지정 UI (@assignee 셀렉터)
- [ ] 할 일 필터 (내 것 / 전체)
- [ ] 빠른 링크 isShared 토글
- [ ] 공유 / 개인 섹션 분리

**Day 20 — 활동 피드**

- [ ] `ActivityFeed` 컴포넌트 (실시간성: 30초 폴링 P3)
- [ ] 활동 텍스트 한국어화 ("민지님이 PRD를 완료했어요")
- [ ] 활동 클릭 시 해당 객체로 이동

**Day 21 — 권한 격리**

- [ ] 모든 query에 `workspaceId` 필터 검증
- [ ] `requireWorkspaceMember` 모든 action 적용
- [ ] 다른 워크스페이스 데이터 접근 시도 → 403

**Day 22 — 멀티 계정 테스트**

- [ ] 2개 Google 계정으로 같은 워크스페이스 가입
- [ ] 한쪽 변경 → 다른 쪽 새로고침 시 반영 확인
- [ ] 권한 (admin/member) 동작 확인
- [ ] 데이터 격리 (다른 워크스페이스가 안 보임) 확인

**Day 23 — 알림 + 멘션**

- [ ] @멘션으로 할당
- [ ] 할당된 사람에게 알림 (in-app 토스트 + 옵션 시 이메일)
- [ ] 마감 알림이 담당자에게만

### 인수 조건

- ✅ 새 워크스페이스 생성 + 멤버 1명 초대까지 1분 이내
- ✅ 활동 피드가 실제 행위와 일관성 있게 표시
- ✅ 보안: 다른 워크스페이스 데이터 절대 노출 없음

### 학습 포인트

- **Multi-tenancy**: 한 DB에 여러 조직 데이터 + 격리
- **권한 모델**: RBAC의 가장 단순한 형태
- **활동 로그 디자인**: 어디까지 기록할지의 트레이드오프

---

## Phase 5 — 베타 출시 (1일)

### 목표

"외부 사용자에게 던진다."

### 작업

**Day 24**

- [x] 랜딩 페이지 (`/`) — 한 화면 hero + 3개 기능 카드 + Google 로그인 CTA
- [x] Privacy Policy / Terms (간단 버전, GitHub Gist 링크 OK)
- [x] Vercel Analytics 연결
- [x] PostHog 또는 Plausible 이벤트 트래킹 (가입, 첫 할 일, Calendar 연동)
- [ ] 디스콰이엇 글 작성: "팀이 매일 아침 처음 여는 한 페이지를 만들었어요" (`.claude/docs/LAUNCH.md` 초안 작성)
- [ ] Twitter 스레드: 기능 GIF 3개 (대시보드 / 캘린더 동기화 / PWA 설치) (`.claude/docs/LAUNCH.md` 초안 작성)
- [ ] 5명에게 직접 DM (지인 팀 리드) (`.claude/docs/LAUNCH.md` 템플릿 작성)

### 인수 조건

- ✅ 24시간 안에 외부 가입자 10명
- ✅ 7일 안에 1명이라도 다음 날 재방문
- ✅ 크리티컬 버그 0개

---

## 출시 후 — 성장 / 수익화 단계 (5주차+)

이 부분은 **사용자 피드백을 받고 결정**한다. PRD의 P3, P4 기능 중 우선순위 재조정.

### 1주차 트랙

- 사용자 인터뷰 5명 (15분씩)
- "어떤 기능 때문에 떠났는가" 파악
- 가장 큰 마찰 1개 수정

### 2주차 트랙

- 주간 리포트 (P3) 또는 결제 플랜 (P4) 중 택1
- A/B 테스트 인프라 구축

### 3주차 트랙

- 결제 통합 (Stripe 또는 Toss Payments)
- 무료/Pro/Team 플랜 출시

---

## 의사결정 일지 (Decision Log)

큰 의사결정은 여기에 한 줄로 기록한다.

| 일자       | 결정                         | 근거                    | 대안 거부 사유                |
| ---------- | ---------------------------- | ----------------------- | ----------------------------- |
| 2026-04-28 | Drizzle 채택                 | 번들 크기, edge 호환    | Prisma는 RSC에서 무거움       |
| 2026-04-28 | NeonDB 채택                  | 무료 티어 + 자동 브랜치 | Supabase는 기능 과잉          |
| 2026-04-28 | Auth.js v5 채택              | OSS, Google scope 자유  | Clerk은 유료, lock-in         |
| 2026-04-28 | Tailwind v4 채택             | CSS-first config 단순함 | v3는 곧 legacy                |
| 2026-04-28 | PWA 우선, 네이티브 앱 후순위 | 출시 속도               | iOS 앱은 4주에 불가능         |
| 2026-04-28 | Google만 우선 (Microsoft X)  | 타깃 사용자 90% Google  | 양쪽 지원은 동기화 복잡도 2배 |

---

## 리스크와 대응

| 리스크                       | 트리거                        | 대응                                  |
| ---------------------------- | ----------------------------- | ------------------------------------- |
| Calendar API 쿼터 초과       | 가입자 1000명+                | Webhook 우선, 폴링 제거, 캐싱 강화    |
| Auth.js v5 breaking change   | 마이너 업데이트               | major 버전 고정, 변경시 PR 분리       |
| Neon 연결 한도 (100)         | 동시 접속 100+                | 연결 풀링 점검, paid tier 검토        |
| 무료만 쓰고 결제 0           | 출시 30일차 결제 0건          | 무료 티어 락인 강화 (할 일 50개 등)   |
| 비슷한 도구 출시 (Notion 등) | Notion이 위젯형 대시보드 출시 | Calendar 양방향에 집중, 한국어 사용성 |

---

## 다음 마일스톤 체크포인트

```
[X] Phase 0  완료 ____년 __월 __일
[ ] Phase 1  완료 ____년 __월 __일
[ ] Phase 2  완료 ____년 __월 __일
[ ] Phase 3  완료 ____년 __월 __일
[ ] Phase 4  완료 ____년 __월 __일
[ ] Phase 5  완료 ____년 __월 __일

베타 가입자: ___ 명
WAU: ___ 명
유료 전환: ___ 명
```

---

이 로드맵은 **시작점이지 약속이 아니다.** 매 Phase 종료 시 다음 Phase의 범위를 재검토한다.
