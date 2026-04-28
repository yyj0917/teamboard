# Phase 3 — PWA + 폴리싱 (3일)

> 목표: **진짜 앱처럼 느껴진다.**
> 브라우저 탭에서 데스크톱 위젯으로 전환되는 단계. 알림과 키보드 단축키로 일상 도구로 격상.

---

## 3.1 manifest + Service Worker

**소요 시간**: ~3h
**선행 조건**: Phase 2 완료
**참고 문서**: ARCHITECTURE.md (§10 PWA)

### 사전 준비 (수동)

- [ ] 앱 아이콘 디자인 (Figma 또는 임시):
  - 192×192 PNG (`public/icons/icon-192.png`)
  - 512×512 PNG (`public/icons/icon-512.png`)
  - 디자인: 브랜드 퍼플 #7B6FF0 배경에 흰색 'T' 또는 한국어 ㅌ
  - 또는 임시로 https://realfavicongenerator.net 사용

### 프롬프트

```
TeamBoard Phase 3.1을 시작합니다.

PWA 설치 가능하도록 manifest와 service worker를 추가합니다. next-pwa 같은 라이브러리는 안 쓰고 직접 작성합니다 (학습 + 번들 크기).

1. public/manifest.json 작성 (ARCHITECTURE.md §10.1):
   {
     "name": "TeamBoard",
     "short_name": "TeamBoard",
     "description": "팀이 매일 아침 처음 여는 한 페이지",
     "start_url": "/dashboard",
     "display": "standalone",
     "background_color": "#F7F8FA",
     "theme_color": "#7B6FF0",
     "icons": [
       { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
       { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
     ],
     "lang": "ko",
     "dir": "ltr",
     "scope": "/"
   }

2. src/app/layout.tsx 갱신:
   - <head> 안에 추가:
     <link rel="manifest" href="/manifest.json" />
     <meta name="theme-color" content="#7B6FF0" />
     <link rel="apple-touch-icon" href="/icons/icon-192.png" />
   - viewport 메타 정확히 (Next.js App Router에서는 metadata.viewport 사용)

3. public/sw.js 작성:
   - 정적 자산 캐싱: /_next/static/* → cache-first
   - HTML 페이지: network-first, fallback to cache
   - API 호출: 캐싱 안 함 (network only)
   - 캐시 이름 버전 관리 (예: 'teamboard-v1')
   - install 이벤트: 핵심 자산 미리 캐싱
   - activate 이벤트: 옛 버전 캐시 정리

4. src/components/PWARegister.tsx ('use client'):
   - useEffect에서 navigator.serviceWorker.register('/sw.js') 호출
   - dev 모드에서는 unregister (개발 중 캐시 문제 방지)

5. src/app/layout.tsx에 PWARegister 추가

6. src/components/InstallPrompt.tsx ('use client'):
   - beforeinstallprompt 이벤트 캐치
   - 사용자에게 "데스크톱에 추가" 버튼 표시 (TopBar 또는 settings)
   - 한 번 거부하면 7일간 안 표시 (localStorage)

7. settings/page.tsx에 PWA 설치 가이드 섹션:
   - "데스크톱 앱으로 설치하면..."
   - 설치 가능 시 InstallPrompt 활성화
   - iOS Safari는 자동 설치 안 됨 → "공유 → 홈 화면에 추가" 가이드

8. iOS 메타 태그 (layout.tsx):
   <meta name="apple-mobile-web-app-capable" content="yes" />
   <meta name="apple-mobile-web-app-status-bar-style" content="default" />
   <meta name="apple-mobile-web-app-title" content="TeamBoard" />

9. 동작 확인:
   a. Chrome 데스크톱:
      - 주소창 우측에 + 아이콘 또는 InstallPrompt 표시
      - 클릭 → 설치 → 독립 윈도우로 실행
      - 시작 메뉴에 추가됨
   b. Chrome 안드로이드:
      - "홈 화면에 추가" 메뉴
   c. iOS Safari:
      - 공유 → 홈 화면에 추가
      - 아이콘이 정상 표시
   d. 오프라인 모드 (DevTools):
      - 정적 자산은 캐시에서 로드
      - 새 페이지 진입 시 fallback (간단 오프라인 페이지)

10. src/app/offline/page.tsx 작성:
    - 네트워크 없을 때 보여줄 단순 페이지
    - "인터넷에 연결되어 있지 않아요" + 재시도 버튼

11. service worker 디버깅:
    - DevTools → Application → Service Workers
    - 캐시 보기, 강제 업데이트
    - dev에서는 자주 unregister + clear cache 필요

함정:
- Next.js dev 모드에서 SW가 hot reload랑 충돌 → dev에서는 등록 안 함
- Service Worker는 HTTPS 또는 localhost에서만 동작 (Vercel preview는 OK)
- icon-192의 purpose가 'maskable'이면 마스크 영역 고려한 디자인 필요

작업 끝나면:
- Lighthouse PWA 스코어 (90+ 목표)
- Chrome에서 실제 설치 동작 확인 결과
알려주세요.
```

