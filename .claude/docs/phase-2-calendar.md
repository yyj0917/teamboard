# Phase 2 — Google Calendar 통합 (4일)

> 목표: **Google Calendar를 안 보고 TeamBoard만 봐도 일정 관리가 됨.**
> Phase 1이 본인 데이터만 다뤘다면, 여기서부터는 외부 시스템과 대화한다. 토큰 갱신, 동기화 일관성 등 분산 시스템의 함정이 시작된다.

---

## 2.1 OAuth Scope 확장 + 첫 import

**소요 시간**: ~2.5h
**선행 조건**: Phase 1 완료
**참고 문서**: ARCHITECTURE.md (§4 인증, §5 Google Calendar), API.md (§5.3)

### 사전 준비 (수동)

- [ ] Google Cloud Console → APIs & Services → Library
- [ ] **Google Calendar API** 검색 → Enable
- [ ] 기존 OAuth client에 scope 추가는 코드 작업 (콘솔 변경 불필요)
- [ ] `.env.local`에 `GOOGLE_CALENDAR_WEBHOOK_TOKEN=...` 추가 (`openssl rand -hex 16`)

### 프롬프트

```
TeamBoard Phase 2.1을 시작합니다.

OAuth scope에 Google Calendar API를 추가하고, 사용자가 동의하면 가입 시점의 일정을 import 합니다.

1. pnpm add googleapis

2. src/lib/auth.ts 갱신:
   - Google provider의 scope에 'https://www.googleapis.com/auth/calendar.events' 추가
   - access_type: 'offline', prompt: 'consent' 유지

3. src/lib/google/client.ts 작성 (ARCHITECTURE.md §5.2 그대로):
   - getGoogleClient(userId) 함수
   - oauth2 인스턴스 생성, refresh token 자동 갱신
   - 토큰 갱신 시 DB의 accounts 테이블 업데이트 (oauth2.on('tokens'))

4. src/lib/google/calendar-import.ts 작성:
   - importInitialEvents(userId, options?) 함수
   - 옵션: { rangeDays?: number = 90, calendarId?: string = 'primary' }
   - 동작:
     a. getGoogleClient로 client 가져오기
     b. calendar.events.list({ timeMin: 30일 전, timeMax: 90일 후, singleEvents: true, maxResults: 250 })
     c. 페이징 (nextPageToken)
     d. 각 이벤트를 events 테이블에 insert (source='google', googleEventId, googleCalendarId, googleEtag, googleSyncedAt 채움)
     e. 마지막 페이지의 nextSyncToken 별도 저장 — 이건 새 테이블이 필요:

5. SCHEMA.md에 google_sync_tokens 테이블 추가:
   - userId (FK), calendarId (string), syncToken (string), updatedAt
   - PK: (userId, calendarId)
   - src/db/schema.ts에 추가
   - pnpm db:generate && pnpm db:migrate

6. src/app/(app)/settings/connections/page.tsx 작성:
   - "Google Calendar" 카드
   - 사용자의 accounts 테이블에 google scope에 calendar.events 들어있는지 확인
   - 없으면: "캘린더 권한 부여" 버튼 → signIn('google', { callbackUrl: '/settings/connections?imported=1' })
   - 있으면: "연동됨 ✓" 표시 + "지금 동기화" 버튼

7. settings/connections/page.tsx에 Server Action import 추가:
   - 'imported=1' 쿼리가 있고 아직 import 안 했으면 importInitialEvents 호출
   - 또는 별도 버튼 클릭 시 호출

8. 동작 확인:
   a. 기존 로그인 상태에서 /settings/connections 진입
   b. "캘린더 권한 부여" 클릭 → Google OAuth 동의 화면 (calendar 권한 추가 표시 확인)
   c. 동의 후 돌아오면 import 시작
   d. dashboard/calendar 페이지 새로고침 → Google 일정이 보이는지
   e. events 테이블에 source='google' 행 들어왔는지 (Drizzle Studio)
   f. google_sync_tokens 테이블에 토큰 들어왔는지

함정:
- 처음 로그인한 사용자는 calendar.events scope이 accounts.scope에 없음
- prompt: 'consent'를 안 쓰면 refresh_token이 다음 로그인부터 안 옴
- timezone 처리: dateTime은 ISO + Z 형식, date는 YYYY-MM-DD (allDay 이벤트)
- 토큰 갱신 실패 시 재로그인 유도

작업 끝나면 import 결과 (몇 건 들어왔는지) 알려주세요.
```

