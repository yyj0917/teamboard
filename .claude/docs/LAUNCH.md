# LAUNCH.md — Phase 5 베타 출시 실행 노트

## 코드 준비 상태

- `/` 공개 랜딩 페이지: 비로그인에게 hero/기능 카드/CTA 표시, 로그인 사용자는 `/dashboard` 리다이렉트
- `/privacy`, `/terms`: 비로그인 접근 가능한 공개 정책 페이지
- `/settings`: 데이터 다운로드, 계정 영구 삭제, 분석 수집 거부 토글
- Analytics: Vercel Analytics, Speed Insights, PostHog 이벤트 헬퍼 연결
- 핵심 이벤트: task/event/link/workspace/member/PWA/Google Calendar 흐름 기록

## 환경 변수

```bash
NEXT_PUBLIC_POSTHOG_KEY="phc_..."
NEXT_PUBLIC_POSTHOG_HOST="https://app.posthog.com"
NEXT_PUBLIC_APP_URL="https://teamboard.app"
```

## 디스콰이엇 초안

제목: 팀이 매일 아침 처음 여는 한 페이지를 만들었어요

저희 팀은 매일 아침 Notion, Slack, Google Calendar, GitHub, Figma를 각각 열어야 그날 무엇을 해야 하는지 겨우 파악했습니다. "오늘 우리 팀이 뭐 하지?"에 답하는 한 화면이 없었습니다.

그래서 TeamBoard를 만들었습니다.

핵심은 세 가지입니다.

1. 한 화면에 다: 오늘 일정, 할 일, 자주 쓰는 링크, 팀 활동을 스크롤 없이 봅니다.
2. 양방향 Google Calendar: TeamBoard에서 만든 일정도 Google에 반영됩니다.
3. 데스크톱 앱처럼 쓰는 PWA: 브라우저 탭이 아니라 독립 창으로 띄워 매일 아침 바로 확인합니다.

베타라 무료이고 Google 계정만 있으면 30초 안에 시작할 수 있습니다. 피드백은 특히 첫 5분의 마찰, 매일 쓸 수 있을지, 빠진 기능 중 가장 아쉬운 것을 듣고 싶습니다.

링크: https://teamboard.app

## Twitter/X 스레드 초안

1. 팀이 매일 아침 처음 여는 한 페이지를 만들었습니다. TeamBoard 베타를 공개합니다.
2. 만든 이유: 매일 아침 여러 도구를 열어 "오늘 뭐 하지"를 파악하는 마찰을 줄이고 싶었습니다.
3. 핵심 1: 한 화면에 다. 오늘 일정, 할 일, 빠른 링크, 팀 활동 피드.
4. 핵심 2: 양방향 Google Calendar. TeamBoard에서 만든 일정도 Google에 반영됩니다.
5. 핵심 3: PWA 데스크톱 앱. 브라우저 탭이 아니라 독립 창으로 띄웁니다.
6. 스택: Next.js 15, React 19, Drizzle, Neon, Auth.js v5, Tailwind v4, Vercel.
7. 베타입니다. 무료이고 Google 계정으로 시작할 수 있습니다. 피드백 부탁드립니다.

## 직접 DM 템플릿

안녕 [이름],

팀 업무 대시보드 TeamBoard 베타를 열었어. 오늘 일정, 할 일, 자주 쓰는 링크를 한 화면에서 보고 Google Calendar와도 동기화하는 도구야.

링크: https://teamboard.app

10분만 써보고 첫 사용에서 막힌 지점이나 매일 쓸 만큼 괜찮은지 솔직하게 알려주면 큰 도움이 돼.

## 출시 후 24시간 체크

- PostHog 실시간 이벤트 확인
- Vercel Function 로그와 빌드 상태 확인
- 가입자 수 10명 이상
- `task_created` 발생 사용자 비율
- Google Calendar 연동률
- 크리티컬 버그 발견 시 1시간 내 hotfix