### 검증 기준 (DoD)

- [ ] Chrome 데스크톱에서 설치 가능 + 독립 윈도우 실행
- [ ] iOS Safari "홈 화면에 추가" 동작 + 아이콘 정상
- [ ] 오프라인에서 캐시된 페이지 표시
- [ ] Lighthouse PWA 점수 90+
- [ ] git 커밋: `feat(pwa): manifest + service worker for installability`

### 다음 단계
→ 3.2 알림 + 키보드 단축키

---

## 3.2 알림 + 키보드 단축키

**소요 시간**: ~3h
**선행 조건**: 3.1 완료
**참고 문서**: 없음 (새 영역)

### 프롬프트

```
TeamBoard Phase 3.2를 시작합니다.

알림과 키보드 단축키를 추가해서 진짜 도구처럼 만듭니다.

A. 브라우저 알림

1. src/lib/notifications.ts 작성:
   - requestPermission(): Notification.requestPermission()
   - sendNotification({ title, body, icon, tag }): permission 있으면 new Notification
   - 일관된 icon 사용 (/icons/icon-192.png)

2. src/hooks/use-notification-permission.ts:
   - permission state 관리
   - 'default' | 'granted' | 'denied'
   - 첫 로그인 후 즉시 묻지 말고, 사용자가 첫 할 일을 추가했을 때 묻기 (적절한 타이밍)

3. settings/page.tsx에 알림 섹션:
   - 현재 권한 상태 표시
   - "알림 켜기" 버튼 (default일 때만)
   - "이미 차단되어 있어요. 브라우저 설정에서 변경 필요" (denied일 때)
   - 알림 종류 토글 (P3: 마감 임박 / 회의 5분 전 / 멘션)

4. src/lib/notification-scheduler.ts:
   - 클라이언트에서 setInterval로 1분마다 체크:
     - 현재 시간 + 5분 이내 시작하는 일정 → 알림
     - 현재 시간 + 30분 이내 마감인 할 일 → 알림
   - sent notification ID는 sessionStorage에 저장 (중복 방지)
   - tab이 hidden일 때만 알림 (사용자가 보고 있으면 굳이)

5. src/providers/notification-provider.tsx ('use client'):
   - layout에서 사용
   - 위 scheduler를 mount 시 시작
   - 권한 + 데이터 받아와야 함 → 클라이언트 fetch (간단히 useQuery 또는 직접)

B. 키보드 단축키

6. pnpm add cmdk

7. src/components/CommandPalette.tsx ('use client'):
   - Cmd/Ctrl + K로 열림
   - cmdk 라이브러리 사용
   - 검색: 할 일 / 일정 / 빠른 링크 통합
   - 결과 클릭 시 해당 객체 강조 (할 일이면 dashboard로 이동 + scroll, 링크면 외부 열기)
   - "새 할 일 추가" 액션도 포함
   - "새 일정 추가" 액션도 포함
   - "지금 동기화" 액션 (Google sync)

8. src/server/queries/search.ts:
   - searchAll(workspaceId, query): tasks, events, quickLinks 통합 검색
   - ILIKE %query% 또는 PostgreSQL의 full text search (간단히 ILIKE)
   - 각 결과에 type 마킹

9. src/app/api/search/route.ts:
   - GET ?q=...
   - 클라이언트 디바운싱 후 호출
   - 인증 + 워크스페이스 격리

10. 글로벌 키 핸들러:
    - Cmd+K: 커맨드 팔레트 열기
    - J/K: 할 일 리스트 다음/이전 (focus-visible 강조)
    - X: 포커스된 할 일 토글
    - N: 새 할 일 빠르게 (TaskInput에 focus)
    - / 키: 검색 열기 (Cmd+K과 동일)

11. settings에 단축키 안내 섹션:
    - 표 형태로 모든 단축키 나열
    - 한국어 키보드/맥/윈도우 모두 고려

12. 동작 확인:
    - Cmd+K → 검색 동작
    - 5분 후 시작 일정 만들고 → 알림 도착
    - J/K로 할 일 사이 이동
    - X로 토글

함정:
- Notification API는 user gesture 안에서만 권한 요청 가능 → 버튼 클릭 등에서 호출
- 백그라운드 알림은 service worker push 필요 (이건 P4 이상)
- iOS Safari는 알림 미지원 (PWA 설치 후도)
- 단축키는 input 안에서는 비활성화 (typing 방해 X)
```

