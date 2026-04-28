# Phase 4 — 팀 기능 (7일)

> 목표: **2~3명 팀이 함께 쓸 수 있다.**
> 가장 큰 아키텍처 변화. 지금까지 isPersonal 워크스페이스만 다뤘다면, 이제 멀티 멤버 권한과 격리가 진짜로 시험된다.

---

## 4.1 워크스페이스 생성/전환

**소요 시간**: ~3h
**선행 조건**: Phase 3 완료
**참고 문서**: SCHEMA.md (workspaces 테이블), API.md (§5.4)

### 프롬프트

```
TeamBoard Phase 4.1을 시작합니다.

지금까지는 가입 시 자동 생성된 personal workspace만 썼습니다. 이제 사용자가 추가 워크스페이스를 만들고 전환할 수 있게 합니다.

1. src/lib/validations/workspace.ts 갱신/추가:
   - createWorkspaceInput, inviteMemberInput, removeMemberInput, updateRoleInput (API.md §3.4 그대로)

2. src/server/actions/workspace.ts에 createWorkspace 추가:
   - createWorkspace({ name, slug }):
     a. requireAuth
     b. slug unique 확인 (이미 있으면 'SLUG_TAKEN' 에러)
     c. 트랜잭션:
        - workspaces insert (isPersonal=false, ownerId=user.id)
        - workspaceMembers insert (role='owner')
        - activities insert ('created', 'workspace')
     d. revalidatePath('/settings')
     e. 성공 시 새 workspace 반환

3. src/server/queries/workspace.ts:
   - getMyWorkspaces(userId): 내가 멤버인 모든 워크스페이스 (개인 + 팀 모두)
   - getWorkspaceMembers(workspaceId): 멤버 리스트 (user 정보 join)

4. activeWorkspaceId 관리 변경:
   - 기존: 세션 콜백에서 personal 워크스페이스 자동 주입
   - 신규: cookie 또는 별도 user_settings 테이블에서 관리
   - 가장 단순한 방법: HTTP-only cookie 'active-workspace-id'
   - 미들웨어에서 cookie 읽어서 검증 (해당 워크스페이스 멤버인지)
   - 없으면 personal 워크스페이스 ID로 기본값

5. SCHEMA.md에 user_settings 추가는 일단 보류 (P5+):
   - 지금은 cookie 방식으로 단순하게

6. src/server/actions/workspace.ts에 switchWorkspace 추가:
   - switchWorkspace(workspaceId):
     a. 멤버십 확인
     b. cookies().set('active-workspace-id', workspaceId, { httpOnly: true, secure: true })
     c. redirect('/dashboard')

7. src/components/layout/WorkspaceSwitcher.tsx ('use client'):
   - TopBar에 추가
   - 현재 워크스페이스 이름 + 드롭다운 화살표
   - 클릭 시 popover:
     - 내 워크스페이스 리스트 (개인/팀 분리)
     - 각 항목 클릭 → switchWorkspace
     - 하단에 "+ 새 워크스페이스 만들기" → 다이얼로그

8. src/components/features/workspace/CreateWorkspaceDialog.tsx ('use client'):
   - name 입력
   - slug 자동 생성 (name → kebab-case)
   - slug 수정 가능
   - 생성 버튼 → createWorkspace + switch

9. settings/workspace/page.tsx:
   - 현재 워크스페이스 정보 표시
   - 이름 변경 가능 (owner만)
   - 멤버 리스트 (4.2에서 채움)

10. session 콜백 수정:
    - cookie에서 active-workspace-id 읽어서 검증
    - 없거나 invalid면 personal로 fallback
    - 검증된 ID를 session.user.activeWorkspaceId에 주입

11. 동작 확인:
    a. 새 워크스페이스 생성 ("Demo Team") → 자동 전환
    b. 모든 페이지가 새 워크스페이스 데이터 보임 (대시보드의 할 일이 비어있어야 함 — 새 워크스페이스니까)
    c. WorkspaceSwitcher에서 personal로 전환 → 기존 데이터 다시 보임
    d. workspaces, workspaceMembers 테이블에 정확히 들어왔는지

함정:
- middleware는 cookies().set 못 함 (response 객체 받아야 함) → action에서만 set
- 워크스페이스 전환 후에도 캐시된 RSC가 있으면 옛 데이터 보일 수 있음 → revalidatePath('/', 'layout') 사용
- slug 충돌: 사용자가 "team-1" 만들고 다른 사용자도 "team-1" 만들려고 하면 'SLUG_TAKEN' 친절히 안내

작업 끝나면 새 워크스페이스 만들고 전환하는 흐름 시연 결과 알려주세요.
```

