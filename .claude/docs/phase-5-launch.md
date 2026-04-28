# Phase 5 — 베타 출시 (1일)

> 목표: **외부 사용자에게 던진다.**
> 24시간 안에 외부 가입자 10명. 7일 안에 1명 이상 다음 날 재방문. 크리티컬 버그 0개.
>
> 이 Phase는 코드보다 **세상에 내놓을 준비**가 핵심. 한정된 시간이니 욕심내지 말고 4개 단위만 완수.

---

## 5.1 랜딩 페이지

**소요 시간**: ~3h
**선행 조건**: Phase 4 완료
**참고 문서**: PRD.md (§1 비전, §3 핵심 가치), DESIGNS.md (전반)

### 사전 정리 (수동)

지금까지 `/`는 dashboard로 리다이렉트되거나 비어있을 거다. 비로그인 방문자가 처음 만나는 화면이 필요하다.

### 프롬프트

```
TeamBoard Phase 5.1을 시작합니다.

비로그인 방문자가 처음 보는 랜딩 페이지를 만듭니다. 한 화면에 다 들어가는 단순한 구조 — 어차피 사용자는 5초 안에 결정합니다.

1. middleware.ts 갱신:
   - 비로그인 사용자가 / 로 오면 그대로 통과 (기존엔 /login으로 리다이렉트했을 수도)
   - 로그인 사용자가 / 로 오면 /dashboard로 리다이렉트
   - /login은 비로그인만 (로그인 상태면 /dashboard)

2. src/app/page.tsx 작성 (RSC):

   레이아웃 구조 (한 화면, 스크롤 거의 없음):

   [Hero 섹션 — 약 60vh]
   - 좌측 (60% 너비):
     - 한 줄 헤드라인: "팀이 매일 아침 처음 여는 한 페이지"
       - 60px 500 weight, line-height 1.2
       - 줄바꿈: "팀이 매일 아침 / 처음 여는 한 페이지"
     - 부제: "Google Calendar와 통합된 PWA 팀 업무 대시보드. 도구 분산을 끝냅니다."
       - 18px secondary, 1.6 line-height
     - CTA 버튼 2개:
       - "Google로 시작하기" (primary, 브랜드 퍼플 솔리드)
       - "데모 보기" (ghost, 스크롤 다운 또는 모달)
     - 작은 텍스트: "신용카드 불필요 · 30초 가입"

   - 우측 (40% 너비):
     - 대시보드 미리보기 이미지 (정적 PNG 또는 실제 컴포넌트 mock)
     - 일단은 컴포넌트 mock — StatsGrid + UpcomingEvents + TodayTasks를 mock 데이터로
     - 그림자 거의 없이 살짝 띄움 (DESIGNS.md 정신)

   [기능 섹션 — 약 40vh]
   - 3개 카드 가로 배치:

     카드 1 (sky):
       아이콘: Calendar
       제목: "한 화면에 다"
       설명: "오늘 일정, 할 일, 자주 쓰는 링크. 스크롤 없이 한 화면."

     카드 2 (mint):
       아이콘: RefreshCw 또는 Sync
       제목: "양방향 Google 동기화"
       설명: "TeamBoard에서 만든 일정도 Google에 즉시. 둘 중 하나만 써도 OK."

     카드 3 (lavender):
       아이콘: Monitor
       제목: "데스크톱 위젯"
       설명: "PWA로 설치하면 진짜 앱처럼. 시작 시 자동 실행."

   [푸터 — 약 100px]
   - 좌측: TeamBoard 로고 + 한 줄 카피
   - 우측: Privacy / Terms / GitHub 링크
   - 16px text-tertiary

3. 메타데이터 (next/metadata):
   - title: "TeamBoard - 팀이 매일 아침 처음 여는 한 페이지"
   - description: PRD §1과 동일
   - openGraph:
     - title, description
     - image: /og-image.png (1200×630)
     - locale: 'ko_KR'
   - twitter:
     - card: 'summary_large_image'

4. og-image.png 생성:
   - 1200×630 PNG
   - 좌측 헤드라인 한 줄, 우측 대시보드 미리보기
   - Pretendard 폰트, 흰 배경, 브랜드 퍼플 강조
   - 일단은 임시로 단순 텍스트만 + 로고 (Figma 또는 직접 제작)
   - public/og-image.png에 저장

5. 디자인 검증:
   - DESIGNS.md 토큰만 사용
   - raw hex 0개 (grep)
   - 한국어 폰트가 헤드라인에서 깨지지 않음

6. 반응형:
   - 모바일에서는 hero가 세로 스택 (텍스트 위, 미리보기 아래)
   - 미리보기는 모바일에서 숨기거나 작게
   - 기능 카드는 세로 스택

7. 첫 진입 성능 점검:
   - Lighthouse 모바일 성능 90+
   - LCP < 1.5s (텍스트 렌더링이 빠름)
   - CTA 버튼 클릭 시 즉시 OAuth 시작 (지연 X)

8. 동작 확인:
   - / 진입 → 랜딩 보임
   - "Google로 시작하기" → /login (또는 즉시 OAuth)
   - 로그인 후 → /dashboard
   - 다음 진입 시 / → 자동 /dashboard 리다이렉트

함정:
- 중요한 건 "한 화면에서 결정 가능" — 스크롤 유도하지 말 것
- 미리보기 이미지가 정적 PNG면 가벼움, 실제 컴포넌트 mock이면 진짜처럼 보이지만 무거움. 트레이드오프
- og-image는 절대로 빠뜨리지 말 것 — Twitter/디스콰이엇 공유 시 미리보기 안 뜸 = 공유 효과 반감

작업 끝나면 랜딩 페이지의 시각적 묘사 + Lighthouse 점수 알려주세요.
```