### 검증 기준 (DoD)

- [ ] /settings/connections에서 Google 권한 부여
- [ ] 동의 후 events 테이블에 Google 일정 들어옴
- [ ] dashboard의 다음 일정에 Google 일정이 섞여서 표시
- [ ] google_sync_tokens 테이블에 syncToken 저장됨
- [ ] git 커밋: `feat(google): initial calendar import on consent`

### 다음 단계
→ 2.2 양방향 쓰기

---

## 2.2 양방향 쓰기 (TeamBoard → Google)

**소요 시간**: ~3h
**선행 조건**: 2.1 완료
**참고 문서**: API.md (§3.2, §5.3)

### 프롬프트

```
TeamBoard Phase 2.2를 시작합니다.

TeamBoard에서 만든 일정도 Google Calendar에 즉시 반영되도록 합니다.

1. src/lib/validations/events.ts 작성 (API.md §3.2 그대로):
   - createEventInput, updateEventInput, deleteEventInput
   - syncToGoogle 옵션 (default true)

2. src/server/actions/events.ts 작성 (API.md §5.3 패턴):
   - createEvent:
     a. 먼저 native event 생성 (source='native')
     b. syncToGoogle=true이면 Google API 호출
     c. 성공 시 source='google'으로 업데이트, googleEventId 저장
     d. Google 호출 실패해도 native는 남음 (best effort)
     e. activities 로그 'created'
     f. revalidatePath('/dashboard'), revalidatePath('/calendar')

   - updateEvent:
     a. native update
     b. googleEventId 있으면 calendar.events.update 호출
     c. etag 갱신
     d. activities 로그 'updated'

   - deleteEvent:
     a. googleEventId 있으면 calendar.events.delete 호출 (소프트 실패 허용)
     b. native delete
     c. activities 로그 'deleted'

3. src/components/features/events/EventDialog.tsx ('use client'):
   - 일정 추가/수정 다이얼로그
   - 폼: title, description, location, startAt, endAt, allDay, syncToGoogle (default checked)
   - React Hook Form + Zod resolver (pnpm add react-hook-form @hookform/resolvers)
   - 시간 입력은 일단 datetime-local input 사용 (간단)

4. UpcomingEvents 헤더의 "+ 일정 추가" 버튼이 EventDialog 트리거하도록

5. 행 클릭 시 EventDialog (수정 모드)로 열도록

6. /calendar 페이지에 풀 캘린더 (월간 뷰)는 2.4에서, 일단 리스트 뷰만:
   - 다가오는 일정을 7일치 리스트로

7. 에러 처리:
   - Google API 실패 시 토스트로 "일정은 저장됐지만 Google 동기화에 실패했어요"
   - settings/connections에 동기화 실패 카운트 표시 (간단히)

8. 동작 확인:
   a. TeamBoard에서 새 일정 생성 → 5초 안에 Google Calendar에 보임
   b. TeamBoard에서 일정 수정 → Google에도 반영
   c. TeamBoard에서 일정 삭제 → Google에서도 삭제
   d. syncToGoogle=false로 만든 일정은 native만 남음 (Google에 안 감)
   e. Google에서 일정 삭제 후 TeamBoard에서 update 시도 → 에러 graceful하게 처리

9. 토큰 만료 시나리오 테스트:
   - DB에서 access_token을 일부러 invalid로 변경
   - 일정 생성 시도 → refresh_token으로 자동 갱신 → 성공
   - DB의 access_token 자동 업데이트 확인

이 단계는 외부 시스템과 일관성을 만드는 가장 어려운 부분입니다. 기본 원칙: native가 source of truth, Google은 best effort 미러링.
```

### 검증 기준 (DoD)

- [ ] TeamBoard 생성 일정 → Google에 5초 안에 반영
- [ ] TeamBoard 수정 → Google 반영
- [ ] TeamBoard 삭제 → Google 삭제
- [ ] Google API 실패 시 native만 저장 + 토스트 알림
- [ ] 토큰 만료 시 자동 갱신
- [ ] git 커밋: `feat(events): bidirectional sync to google calendar`

### 다음 단계
→ 2.3 Push 동기화

---

## 2.3 Push 동기화 (Watch API + Webhook)

**소요 시간**: ~3h
**선행 조건**: 2.2 완료
**참고 문서**: ARCHITECTURE.md (§5.1), API.md (§6.2, §7)

### 사전 준비 (수동)