### 검증 기준 (DoD)

- [ ] 새 워크스페이스 생성 + 자동 전환
- [ ] WorkspaceSwitcher로 워크스페이스 간 이동
- [ ] 각 워크스페이스의 데이터가 격리됨 (할 일/일정 모두)
- [ ] active-workspace-id cookie 정상 동작
- [ ] git 커밋: `feat(workspace): create + switch multi-workspace`

### 다음 단계
→ 4.2 멤버 초대

---

## 4.2 멤버 초대 + 역할

**소요 시간**: ~3h
**선행 조건**: 4.1 완료
**참고 문서**: API.md (§3.4, §5.4)

### 프롬프트

```
TeamBoard Phase 4.2를 시작합니다.

워크스페이스에 다른 사용자를 초대하고 역할을 관리합니다. 이번 단계는 이미 가입한 사용자만 초대 가능 (이메일 초대 토큰은 P5).

1. src/server/actions/workspace.ts에 추가 (API.md §5.4 패턴):

   - inviteMember({ workspaceId, email, role }):
     a. requireAuth
     b. requireWorkspaceMember (workspaceId)
     c. 권한 확인: role이 owner/admin이어야
     d. email로 user 찾기 → 없으면 'NOT_FOUND' 친절히 안내 ("아직 가입하지 않은 사용자예요")
     e. 이미 멤버인지 확인 → 'ALREADY_MEMBER'
     f. workspaceMembers insert
     g. activities insert
     h. revalidatePath('/settings/workspace')

   - updateMemberRole({ workspaceId, userId, role }):
     a. requireAuth
     b. owner만 가능
     c. owner 자신의 role은 변경 불가 (다른 owner로 양도하는 별도 액션 필요 — 일단 X)
     d. update

   - removeMember({ workspaceId, userId }):
     a. requireAuth
     b. owner/admin 가능 (단 본인은 leave action 별도)
     c. owner는 제거 불가
     d. delete

   - leaveWorkspace({ workspaceId }):
     a. requireAuth
     b. 본인이 owner면 'OWNER_CANNOT_LEAVE' (먼저 양도 필요)
     c. workspaceMembers delete (본인)
     d. active-workspace-id cookie가 이거였으면 personal로 reset

2. settings/workspace/page.tsx 갱신:
   - 멤버 리스트:
     - 아바타 + 이름 + 이메일 + 역할 뱃지
     - 본인 행은 "(나)" 표시
   - 역할 뱃지 컬러:
     - owner: lavender bg
     - admin: sky bg
     - member: 회색 bg
   - 각 행 우측 (본인 권한 따라):
     - owner인 본인이 보면: 다른 멤버에 대해 역할 변경 드롭다운 + 제거 버튼
     - admin이면: member에 대해서만 제거 가능
     - member이면: 액션 없음
   - 하단에 "멤버 초대" 버튼

3. src/components/features/workspace/InviteMemberDialog.tsx ('use client'):
   - email input
   - role 선택 (admin / member, 둘 중)
   - 초대 버튼 → inviteMember
   - 결과 토스트:
     - 성공: "{이름}님을 초대했어요"
     - NOT_FOUND: "아직 가입하지 않은 사용자예요. 먼저 가입을 안내해주세요"
     - ALREADY_MEMBER: "이미 멤버예요"

4. settings/page.tsx에 leave workspace 버튼 (개인 워크스페이스 제외):
   - 빨간 텍스트, 한 번 더 확인 다이얼로그
   - leaveWorkspace 호출
   - personal로 자동 전환

5. activity 액션 추가:
   - 'invited' / 'role_updated' / 'removed' 활동 로그
   - 활동 피드는 4.4에서 시각화

6. 동작 확인 (계정 2개 필요):
   a. 본인 계정 A에서 새 워크스페이스 "Test Team" 생성
   b. 친구 계정(또는 본인 두 번째 Google 계정) B를 초대
   c. B가 로그인 후 WorkspaceSwitcher에 "Test Team" 보임
   d. B가 전환 → 빈 대시보드 (멤버지만 데이터 없음)
   e. A가 B를 admin으로 승격 → B의 settings에서 역할 변경 표시
   f. A가 B를 제거 → B의 WorkspaceSwitcher에서 "Test Team" 사라짐
   g. A 본인은 leaveWorkspace 시도 시 'OWNER_CANNOT_LEAVE'

함정:
- email로 user 찾기는 case-sensitive할 수 있음 → toLowerCase 후 비교 권장
- 동시성: 같은 사람을 동시에 두 사람이 초대 시도 → DB unique constraint로 방어 (workspaceMembers PK가 (workspaceId, userId)니까 자동)
- 권한 체크가 여러 곳 흩어지므로 헬퍼 통일: requireRole(workspaceId, userId, ['owner', 'admin'])

이 단계 후 4.3에서 진짜 공유 데이터를 처리합니다.
```