### 검증 기준 (DoD)

- [ ] / 진입 시 랜딩 페이지
- [ ] "Google로 시작하기" 버튼 동작
- [ ] og-image 정확히 표시 (Twitter Card Validator 또는 디스콰이엇 미리보기)
- [ ] Lighthouse 성능 90+ 모바일
- [ ] git 커밋: `feat: landing page for beta`

### 다음 단계
→ 5.2 Privacy / Terms

---

## 5.2 Privacy / Terms

**소요 시간**: ~1.5h
**선행 조건**: 5.1 완료
**참고 문서**: 없음 (법적 문서)

### 프롬프트

```
TeamBoard Phase 5.2를 시작합니다.

OAuth 동의 화면 + Google Cloud Console + 사용자 신뢰를 위해 Privacy Policy와 Terms of Service가 반드시 필요합니다. 베타 단계라 짧고 명확하게.

1. src/app/(public)/privacy/page.tsx 작성:
   (또는 (auth) 그룹과 별도로 (public) 그룹 만들기 — 비로그인도 접근)

   섹션 구성:
   - 발효일: 2026년 X월 X일
   - 1. 우리가 수집하는 정보
     - Google 계정 정보 (이름, 이메일, 프로필 사진)
     - Google Calendar 데이터 (사용자 동의 후)
     - 사용자가 직접 입력한 할 일, 빠른 링크, 일정
     - 사용 분석 데이터 (페이지 방문, 클릭 — 익명화)
   - 2. 어떻게 사용하는가
     - 서비스 제공 (대시보드 표시, 동기화)
     - 보안 (인증, 권한 검증)
     - 개선 (집계 분석, 익명)
   - 3. 데이터 보관 및 삭제
     - Neon (Postgres) 호스팅 — AWS 도쿄 리전
     - 계정 삭제 시 30일 이내 모든 데이터 삭제
     - 로그는 90일 보관
   - 4. 제3자 공유
     - 광고 X
     - 판매 X
     - 법적 요구 시에만 (한국 통신비밀보호법 등)
   - 5. 사용자 권리
     - 데이터 열람, 수정, 삭제 요청 (이메일)
     - Google 권한 철회 (myaccount.google.com)
   - 6. 보안
     - HTTPS 전구간
     - OAuth 토큰 암호화 저장
     - 정기 보안 점검
   - 7. 미성년자
     - 만 14세 미만 사용 불가
   - 8. 변경 안내
     - 중요 변경 시 이메일 + 앱 내 공지
   - 9. 문의
     - 이메일: [본인 이메일]

   톤: 격식 있되 사람이 쓴 것처럼. 법률 용어 최소화.

2. src/app/(public)/terms/page.tsx 작성:

   섹션:
   - 1. 서비스 정의: TeamBoard는 ...
   - 2. 가입 자격: 만 14세 이상
   - 3. 사용자 의무:
     - 정확한 정보 제공
     - 타인 권리 침해 X
     - 자동화 도구로 무단 접근 X
     - 일일 액션 한도 (베타 단계, 우회 시 계정 정지 가능)
   - 4. 콘텐츠 소유:
     - 사용자가 입력한 할 일/일정/링크는 사용자 소유
     - TeamBoard는 서비스 제공을 위한 라이선스만
   - 5. 베타 면책:
     - 베타 단계에서 데이터 손실 가능성 있음
     - 백업 권장
     - 무료 제공이므로 손해배상 책임 제한
   - 6. 서비스 변경/종료:
     - 30일 사전 공지
     - 데이터 export 기능 제공 (계정 설정에서)
   - 7. 분쟁 해결:
     - 한국 법 적용
     - 서울중앙지방법원 관할
   - 8. 변경
     - 동일 패턴

3. (public) 그룹 layout:
   - 단순 헤더 (TeamBoard 로고 + 홈 링크)
   - 메인 콘텐츠 max-width 720px
   - prose 스타일 (긴 글 읽기 편하게)
   - 단순 푸터

4. 랜딩 페이지 푸터의 Privacy / Terms 링크가 정상 동작 확인

5. settings/page.tsx에도 Privacy / Terms 링크 추가:
   - 하단 작은 영역
   - "법적 문서" 섹션

6. 데이터 export 기능 (Terms에 적었으므로 실제 구현):
   - settings에 "내 데이터 다운로드" 버튼
   - 클릭 시 Server Action으로 본인 모든 데이터를 JSON으로 export
   - tasks, events, quickLinks, activities (본인 것만)
   - 다운로드 (Blob → URL.createObjectURL)

7. 계정 삭제 기능:
   - settings 가장 아래 "위험 영역" 섹션
   - "계정 영구 삭제" 빨간 버튼
   - 한 번 더 확인 (이메일 입력으로 confirm)
   - Server Action: 본인 user 삭제 → cascade로 모든 관련 데이터 삭제
     - workspaces (ownerId가 본인이고 isPersonal인 것)
     - tasks, events, quickLinks (creatorId가 본인)
     - 단, 다른 사람이 owner인 워크스페이스의 데이터는 leaveWorkspace 효과만
   - 삭제 후 자동 로그아웃 + / 리다이렉트

8. 동작 확인:
   - /privacy, /terms 페이지 정상 표시
   - 비로그인 상태에서도 접근 가능
   - 데이터 export → JSON 파일 다운로드
   - 계정 삭제 → 모든 데이터 삭제 + 로그아웃

함정:
- "데이터 삭제 30일" 약속하면 실제로 30일 cron 잡 필요 (지금은 즉시 삭제로 더 안전)
- 한국 사용자 대상이면 개인정보처리방침 양식 거의 표준화돼있음 — 한국 인터넷진흥원 가이드 참고 가능
- Google OAuth 동의 화면에 Privacy Policy URL 등록 필수 (Google Cloud Console)
```