- [ ] Vercel preview 또는 production URL이 있어야 함 (https://...)
- [ ] localhost는 webhook 받을 수 없음 — ngrok 또는 deploy 후 테스트

### 프롬프트

```
TeamBoard Phase 2.3을 시작합니다.

Google에서 만든 일정도 TeamBoard에 자동 반영되도록 push notification을 설정합니다.

1. src/lib/google/watch.ts 작성:
   - registerCalendarWatch(userId): calendar.events.watch 호출
     - id: `user_${userId}` (channelId)
     - type: 'web_hook'
     - address: https://[my-domain]/api/google/webhook (env.NEXT_PUBLIC_APP_URL 참조)
     - token: process.env.GOOGLE_CALENDAR_WEBHOOK_TOKEN
     - expiration: 7일 (기본 최대)
   - 응답의 resourceId, expiration을 google_sync_tokens 또는 별도 테이블에 저장

2. SCHEMA.md에 google_watch_channels 테이블 추가:
   - userId, calendarId, channelId, resourceId, expiresAt, syncToken (위 토큰 테이블과 통합 가능)
   - 일단 google_sync_tokens 테이블에 컬럼 추가하는 방식으로:
     - channelId, resourceId, expiresAt 추가
   - migrate

3. 2.1의 importInitialEvents가 끝나면 자동으로 registerCalendarWatch 호출하도록

4. src/app/api/google/webhook/route.ts 작성 (API.md §6.2):
   - POST 핸들러
   - 헤더 검증: x-goog-channel-id, x-goog-channel-token, x-goog-resource-id, x-goog-resource-state
   - token이 GOOGLE_CALENDAR_WEBHOOK_TOKEN과 일치하는지 확인
   - resourceState='sync' (초기 등록)는 무시하고 200 반환
   - channelId에서 userId 파싱 (user_ 접두사 제거)
   - syncCalendarChanges(userId) 호출 (비동기, await 안 함 — 빠른 200 반환)
   - 200 반환

5. src/lib/google/calendar-sync.ts 작성 (API.md §7 그대로):
   - syncCalendarChanges(userId) 함수
   - google_sync_tokens에서 syncToken 가져오기
   - calendar.events.list({ syncToken, pageToken }) 페이징
   - 각 이벤트:
     - status='cancelled' → events 테이블에서 삭제
     - 새 이벤트 → insert (source='google')
     - 기존 이벤트 + etag 변경 → update
   - 새 nextSyncToken 저장
   - revalidateTag('events') 호출

6. src/app/api/google/sync/route.ts 작성 (API.md §6.3):
   - POST: 인증 후 수동 syncCalendarChanges 호출
   - settings/connections의 "지금 동기화" 버튼이 이걸 호출

7. 동작 확인 (production/preview에서):
   a. Google Calendar 웹에서 새 일정 생성
   b. 30초 안에 TeamBoard dashboard에 보임 (페이지는 새로고침 필요)
   c. webhook이 호출되었는지 Vercel 로그 확인
   d. TeamBoard에서 페이지 새로고침 시 변경 반영
   e. Google에서 일정 삭제 → TeamBoard에서도 자동 삭제

8. 워치 채널 만료 처리:
   - 7일마다 만료
   - 일단 수동 갱신 (settings/connections에 "Watch 갱신" 버튼)
   - P3에서 cron으로 자동화

9. 함정:
   - localhost는 Google이 도달 못함 → preview/production 환경에서 테스트
   - webhook 처리는 200을 빠르게 반환해야 함 (10초 timeout) → 동기화는 비동기로
   - resourceState='exists' (변경) vs 'sync' (초기 등록) 구분
   - syncToken이 만료되면 (drift) full re-import 필요 → 410 에러 처리

10. 로깅:
    - webhook 호출 마다 console.log (channelId, resourceState)
    - sync 결과 (added/updated/deleted 카운트)
    - Vercel 로그에서 실제 변경 흐름 추적 가능해야 함

작업 끝나면 다음을 시연으로 보여주세요:
- Google Calendar에 새 일정 추가
- 30초 안에 TeamBoard에 보이는지
- Vercel 로그 스크린샷 (말로 묘사)
```

### 검증 기준 (DoD)

- [ ] Google에서 만든 일정 → 30초 안에 TeamBoard에 표시
- [ ] Google에서 수정/삭제 → TeamBoard 반영
- [ ] webhook 토큰 검증 동작 (잘못된 토큰 시 403)
- [ ] sync token이 google_sync_tokens 테이블에 갱신됨
- [ ] git 커밋: `feat(google): push notification + incremental sync`

### 다음 단계
→ 2.4 미니 캘린더 위젯

---

## 2.4 미니 캘린더 위젯

**소요 시간**: ~2h
**선행 조건**: 2.3 완료
**참고 문서**: DESIGNS.md (§8.5)

### 프롬프트

```
TeamBoard Phase 2.4를 시작합니다.

대시보드에 월간 미니 캘린더 위젯을 추가합니다. 이건 UI 작업 위주이고 데이터는 이미 있는 events 테이블 사용.

1. src/server/queries/events.ts에 추가:
   - getMonthEvents(workspaceId, year, month): 해당 월의 모든 이벤트
     - WHERE startAt >= 월 1일 AND startAt < 다음달 1일
   - 각 이벤트의 startAt에서 day만 추출하면 그 날짜에 점 표시할 데이터됨

2. src/components/features/calendar/MiniCalendar.tsx ('use client'):
   - DESIGNS.md §8.5 정확히 따르기
   - props: { events: Event[] }
   - useState로 currentMonth 관리
   - 헤더: "{년}년 {월}" + Google Calendar 멀티컬러 점 3개 (4285F4 EA4335 FBBC05) + ‹ › 네비
   - 요일 헤더: 일월화수목금토 (12px text-tertiary)
   - 셀 그리드:
     - aspect-ratio 1
     - 일정 있는 날: 셀 하단 중앙에 4×4 점 (Google 컬러 매핑은 일단 모두 4285F4 동일하게, 다중 컬러는 P3)
     - 오늘: bg var(--color-pill-blue) + text 흰색 + font-weight 500
     - 다른 달의 날짜: text-tertiary
     - 셀 클릭 시: 해당 날짜의 이벤트 popover (단순 리스트, 일단)

3. src/app/(app)/dashboard/page.tsx 갱신:
   - 우측 사이드 영역 위쪽에 MiniCalendar
   - 그 아래에 QuickLinkList
   - getMonthEvents Promise.all에 포함 (현재 월)

4. 셀 클릭 시 popover:
   - shadcn/ui 스타일 popover 또는 자체 구현
   - 해당 날짜의 events 표시 (시간 + 제목)
   - 비어있으면 "일정 없음"
   - "+ 일정 추가" 버튼 (EventDialog 열기, startAt 미리 채움)

5. ‹ › 클릭 시 prev/next 월:
   - URL state 또는 useState로 관리
   - 클라이언트 사이드 — 서버 데이터는 이미 다 받았으면 OK 아니면 추가 페치

6. /calendar 페이지에도 MiniCalendar를 더 큰 버전으로 (cell 더 크게):
   - 일정 있는 날의 첫 줄에 제목 일부 (truncate)
   - 풀 월간 뷰 느낌

7. 동작 확인:
   - 오늘 셀이 파란 배경 + 흰 글씨
   - 일정 있는 날에 점 표시
   - ‹ › 로 월 이동 (이전 월/다음 월의 데이터 로드)
   - 셀 클릭 시 popover에 해당 일정 표시

8. 디자인 검증:
   - DESIGNS.md §8.5 패턴과 비교
   - 셀 비율, 점 크기, 헤더 스타일 모두 일치하는지

작업 끝나면 본인의 dashboard 스크린샷 묘사 알려주세요. (실제로 본인이 가진 일정이 미니 캘린더에 점으로 보이는지)
```

### 검증 기준 (DoD)

- [ ] 오늘 날짜가 시각적으로 강조
- [ ] 일정 있는 날에 점 표시
- [ ] 셀 클릭 시 해당 일정 popover
- [ ] ‹ › 로 월 이동 동작
- [ ] /calendar 풀 뷰 동작
- [ ] git 태그: `v0.2.0-calendar`

### 다음 단계
→ Phase 3 — [phase-3-pwa.md](./phase-3-pwa.md)

---

## Phase 2 회고 질문

1. **Google API 쿼터를 얼마나 썼는가?** → Google Cloud Console의 quotas 확인. 일별 사용량을 sync 빈도와 비교.
2. **양방향 동기화의 일관성 깨진 적 있는가?** → 어떤 시나리오인지 메모. P3에서 reconciliation 로직 검토.
3. **Webhook이 안 들어온 적 있는가?** → 7일 만료 갱신 자동화 필요성 결정.
4. **외부 의존성이 추가됐다.** Google API outage가 있으면 어떻게 동작하는지 확인 — read는 캐시로 동작해야 함.