### 검증 기준 (DoD)

- [ ] 다른 사용자 초대 후 그 사람의 워크스페이스 리스트에 보임
- [ ] 역할 변경/제거 동작
- [ ] 권한 없는 작업 시 'FORBIDDEN' 에러
- [ ] activities에 정확히 로그
- [ ] git 커밋: `feat(workspace): invite + role management`

### 다음 단계
→ 4.3 공유 데이터

---

## 4.3 공유 데이터 (할 일 담당자, 링크 공유)

**소요 시간**: ~2.5h
**선행 조건**: 4.2 완료
**참고 문서**: SCHEMA.md (assigneeId, isShared)

### 프롬프트

```
TeamBoard Phase 4.3을 시작합니다.

지금까지는 본인 데이터만 보였지만, 팀 워크스페이스에서는 공유가 핵심입니다.

A. 할 일 — 담당자 지정

1. tasks 테이블의 assigneeId는 이미 있음 (Phase 1)
2. updateTaskInput 검증 스키마는 이미 assigneeId 옵션 받음

3. TaskRow.tsx 갱신:
   - 우측에 담당자 아바타 표시 (본인이면 자기, 다른 사람이면 그 사람)
   - assigneeId가 null이면 "담당자 없음" 표시 (작은 회색)
   - 클릭 시 popover로 담당자 변경 (워크스페이스 멤버 리스트)

4. src/server/queries/tasks.ts 갱신:
   - getTodayTasks: 기존에는 본인 담당 할 일만이었는데, 이제 옵션으로:
     - 'mine': assigneeId = userId
     - 'all': workspace 전체
     - 기본은 'mine'

5. dashboard에 필터 토글 추가:
   - "내 할 일" / "팀 전체" 탭
   - 활성 탭은 파스텔 mint bg
   - URL 파라미터로 상태 보존 (?filter=all)

6. /tasks 페이지에서 담당자별 칼럼 뷰 (간단 칸반):
   - 멤버별로 담당 할 일 그룹화
   - 미배정 그룹도 표시

B. 빠른 링크 — 공유 토글

7. quickLinks 테이블의 isShared 이미 있음

8. AddLinkDialog 갱신:
   - "이 워크스페이스에 공유" 체크박스 (default: 본인 워크스페이스가 personal이면 hidden, 팀이면 표시)

9. QuickLinkRow 갱신:
   - 우측에 공유 표시 작은 아이콘 (lucide Users, isShared=true이면)
   - 본인 작성 링크가 아니면 [공유됨] 라벨 (작게)

10. getQuickLinks 갱신 (이미 있을 수도):
    - 본인 링크 + isShared 링크 union
    - position 정렬

11. 본인 링크 / 공유 링크 섹션 분리 (옵션):
    - 위쪽: 내 빠른 링크
    - 아래쪽: 팀 공유 링크

C. 일정 — 공유는 자동

12. events 테이블은 모두 workspaceId로 격리되므로:
    - 워크스페이스 멤버는 모두 그 워크스페이스의 일정을 봄
    - 별도 isShared 플래그 불필요

13. event 생성 시 creator 표시:
    - UpcomingEvents 행에 작은 아바타로 누가 만들었는지 표시 (본인이면 안 표시)

D. 동작 확인

14. A 계정에서:
    a. 팀 워크스페이스 진입
    b. 할 일 "PRD 검토" 추가, B에게 할당
    c. 빠른 링크 "Team Notion" 추가, isShared=true
    d. 일정 "팀 미팅" 추가

15. B 계정에서 같은 워크스페이스 진입:
    a. 대시보드 "팀 전체" 탭에서 PRD 검토가 본인에게 할당된 것으로 보임
    b. 빠른 실행에 "Team Notion" 보임 (공유됨 라벨)
    c. 다음 일정에 "팀 미팅" 보임 (A가 만든 거 + 본인 아바타로 creator 표시)
    d. PRD 검토 토글 시도 → 가능 (담당자라서)

16. B가 본인이 만들지 않은 isShared=false 링크에 접근 시도 → 안 보여야 함 (쿼리에서 자동 필터)

E. 권한 매트릭스 정리

각 액션에 대해 누가 할 수 있는지 명시 (CLAUDE.md 또는 ARCHITECTURE.md에 추가):

| 액션 | owner | admin | member |
|---|---|---|---|
| 워크스페이스 정보 보기 | ✓ | ✓ | ✓ |
| 워크스페이스 이름 변경 | ✓ | - | - |
| 멤버 초대 | ✓ | ✓ | - |
| 멤버 역할 변경 | ✓ | - | - |
| 멤버 제거 | ✓ | ✓ (member만) | - |
| 할 일 생성 | ✓ | ✓ | ✓ |
| 자기 할 일 수정/삭제 | ✓ | ✓ | ✓ |
| 남의 할 일 수정/삭제 | ✓ | ✓ | - |
| 일정 생성/수정/삭제 (자기) | ✓ | ✓ | ✓ |
| 일정 수정/삭제 (남의 것) | ✓ | ✓ | - |
| 공유 링크 생성 | ✓ | ✓ | ✓ |
| 공유 링크 삭제 (남의 것) | ✓ | ✓ | - |

위 매트릭스를 src/lib/permissions.ts에 함수로 구현:
- canEditTask(member, task): boolean
- canDeleteTask(member, task): boolean
- canEditEvent(member, event): boolean
- 등등

각 Server Action에서 이 함수를 호출해서 검증.
```