### 검증 기준 (DoD)

- [ ] /privacy, /terms 정상 표시
- [ ] 데이터 export 동작
- [ ] 계정 삭제 동작 (테스트 계정으로 한 번 시도)
- [ ] 푸터 / settings에서 링크 접근 가능
- [ ] Google Cloud Console의 OAuth 동의 화면에 URL 등록
- [ ] git 커밋: `feat: privacy + terms + data export/delete`

### 다음 단계
→ 5.3 Analytics

---

## 5.3 Analytics

**소요 시간**: ~1h
**선행 조건**: 5.2 완료
**참고 문서**: 없음

### 프롬프트

```
TeamBoard Phase 5.3을 시작합니다.

출시 후 무엇이 동작하는지 모르면 의미 없습니다. 분석 도구를 가볍게 통합합니다.

선택지:
- Vercel Analytics: Next.js 네이티브, web vitals 자동
- Plausible: 프라이버시 친화, 단순, $9/월
- PostHog: 이벤트 추적 강력, 무료 티어

권장: Vercel Analytics (web vitals + 페이지뷰) + PostHog (이벤트, 무료 티어 1M 이벤트)

1. Vercel Analytics:
   pnpm add @vercel/analytics @vercel/speed-insights

2. layout.tsx에 추가:
   import { Analytics } from '@vercel/analytics/react';
   import { SpeedInsights } from '@vercel/speed-insights/next';

   <body>
     {children}
     <Analytics />
     <SpeedInsights />
   </body>

3. PostHog 설정:
   pnpm add posthog-js

4. .env.local에:
   NEXT_PUBLIC_POSTHOG_KEY=phc_...
   NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

5. src/providers/posthog-provider.tsx ('use client'):
   - posthog.init() in useEffect
   - 사용자 identify (로그인 후, hashed userId)
   - PrivacyPolicy: PII 안 보냄

6. layout에 PostHogProvider 통합

7. 핵심 이벤트 추적:
   src/lib/analytics.ts에 헬퍼 함수:
   - trackSignup(userId)
   - trackTaskCreated()
   - trackTaskCompleted()
   - trackEventCreated({ syncToGoogle: bool })
   - trackQuickLinkAdded()
   - trackWorkspaceCreated()
   - trackMemberInvited()
   - trackPWAInstalled()
   - trackGoogleCalendarConnected()

   각 Server Action 또는 클라이언트 핸들러에서 호출

8. 핵심 funnel 정의 (PostHog 대시보드에서):
   - 가입 → 첫 할 일 추가 → 다음 날 재방문 (D1 retention)
   - 가입 → Calendar 연동 → 첫 일정 추가
   - 워크스페이스 생성 → 첫 멤버 초대

9. North Star 지표 추적:
   - 매주 평일 5일 중 3일 이상 로그인 (sticky)
   - PostHog의 retention 기능 활용

10. 에러 추적 (가벼운 옵션):
    - 일단 console.error를 PostHog에 캡처 (window.onerror)
    - 본격 에러 트래킹은 Sentry (P5+, 별도 작업)

11. Analytics opt-out:
    - settings에 "분석 데이터 수집 거부" 토글
    - 거부 시 posthog.opt_out_capturing()

12. 동작 확인:
    - 가입 → PostHog에서 signup 이벤트 확인
    - 할 일 추가 → task_created 이벤트
    - PostHog 대시보드에서 활성 사용자 카운트 보임

함정:
- 본인 IP는 internal로 마킹 (필터에서 제외)
- 동의 없이 수집하면 GDPR/한국 개인정보보호법 위반 가능 — 첫 방문 시 쿠키 배너 또는 명시적 표시
- PostHog 무료 티어는 1M 이벤트/월 — 베타 단계엔 충분
```

