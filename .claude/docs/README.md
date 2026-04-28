# PROMPTS — TeamBoard 단계별 실행 프롬프트

> 이 디렉토리에는 **Cursor / Claude Code에 그대로 복사 붙여넣을 수 있는 실행 프롬프트**가 들어있다.
> 각 Phase별로 작업 단위를 쪼갠 형태. 한 번에 모든 걸 시키지 말고, 한 단위씩 진행하면서 확인 → 다음.

---

## 사용 방법

### 1. 작업 시작 전

매 새 세션마다 다음을 Cursor / Claude Code에게 먼저 읽힌다.

```
다음 6개 문서를 모두 읽고 컨텍스트를 잡아주세요. 코드를 짜기 전에 이 문서들을 따라야 해요:
- CLAUDE.md  (작업 규칙, 코드 컨벤션, 안티패턴)
- PRD.md     (제품 스펙, 우선순위)
- ARCHITECTURE.md (기술 결정, 폴더 구조, 데이터 페칭 패턴)
- SCHEMA.md  (DB 모델)
- API.md     (Server Actions, Route Handlers)
- DESIGNS.md (디자인 시스템 토큰)

읽고 나서 "준비 완료" 라고만 답해주세요. 그 다음 단계로 넘어갑니다.
```

### 2. Phase별 실행

준비가 되면 해당 Phase의 프롬프트를 차례로 던진다. 각 Phase는 여러 개의 **작업 단위(prompt block)**로 쪼개져 있다. 한 번에 하나씩.

### 3. 각 단위 종료 시 검증

작업 단위가 끝나면 다음을 확인한다:

- [ ] `pnpm typecheck` 무에러
- [ ] `pnpm lint` 통과
- [ ] 기능 직접 동작 확인
- [ ] DESIGNS.md 토큰만 사용했는지 확인 (raw hex 검색: `grep -r "#[0-9a-fA-F]\{6\}" src/ --include="*.tsx"`)

문제 있으면 **다음 단위로 안 넘어간다.** 누적되면 더 큰 문제가 된다.

---

## 인덱스

### [Phase 0 — Setup](./phase-0-setup.md) (2일)

- 0.1 저장소 + Next.js 15 부트스트랩
- 0.2 Drizzle + NeonDB 연결
- 0.3 Auth.js v5 + Google OAuth
- 0.4 Vercel 배포

### [Phase 1 — MVP](./phase-1-mvp.md) (7일)

- 1.1 도메인 스키마 추가
- 1.2 Tailwind v4 + 디자인 토큰
- 1.3 레이아웃 셸 (TopBar, BottomNav)
- 1.4 대시보드 — 스탯 카드 + 다음 일정
- 1.5 할 일 CRUD (Server Action + 옵티미스틱)
- 1.6 빠른 링크 + OG 추출
- 1.7 반응형 + 빈 상태
- 1.8 본인 dogfooding 1일

### [Phase 2 — Google Calendar](./phase-2-calendar.md) (4일)

- 2.1 OAuth scope 확장 + 첫 import
- 2.2 양방향 쓰기 (Server Action ↔ Google)
- 2.3 Push 동기화 (Watch API + Webhook)
- 2.4 미니 캘린더 위젯

### [Phase 3 — PWA + 폴리싱](./phase-3-pwa.md) (3일)

- 3.1 manifest + Service Worker
- 3.2 알림 + 키보드 단축키
- 3.3 다크 모드 + 디테일

### [Phase 4 — 팀 기능](./phase-4-team.md) (7일)

- 4.1 워크스페이스 생성/전환
- 4.2 멤버 초대 + 역할
- 4.3 공유 데이터 (할 일 담당자, 링크 공유)
- 4.4 활동 피드
- 4.5 권한 격리 + 멀티 계정 테스트
- 4.6 멘션 + 알림

### [Phase 5 — 베타 출시](./phase-5-launch.md) (1일)

- 5.1 랜딩 페이지
- 5.2 Privacy / Terms
- 5.3 Analytics
- 5.4 디스콰이엇 / Twitter 공개

---

## 프롬프트 작성 원칙 (참고용)

내가 이 프롬프트들을 어떻게 짰는지 — 영준님이 향후 직접 프롬프트를 추가할 때 참고할 수 있도록.

1. **컨텍스트 우선** — 어떤 문서/파일을 먼저 봐야 하는지 명시
2. **작업 단위는 1~2시간** — 너무 크면 AI가 헤매고, 너무 작으면 컨텍스트 스위칭 비용
3. **인풋/아웃풋 명시** — "X 파일을 만든다", "Y 컴포넌트를 추가한다" 식으로 결과물을 말로 적는다
4. **검증 기준 포함** — 어떻게 알면 끝났다고 할 수 있는지
5. **다음 단계 힌트** — 끝났을 때 무엇을 하면 다음 단계로 넘어가는지

---

## 템플릿 (새 프롬프트 작성 시)

```markdown
## X.Y 작업 이름

**소요 시간**: ~Nh
**선행 조건**: X.Y-1 완료, [필요한 외부 설정]
**참고 문서**: [DOC1.md, DOC2.md의 특정 섹션]

---

### 프롬프트

\`\`\`
[Cursor / Claude Code에 던질 메시지 — 한국어, 명령형]
\`\`\`

---

### 검증 기준 (DoD)

- [ ] [기준 1]
- [ ] [기준 2]
- [ ] `pnpm typecheck` 무에러

### 다음 단계
→ X.(Y+1)
```