### 검증 기준 (DoD)

- [ ] 할 일 담당자 변경 동작
- [ ] 내 할 일 / 팀 전체 필터 동작
- [ ] 공유 링크가 모든 멤버에게 표시
- [ ] 권한 매트릭스대로 동작 (member가 남의 할 일 수정 시도 → 403)
- [ ] git 커밋: `feat(team): assign tasks + share quick links`

### 다음 단계
→ 4.4 활동 피드

---

## 4.4 활동 피드

**소요 시간**: ~2h
**선행 조건**: 4.3 완료
**참고 문서**: SCHEMA.md (activities), §6.5

### 프롬프트

```
TeamBoard Phase 4.4를 시작합니다.

지금까지 모든 액션이 activities 테이블에 로그되고 있습니다. 이제 시각화합니다.

1. src/server/queries/activities.ts:
   - getActivityFeed(workspaceId, { limit = 20, before? }): 페이지네이션
   - actor 정보 join (이미 SCHEMA.md §6.5에 있음)

2. src/lib/activity-renderer.ts:
   - renderActivity(activity): 한국어 텍스트 생성
   - 예:
     - { action: 'created', targetType: 'task', metadata: { title: 'PRD' } }
       → "{actor.name}님이 'PRD' 할 일을 추가했어요"
     - { action: 'completed', targetType: 'task', metadata: { title: 'PRD' } }
       → "{actor.name}님이 'PRD' 할 일을 완료했어요"
     - { action: 'created', targetType: 'event', metadata: { title: '팀 미팅' } }
       → "{actor.name}님이 '팀 미팅' 일정을 추가했어요"
     - { action: 'invited', targetType: 'member', metadata: { email, role } }
       → "{actor.name}님이 {email}님을 초대했어요"
   - 시간: formatDistanceToNowStrict + ko 로케일 ("3분 전")

3. src/components/features/activity/ActivityFeed.tsx ('use client'):
   - 리스트 형태:
     - 좌측: actor 아바타 (32×32)
     - 가운데: 활동 텍스트 + 시간
     - 우측: 활동 종류 아이콘 (작게)
   - 행 클릭 시: 해당 객체로 이동 또는 강조
     - task → /tasks?highlight={id}
     - event → /calendar?date={startAt}
     - workspace 활동 → /settings/workspace
   - 무한 스크롤 또는 "더 보기" 버튼

4. dashboard에 활동 피드 섹션 (개인 워크스페이스에서는 숨김):
   - 우측 사이드 영역 하단
   - 최근 5개만 + "전체 보기" 링크

5. /activities 페이지 (팀 워크스페이스만):
   - 풀 활동 피드
   - 날짜별 그룹화 (오늘 / 어제 / 더 이전)
   - 페이지네이션 (20개씩)

6. 실시간성 (단순 폴링):
   - 30초마다 새 활동 fetch
   - 새 활동 있으면 상단에 "새 활동 N개" 배너 클릭 시 prepend
   - Tanstack Query의 refetchInterval 사용
   - tab hidden일 때는 폴링 멈춤

7. 활동 텍스트 색 구분:
   - completed: mint accent
   - deleted: 회색 + 약간 작게
   - created: 기본
   - invited: lavender accent

8. 동작 확인:
   - A가 할 일 추가 → 30초 안에 B의 활동 피드에 보임
   - 활동 클릭 → 해당 할 일로 이동 + 잠시 강조 (highlight 애니메이션)
   - 30개 이상 활동 시 페이지네이션 동작

9. metadata 활용:
   - title 표시 (현재 객체가 삭제됐어도 metadata에 스냅샷 있어서 표시 가능)
   - 이게 SCHEMA.md에서 metadata jsonb에 title 저장한 이유

함정:
- 활동 너무 많으면 노이즈 → 본인 활동은 표시 안 하는 옵션 (settings)
- 폴링은 사용자 많아지면 부담 → SSE 또는 push notification으로 마이그 (P5+)
- 삭제된 객체로 이동 시도 → "이미 삭제됐어요" 토스트
```