### 검증 기준 (DoD)

- [ ] Vercel Analytics + Speed Insights 동작
- [ ] PostHog에서 사용자 활동 보임
- [ ] 핵심 이벤트 5개 이상 기록됨
- [ ] North Star 지표 정의 + 모니터링
- [ ] git 커밋: `feat: vercel analytics + posthog tracking`

### 다음 단계
→ 5.4 디스콰이엇 / Twitter

---

## 5.4 디스콰이엇 / Twitter 출시

**소요 시간**: ~2h (글쓰기 + 자료 준비)
**선행 조건**: 5.3 완료
**참고 문서**: 없음

### 사전 자료 준비

이 단계는 코드보다 **콘텐츠와 외부 활동** 중심. AI에 시키지 않고 본인이 직접.

### 작업 흐름

#### A. GIF / 스크린샷 3개 준비

핵심 기능을 30초 안에 보여주는 시각 자료.

1. **대시보드 첫 진입 GIF** (5~7초):
   - 빈 대시보드 → 할 일 추가 → 빠른 링크 추가 → 풀 대시보드
   - 도구: Cleanshot (mac) 또는 ScreenToGif (Windows)
   - 720×450 정도, 2MB 이하

2. **Google Calendar 양방향 동기화 GIF** (8~10초):
   - 좌측 TeamBoard + 우측 Google Calendar 두 화면
   - TeamBoard에서 일정 생성 → Google에 자동 반영
   - 압축: gifski 또는 ezgif