### 검증 기준 (DoD)

- [ ] 알림 권한 요청 + 마감/회의 알림 도착
- [ ] Cmd+K 통합 검색 동작
- [ ] J/K/X/N 단축키 동작
- [ ] settings에 단축키 가이드
- [ ] git 커밋: `feat: notifications + cmdk shortcuts`

### 다음 단계
→ 3.3 다크 모드 + 디테일

---

## 3.3 다크 모드 + 디테일

**소요 시간**: ~2.5h
**선행 조건**: 3.2 완료
**참고 문서**: DESIGNS.md (§2.4 Neutrals 다크 모드 노트)

### 프롬프트

```
TeamBoard Phase 3.3을 시작합니다. Phase 3 마무리.

A. 다크 모드

1. globals.css에 다크 모드 변수 추가:
   @theme {
     /* ... 기존 라이트 ... */
   }

   @media (prefers-color-scheme: dark) {
     :root {
       --color-bg-page: #0F1115;
       --color-bg-surface: #1A1D24;
       --color-bg-subtle: #232730;
       --color-text-primary: #E5E7EB;
       --color-text-secondary: #9CA3AF;
       --color-text-tertiary: #6B7280;
       --color-border-default: #2A2E38;
       --color-border-subtle: #232730;

       /* 파스텔 — 채도 30~40% 낮추고 명도 반전 */
       --color-sky-bg: #1A2942;
       --color-sky-text: #93B8FF;
       --color-sky-accent: #4B89F0;

       --color-mint-bg: #1A2E22;
       --color-mint-text: #6BE595;
       --color-mint-accent: #34A853;

       --color-coral-bg: #2E1A14;
       --color-coral-text: #F5A685;
       --color-coral-accent: #F08560;

       --color-lavender-bg: #251A33;
       --color-lavender-text: #C4A8F2;
       --color-lavender-accent: #9479E0;
     }
   }

   /* 수동 토글 우선 — html.dark 클래스 */
   html.dark { /* 위 다크 변수 동일 */ }
   html.light { /* 라이트 강제 */ }

2. src/providers/theme-provider.tsx ('use client'):
   - 'system' | 'light' | 'dark'
   - localStorage에 저장
   - useEffect에서 html에 .dark 또는 .light 클래스 토글
   - 'system'이면 prefers-color-scheme 따름

3. settings/page.tsx에 테마 토글 추가:
   - 라디오: 시스템 / 라이트 / 다크
   - 현재 선택 상태 표시

4. 다크 모드 검증:
   - 모든 페이지에서 가독성 확인
   - 특히 파스텔 카드의 텍스트 대비
   - 시간 칩, 체크박스, 시간 텍스트 확인
   - 그림자가 다크에서는 밝게 (역방향) — 또는 그림자 제거

B. 디테일 폴리싱

5. 토스트 알림 시스템:
   - pnpm add sonner
   - layout에 <Toaster /> 추가
   - 모든 Server Action 결과를 toast로 피드백:
     - 성공: "저장됐어요"
     - 실패: 에러 메시지 (한국어)

6. 빈 상태 일러스트:
   - 단순 SVG (lucide 아이콘 + 약간 큰 사이즈)
   - 회색 톤으로 부드럽게
   - "아직 일정이 없어요" + "+ 첫 일정 추가하기" CTA 버튼

7. 마이크로 인터랙션:
   - 체크박스 토글: 100ms scale 애니메이션 (1 → 0.9 → 1)
   - 카드 호버: 150ms 배경 transition
   - 페이지 전환: Next.js Link prefetch 활용

8. 에러 메시지 한국어화:
   - 모든 ErrorCode → 사용자 친화적 한국어:
     - UNAUTHORIZED: "로그인이 필요해요"
     - FORBIDDEN: "이 작업을 할 권한이 없어요"
     - NOT_FOUND: "찾을 수 없어요"
     - INVALID_INPUT: "입력값을 확인해주세요"
     - GOOGLE_SYNC_FAILED: "Google 동기화에 실패했어요. 잠시 후 자동 재시도됩니다."
   - src/lib/errors.ts에 errorMessages 맵 추가

9. 로딩 인디케이터 통일:
   - 풀 페이지 로딩: 스켈레톤 (이미 있음)
   - 인라인 액션 로딩: spinner (lucide Loader2 + animate-spin)
   - 너무 빨리 끝나는 (< 200ms) 액션은 spinner 안 보여줌 (delay)

10. Favicon 정비:
    - public/favicon.ico (32x32)
    - public/favicon-16.png, favicon-32.png
    - layout.tsx의 metadata.icons 정확히 설정

11. 메타데이터 + OG:
    - layout.tsx의 metadata:
      - title: 'TeamBoard'
      - description: '팀이 매일 아침 처음 여는 한 페이지'
      - openGraph: og 이미지 (1200x630), 한국어
    - 각 페이지별 metadata도 정의

12. 접근성 점검:
    - 모든 인터랙티브 요소에 aria-label
    - 포커스 인디케이터 명확 (focus-visible:ring-2)
    - 색만으로 정보 전달 X (마감 임박은 색 + 텍스트 표시)
    - axe DevTools 또는 Lighthouse a11y 점수 90+ 확인

13. 동작 확인:
    - 다크 모드 전환 자연스러움
    - 토스트 모든 액션에서 동작
    - 빈 상태 4종 모두 친절한 메시지
    - 에러 시 한국어 메시지

이 단계 후 Phase 3 완성. 본격적인 개인용 도구가 완성된 상태.
```

### 검증 기준 (DoD)

- [ ] 시스템/라이트/다크 3가지 모드 모두 정상
- [ ] 다크 모드에서 모든 텍스트 가독성 확보
- [ ] 토스트로 모든 액션 피드백
- [ ] 에러 메시지 한국어
- [ ] Lighthouse a11y 90+
- [ ] git 태그: `v0.3.0-pwa`

### 다음 단계
→ Phase 4 — [phase-4-team.md](./phase-4-team.md)

---

## Phase 3 회고 질문

1. **다크 모드 토큰이 부족한 곳은?** → DESIGNS.md에 다크 섹션 추가
2. **PWA 설치 후 어색한 부분은?** → 스크롤바, 윈도우 컨트롤 영역 등
3. **알림이 너무 많거나 너무 적은가?** → 트리거 시점 재검토
4. **단축키 중 본인이 안 쓰는 것은?** → 제거 (피처 비대 방지)