### 검증 기준 (DoD)

- [ ] 활동 피드 텍스트가 자연스러운 한국어
- [ ] 30초 폴링으로 새 활동 자동 도착
- [ ] 활동 클릭 시 해당 객체로 이동
- [ ] 활동 종류별 시각 차이 (색/아이콘)
- [ ] git 커밋: `feat(team): activity feed with polling`

### 다음 단계
→ 4.5 권한 격리 + 멀티 계정 테스트

---

## 4.5 권한 격리 + 멀티 계정 테스트

**소요 시간**: ~2h
**선행 조건**: 4.4 완료
**참고 문서**: ARCHITECTURE.md (§9 보안)

### 프롬프트

```
TeamBoard Phase 4.5를 시작합니다.

이번 단계는 새 기능 추가가 아니라 **검증과 보안 강화**입니다. 멀티 계정으로 실제 사용 시나리오를 시험합니다.

A. 코드 점검

1. 모든 Server Action 첫 줄에 requireAuth 호출 확인:
   grep -r "use server" src/server/actions/
   각 파일 맨 위에 requireAuth 호출 있는지 수동 확인

2. 모든 query 함수에 workspaceId 필터 확인:
   - 모든 SELECT에 WHERE workspaceId = ? 또는 join을 통한 격리
   - 누락된 곳이 있는지 grep + 수동 검토

3. 모든 mutation에 ownership 검증 확인:
   - update/delete 전에 SELECT로 워크스페이스 일치 확인
   - 일치 안 하면 'NOT_FOUND' 또는 'FORBIDDEN'

4. 권한 체크 헬퍼 통합 (ARCHITECTURE.md §9.1):
   - src/lib/permissions.ts에 모든 권한 함수 한 곳에
   - canEditTask, canDeleteTask, canEditEvent, canDeleteEvent, canManageWorkspace, canInviteMembers 등
   - 각 Server Action이 이 헬퍼를 호출

B. 침투 테스트 시나리오 (수동)

5. 두 계정 A, B로 다음을 시도:
   a. A가 자신의 워크스페이스에서 task 생성. B가 같은 워크스페이스의 멤버가 아닌 상태에서:
      - 직접 URL로 task 페이지 접근 → 안 보여야
      - DevTools에서 Server Action 호출 시도 (taskId 알고 있다고 가정) → 'FORBIDDEN'

   b. A가 owner, B가 member인 팀 워크스페이스에서:
      - B가 A의 task를 삭제 시도 → 'FORBIDDEN'
      - B가 자기 task는 삭제 가능 → ✓
      - B가 다른 멤버 초대 시도 → 'FORBIDDEN'

   c. workspaceMembers 테이블 직접 변조 시도:
      - 일반 SQL은 없으므로 Server Action으로만 가능
      - removeMember는 owner/admin만 → ✓ 검증

6. 응답에서 정보 누설 점검:
   - NOT_FOUND vs FORBIDDEN 메시지가 같아야 함 (객체 존재 여부 누설 방지)
   - 일반화된 메시지: "이 작업을 할 수 없어요" (구체적 사유 X)

C. 자동화된 테스트

7. pnpm add -D vitest @testing-library/react

8. tests/unit/permissions.test.ts 작성:
   - 각 권한 함수의 모든 경우 (owner/admin/member × 자기/남의 객체)
   - 표 형태로 케이스 정리

9. tests/e2e/multi-account.test.ts (Playwright):
   - 두 브라우저 컨텍스트로 동시 시뮬레이션
   - 워크스페이스 격리 시나리오
   - 권한 시나리오

10. CI에 테스트 추가:
    - pnpm test (vitest)
    - pnpm test:e2e (playwright)

D. Rate limiting 준비 (구현은 P3+)

11. 일단 인터페이스만:
    - src/lib/rate-limit.ts에 checkRateLimit(key, limit, window) stub
    - Server Action 진입 시 호출 (현재는 항상 통과)
    - 실제 구현은 @upstash/ratelimit + Vercel KV 도입 시 (별도 작업)

E. 보안 헤더

12. next.config.ts에 보안 헤더 추가:
    - X-Frame-Options: DENY
    - X-Content-Type-Options: nosniff
    - Referrer-Policy: same-origin
    - Permissions-Policy: 카메라/마이크 사용 안 함 명시

13. CSP 헤더 (어렵지만 가치 큼):
    - 일단 report-only 모드로 시작
    - default-src 'self'
    - script-src 'self' 'unsafe-inline' (Next inline 때문)
    - 점진적 강화

F. 문서화

14. CLAUDE.md에 보안 체크리스트 추가:
    - 모든 Server Action 첫 줄: requireAuth
    - 모든 mutation: ownership 검증
    - workspaceId 필터 누락 점검 grep 명령

작업 끝나면:
- 실제 시도한 침투 시나리오 결과
- 자동화 테스트 통과 여부
알려주세요.
```