3. **PWA 설치 GIF** (5초):
   - Chrome 주소창의 "설치" 버튼 클릭 → 독립 윈도우 실행
   - 가장 임팩트 있는 마지막 시각 자료

#### B. 디스콰이엇 글 작성

```
제목: 팀이 매일 아침 처음 여는 한 페이지를 만들었어요

[GIF 1: 대시보드]

안녕하세요, [본인 소개 한 줄].

저희 팀(2~6인 사이드 프로젝트, 스타트업)은 매일 아침 5개 도구를 다 열어서
그날 뭐 해야 하는지 파악하는 게 너무 마찰이었어요.

Notion에 회의록, Slack에 대화, Google Calendar에 일정, GitHub에 이슈, Figma에 디자인.
"오늘 우리 팀이 뭐 하지"라는 질문에 답할 수 있는 한 화면이 없더라고요.

그래서 만들었습니다. **TeamBoard**.

핵심 가치 3개:

1️⃣ 한 화면에 다
오늘 일정, 할 일, 자주 쓰는 링크. 스크롤 없이 한 화면.

2️⃣ 양방향 Google Calendar
[GIF 2: 양방향 동기화]
TeamBoard에서 만든 일정도 Google에 즉시. 둘 중 하나만 써도 OK.

3️⃣ 데스크톱 위젯
[GIF 3: PWA 설치]
PWA로 설치하면 진짜 앱처럼. 시작 시 자동 실행.

베타 단계입니다. 무료고, Google 계정만 있으면 30초 가입.
피드백 주시면 정말 감사하겠습니다. 특히:
- 어디서 마찰이 있었는지
- 빠진 기능 중 가장 아쉬운 것
- 일주일 동안 매일 쓸 만한가

링크: https://teamboard.app
GitHub: [공개할지 결정] 또는 비공개

만든 사람: [본인 트위터 핸들]
스택: Next.js 15, Drizzle, Neon, Auth.js, Tailwind v4 (관심 있으시면 회고글 별도)

읽어주셔서 감사합니다 🙏
```

#### C. Twitter 스레드

```
1/ 팀이 매일 아침 처음 여는 한 페이지를 만들었어요.

8주 동안 만든 TeamBoard. 베타 공개합니다.

[GIF 1]

🧵👇

---

2/ 만든 이유:

매일 아침 노션, 슬랙, 캘린더, 깃헙, 피그마를 다 열어서 "오늘 뭐 하지"를 파악하는 게 마찰이었음.

"오늘 우리 팀이 뭐 하고 있는지" 한 화면에 답하는 도구가 없었음.

---

3/ 핵심 1: 한 화면에 다

스크롤 없이 한 페이지에서:
- 오늘 일정
- 오늘 할 일
- 자주 쓰는 링크
- 팀 활동 피드

[스크린샷]

---

4/ 핵심 2: 양방향 Google Calendar

읽기 전용 X. TeamBoard에서 만든 일정도 Google에 즉시 반영.
팀원이 둘 중 어디서 만들든 같은 데이터를 봄.

[GIF 2]

---

5/ 핵심 3: PWA 데스크톱 위젯

브라우저 탭이 아니라 독립 윈도우. 시작 시 자동 실행. 알림.

진짜 앱처럼 느껴짐.

[GIF 3]

---

6/ 스택:

- Next.js 15 (App Router, RSC, Server Actions)
- React 19 (useOptimistic 신기능 활용)
- Drizzle + NeonDB (서버리스 Postgres)
- Auth.js v5 (Google OAuth)
- Tailwind v4 (CSS-first 토큰)
- Vercel 배포

---

7/ 8주 회고에서 가장 어려웠던 것:

Google Calendar 양방향 동기화의 일관성.
TeamBoard와 Google 둘 다에서 동시에 수정하면 누가 이기는가.

답: native가 source of truth, Google은 best effort.

---

8/ 베타입니다. 무료. Google 계정만 있으면 30초 가입.

피드백 부탁드립니다 🙏
특히 7일 동안 매일 쓸 만한가가 궁금해요.

https://teamboard.app

(쿼터 한도 있어서 첫 24시간 200명 제한)
```