### 검증 기준 (DoD)

- [ ] 모든 Server Action에 requireAuth + 권한 체크
- [ ] 침투 시나리오 7개 모두 'FORBIDDEN' 반환
- [ ] 자동화 테스트 통과
- [ ] 보안 헤더 적용
- [ ] git 커밋: `chore(security): permission isolation + tests`

### 다음 단계
→ 4.6 멘션 + 알림

---

## 4.6 멘션 + 알림

**소요 시간**: ~2h
**선행 조건**: 4.5 완료
**참고 문서**: 없음 (새 영역)

### 프롬프트

```
TeamBoard Phase 4.6을 시작합니다. Phase 4 마무리.

A. @멘션

1. TaskInput 갱신:
   - 입력 중 @ 키 입력 시 멤버 자동완성 popover
   - 화살표 키로 선택, Tab/Enter로 확정
   - 선택 시 텍스트에 @{name} 삽입 + assigneeId 자동 설정
   - 한국어 이름 검색 ('영준' 입력 시 '윤영준' 나옴)

2. tasks 테이블에 mentions jsonb 컬럼 추가:
   - 멘션된 사용자 ID 배열
   - migration

3. createTask/updateTask 액션에서 mentions 파싱:
   - title에서 @{name} 추출
   - 워크스페이스 멤버 중 매칭
   - mentions 배열에 저장

4. TaskRow에서 mentions 시각화:
   - title 안의 @{name}을 mint accent 배경 칩으로

B. 알림 (in-app)

5. SCHEMA.md에 notifications 테이블 추가:
   - id, userId, type ('mention' | 'assigned' | 'due_soon' | 'event_soon')
   - referenceType, referenceId
   - read (boolean)
   - createdAt
   - migration

6. 멘션/할당 시 알림 생성:
   - createTask, updateTask에서 mentions 또는 assigneeId 변경 감지
   - 본인이 아닌 사람에게 알림 insert

7. src/components/layout/NotificationBell.tsx ('use client'):
   - TopBar 우측에 종 아이콘
   - 미읽음 카운트 빨간 점 (count > 0)
   - 클릭 시 popover에 알림 리스트
   - 30초 폴링으로 새 알림 확인

8. 알림 클릭 시:
   - 해당 객체로 이동
   - read=true로 마킹

9. settings에 알림 설정:
   - 멘션 알림 on/off
   - 할당 알림 on/off
   - 마감 임박 알림 on/off
   - 일정 5분 전 알림 on/off

C. 브라우저 푸시 알림 (3.2 연계)

10. 멘션/할당 알림이 생성되면 동시에:
    - notification-scheduler.ts에서 권한 있을 시 sendNotification 호출
    - 단, 본인이 같은 탭에서 작업한 거면 알림 안 보냄 (자기 멘션은 의미 없음)
    - tag로 중복 방지

D. 이메일 알림 (P5+, 일단 인터페이스만)

11. src/lib/email.ts 인터페이스 stub:
    - sendNotificationEmail(userId, notification)
    - 실제 구현은 Resend/SendGrid 도입 시
    - 지금은 console.log만

E. 동작 확인

12. A가 할 일 입력 시 "@영준 PRD 검토" 입력 → @영준 자동완성 → 선택
13. 저장 시 B(영준)에게 알림 도착 — TopBar 종에 빨간 점
14. B의 종 클릭 → 알림 리스트에 "A님이 할 일에서 멘션했어요"
15. 클릭 → 해당 task로 이동
16. 알림 읽음 처리

F. 마무리

17. Phase 4 전체 회고:
    - 본인이 친구와 실제로 같이 써보기 (가능하면)
    - 어색한 점 메모
    - dogfooding 1일 추가 권장 (4.7 만들지 않고 4.6에 통합)

git 태그: v0.4.0-team
```