#### D. 직접 연락 5명

지인 중 팀 리드 또는 사이드 프로젝트 운영자 5명에게 DM:

```
안녕 [이름]!

8주 동안 만든 팀 업무 대시보드 베타 공개했어. 너의 [팀/프로젝트]와 잘 맞을 것 같아서 먼저 알려줘.

링크: [URL]

10분 써보고 마음에 들면 계속, 안 맞으면 솔직하게 알려줘. 피드백이 베타 단계엔 가장 큰 도움이 돼.
```

#### E. 출시 후 24시간 모니터링

설정:
- PostHog 실시간 대시보드 켜놓기
- Vercel 로그 모니터링
- 이메일/Twitter DM 알림 켜기
- 가입자 명단 (PostHog 또는 Supabase 별도)

대응 준비:
- 크리티컬 버그 발견 시 1시간 내 hot fix 배포 가능 상태
- 흔한 질문 FAQ 미리 정리 (settings 가이드, Calendar 권한 부여 방법 등)

#### F. 24시간 후 회고

- 가입자 N명 (목표: 10+)
- 활성 사용자 (할 일 1개 이상 추가) 비율
- Google Calendar 연동률
- 발견된 버그 리스트
- 가장 자주 받은 피드백 3개

→ 다음 사이클 (5주차+) 우선순위 결정

---

## Phase 5 검증 기준 (DoD)

- [ ] 5.1: 랜딩 페이지 + Lighthouse 90+
- [ ] 5.2: Privacy / Terms / Export / Delete 모두 동작
- [ ] 5.3: Analytics 5개 이상 이벤트 기록
- [ ] 5.4: 디스콰이엇 글 + Twitter 스레드 + 5명 DM 발송
- [ ] **24시간 후: 외부 가입자 10명 이상**
- [ ] git 태그: `v1.0.0-beta`

---

## Phase 5 회고 질문 (24시간 후)

1. **가장 많이 받은 피드백은?** → 다음 사이클 1순위
2. **어디서 사용자가 이탈했는가?** (PostHog funnel) → 그 마찰 제거가 다음 사이클 0순위
3. **예상 못 한 사용 패턴은?** → 그게 진짜 PMF의 단서일 수 있음
4. **결제 의향이 있는 사용자가 있었는가?** → P4 수익화 우선순위 결정
5. **가장 칭찬받은 기능은?** → 그 정신을 다음 기능에서도 유지

---

## 출시 후 — 다음 1주

코드 작업보다 **사용자 인터뷰 5명 (15분씩)** 이 핵심.

질문 템플릿:
1. 어떻게 가입하셨어요?
2. 첫 5분 동안 어디서 멈추셨어요?
3. 매일 쓸 수 있을 것 같아요? 무엇이 빠지면 매일 안 쓰실 것 같아요?
4. 결제할 의향이 있다면 얼마까지 내실 수 있어요?
5. 친구에게 추천할 만큼 좋아요? (NPS 0~10)

→ 답변을 PRD.md의 다음 사이클 우선순위에 반영

---

## TeamBoard 8주 사이클 종료

여기까지 오면 처음 시작한 빈 저장소에서:
- 24일 / 4주 풀타임 (또는 8주 사이드)
- 9개 도메인 테이블, 6개 enum
- 20개 이상의 Server Action
- 30개 이상의 컴포넌트
- 양방향 Google Calendar 통합
- PWA 데스크톱 앱
- 멀티 워크스페이스 + 권한 시스템
- 외부 사용자 10+ 명 확보

다음은 코드 1줄도 안 짜고, **이미 가입한 10명과 대화하는 1주**를 보내는 것.
그 다음에 다시 코드로 돌아온다.