### 검증 기준 (DoD)

- [ ] @멘션 자동완성 동작
- [ ] 멘션 시 상대방에게 in-app 알림
- [ ] 권한 있으면 브라우저 푸시 알림
- [ ] 알림 클릭 시 해당 객체로 이동
- [ ] settings에 알림 설정
- [ ] git 태그: `v0.4.0-team`

### 다음 단계
→ Phase 5 — [phase-5-launch.md](./phase-5-launch.md)

---

## Phase 4 회고 질문

1. **권한 체크가 누락된 곳을 찾았는가?** → 어떤 패턴이 흔하게 빠뜨려졌는지 → 코드 리뷰 체크리스트 갱신
2. **활동 피드가 노이즈가 됐는가?** → 어떤 활동을 빼야 자연스러운지
3. **멀티 계정 테스트에서 발견된 가장 큰 버그는?** → 그 패턴이 다른 곳에도 있을 가능성
4. **Phase 5 베타 출시 전 가장 큰 우려는?** → 미리 해결 또는 출시 후 빠른 fix 계획

---

## Phase 4 완료 시 시스템 상태

- 사용자가 여러 워크스페이스 운영 가능
- 팀 멤버 초대 + 역할 관리
- 할 일 담당자 지정 + @멘션
- 빠른 링크 공유
- 활동 피드 (30초 폴링)
- 권한 격리 + 자동 테스트
- in-app 알림 + 브라우저 푸시

→ 외부 사용자에게 던질 준비 완료
