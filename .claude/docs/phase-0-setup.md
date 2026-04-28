# Phase 0 — Setup (2일)

> 목표: **개발 환경이 갖춰져 있고 첫 PR이 머지 가능한 상태.**
> 끝나면 Vercel preview URL에서 Google 로그인이 동작하는 상태가 된다.

---

## 0.1 저장소 + Next.js 15 부트스트랩

**소요 시간**: ~1h
**선행 조건**: 없음
**참고 문서**: CLAUDE.md (§2 기술 스택, §3 폴더 구조), ARCHITECTURE.md (§2 폴더 구조)

### 사전 준비 (수동)

이건 사람이 한다 — AI에게 시키지 않는다.

- [ ] GitHub에서 `teamboard` private 저장소 생성
- [ ] 로컬에 클론 후 빈 디렉토리에서 시작
- [ ] Node.js 22+ 설치 확인 (`node -v`)
- [ ] pnpm 설치 (`npm i -g pnpm`)

### 프롬프트

```
TeamBoard 프로젝트의 Phase 0.1을 시작합니다.

CLAUDE.md의 §2 기술 스택과 §3 폴더 구조를 따라서 다음을 진행해주세요:

1. `pnpm create next-app@latest .` 로 Next.js 15 설치 — 옵션은 다음과 같이:
   - TypeScript: yes
   - ESLint: no (Biome로 대체)
   - Tailwind CSS: yes (v4가 기본)
   - src/ directory: yes
   - App Router: yes
   - Turbopack: yes
   - import alias: @/* 기본

2. 기본 생성된 src/app 안의 boilerplate 페이지를 단순한 "TeamBoard" 한 줄로 정리

3. tsconfig.json에 다음 옵션 추가:
   - "strict": true (이미 있음, 확인)
   - "noUncheckedIndexedAccess": true
   - "noImplicitOverride": true

4. Biome 설치:
   - pnpm add -D @biomejs/biome
   - biome.json 작성: formatter on, linter on, 인덴트 2 spaces, semicolons always
   - package.json scripts에 "lint": "biome check ." "format": "biome format --write ." 추가
   - ESLint 관련 파일 모두 제거 (next.config.ts에서도)

5. .env.example 빈 파일 생성

6. .gitignore에 .env*.local 들어있는지 확인 (Next.js 기본에 있을 것)

7. ARCHITECTURE.md §2의 폴더 구조에 맞춰 빈 디렉토리만 미리 만들기:
   - src/components/ui
   - src/components/features
   - src/components/layout
   - src/db
   - src/lib/validations
   - src/lib/google
   - src/server/actions
   - src/server/queries
   - src/hooks
   - src/providers

8. 프로젝트 루트에 CLAUDE.md, PRD.md, ARCHITECTURE.md, SCHEMA.md, API.md, DESIGNS.md, ROADMAP.md 7개 문서 복사 (이미 가지고 있다고 가정)

마지막에:
- pnpm dev 실행했을 때 localhost:3000에서 "TeamBoard" 한 줄이 보이는지 확인
- pnpm typecheck, pnpm lint 모두 통과하는지 확인

작업 끝나면 변경된 파일 리스트를 요약으로 보여주세요.
```

### 검증 기준 (DoD)

- [ ] `pnpm dev` → localhost:3000 → "TeamBoard" 표시
- [ ] `pnpm typecheck` 무에러
- [ ] `pnpm lint` 통과
- [ ] 폴더 구조가 ARCHITECTURE.md와 일치
- [ ] git에 첫 커밋 생성 (`feat: bootstrap Next.js 15 + Biome`)

### 다음 단계
→ 0.2 Drizzle + NeonDB

---

## 0.2 Drizzle + NeonDB 연결

**소요 시간**: ~1.5h
**선행 조건**: 0.1 완료
**참고 문서**: SCHEMA.md (§3, §4, §5)

### 사전 준비 (수동)

- [ ] [Neon 콘솔](https://console.neon.tech/)에서 프로젝트 생성
- [ ] Region: AWS Asia Pacific 1 (Tokyo) 추천 (한국 사용자 latency)
- [ ] Connection string 두 개 복사: pooled / unpooled
- [ ] `.env.local` 생성 후 다음 추가:
  ```
  DATABASE_URL=[pooled connection string]
  DATABASE_URL_UNPOOLED=[unpooled connection string]
  ```

### 프롬프트

```
TeamBoard Phase 0.2를 시작합니다.

SCHEMA.md를 참조해서 다음을 진행해주세요. 이 단계에서는 Auth.js 4개 테이블 + workspaces, workspaceMembers 만 우선 만듭니다 (나머지는 Phase 1.1).

1. 패키지 설치:
   pnpm add drizzle-orm @neondatabase/serverless
   pnpm add -D drizzle-kit tsx

2. drizzle.config.ts 작성 (SCHEMA.md §5 참고)

3. src/db/schema.ts 작성:
   - SCHEMA.md §3에서 다음만 우선 옮기기:
     - users, accounts, sessions, verificationTokens (Auth.js 4종)
     - workspaces, workspaceMembers
     - 관련 enum: memberRoleEnum
     - 관련 relations
     - inferred types
   - 다른 테이블/enum은 주석으로 "TODO: Phase 1.1"이라고만 남기기

4. src/db/index.ts 작성 (SCHEMA.md §4)

5. package.json scripts 추가:
   - "db:generate": "drizzle-kit generate"
   - "db:migrate": "drizzle-kit migrate"
   - "db:studio": "drizzle-kit studio"

6. pnpm db:generate 실행해서 마이그레이션 SQL 생성
7. 생성된 SQL 파일 확인 (src/db/migrations/0000_*.sql)
8. pnpm db:migrate 실행해서 Neon에 적용
9. pnpm db:studio 실행해서 테이블이 실제로 만들어졌는지 확인

확인 후 변경 파일 리스트를 보여주세요. 의심되는 부분이 있으면 진행 전에 먼저 물어봐주세요.
```

### 검증 기준 (DoD)

- [ ] `pnpm db:studio` → users, accounts, sessions, verificationTokens, workspaces, workspaceMembers 6개 테이블 보임
- [ ] 모든 테이블이 SCHEMA.md 명세와 일치 (컬럼, 타입, 인덱스)
- [ ] `pnpm typecheck` 무에러
- [ ] git 커밋: `feat(db): add auth.js + workspace schema`

### 다음 단계
→ 0.3 Auth.js v5

---

## 0.3 Auth.js v5 + Google OAuth

**소요 시간**: ~1.5h
**선행 조건**: 0.2 완료
**참고 문서**: ARCHITECTURE.md (§4 인증), API.md (§4 인증 헬퍼, §6.1)

### 사전 준비 (수동)

- [ ] [Google Cloud Console](https://console.cloud.google.com/)에서 프로젝트 생성
- [ ] APIs & Services → Credentials → Create OAuth 2.0 Client ID
- [ ] Application type: Web application
- [ ] Authorized JavaScript origins: `http://localhost:3000`
- [ ] Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
- [ ] Client ID, Client Secret 복사
- [ ] `.env.local`에 추가:
  ```
  AUTH_SECRET=[openssl rand -base64 32 결과]
  AUTH_URL=http://localhost:3000
  AUTH_GOOGLE_ID=...
  AUTH_GOOGLE_SECRET=...
  ```

### 프롬프트

```
TeamBoard Phase 0.3을 시작합니다.

ARCHITECTURE.md §4와 API.md §4, §6.1을 참고해서 Auth.js v5를 설정합니다.

이 단계에서는 calendar scope는 아직 추가하지 않습니다 (Phase 2). 기본 openid, email, profile 만 사용합니다.

1. 패키지 설치:
   pnpm add next-auth@beta @auth/drizzle-adapter

2. src/lib/auth.ts 작성:
   - ARCHITECTURE.md §4.1을 따르되, scope에서 calendar.events 제거
   - DrizzleAdapter 연결
   - session strategy: 'database'
   - events.createUser 콜백에서 개인 워크스페이스 자동 생성:
     - workspaces 테이블에 isPersonal=true, ownerId=user.id, name="나의 워크스페이스", slug=`personal-${user.id.slice(0, 8)}`
     - workspaceMembers 테이블에 role='owner'로 추가
   - callbacks.session에서 user.id, user.activeWorkspaceId를 세션에 주입
   - getPersonalWorkspace 헬퍼 함수도 같이 작성 (src/lib/auth.ts 안에 두거나 별도 파일)

3. src/app/api/auth/[...nextauth]/route.ts 작성 (API.md §6.1)

4. src/lib/auth-helpers.ts 작성 (API.md §4의 requireAuth, requireWorkspaceMember)

5. middleware.ts 루트에 작성 (ARCHITECTURE.md §4.2)

6. 타입 확장: src/types/next-auth.d.ts 생성해서 Session 타입에 user.id, user.activeWorkspaceId 추가

7. src/app/login/page.tsx (auth 그룹 X, 단순 페이지로) 작성:
   - "TeamBoard에 로그인" 헤더
   - "Google로 시작하기" 버튼 (signIn 호출)
   - 디자인은 일단 기본 Tailwind만 (Phase 1.2에서 토큰화)

8. src/app/(app)/layout.tsx 만들기:
   - 인증 체크: !session?.user → redirect('/login')
   - children만 렌더 (헤더 등은 Phase 1.3)

9. src/app/(app)/dashboard/page.tsx:
   - "환영합니다, ${user.name}님" 한 줄
   - 로그아웃 버튼 (signOut 호출)

10. 동작 확인:
   - localhost:3000/login → Google 로그인 → /dashboard로 리다이렉트
   - users, accounts, sessions, workspaces, workspaceMembers 테이블에 데이터 들어왔는지 확인
   - 새 탭에서 localhost:3000/dashboard 직접 접속 시 자동 리다이렉트 확인
   - 로그아웃 후 dashboard 접근 시 /login으로 리다이렉트 확인

문제가 있으면 멈추고 어떤 단계에서 멈췄는지 알려주세요. 흔한 함정:
- AUTH_URL이 localhost:3000 인지
- Google Cloud Console의 redirect URI가 정확히 .../api/auth/callback/google 인지
- DATABASE_URL의 SSL 옵션
```

### 검증 기준 (DoD)

- [ ] localhost:3000/login → Google 로그인 → dashboard 진입
- [ ] 로그인 시 workspaces 테이블에 isPersonal=true 레코드 1건 생성
- [ ] 로그인 시 workspaceMembers 테이블에 role=owner 1건 생성
- [ ] 미인증 상태에서 /dashboard → /login 리다이렉트
- [ ] 인증된 상태에서 /login 진입 시 /dashboard로 리다이렉트 (선택)
- [ ] git 커밋: `feat(auth): add google oauth with auto-workspace`

### 다음 단계
→ 0.4 Vercel 배포

---

## 0.4 Vercel 배포

**소요 시간**: ~1h
**선행 조건**: 0.3 완료
**참고 문서**: ARCHITECTURE.md (§11 배포 파이프라인)

### 사전 준비 (수동)

- [ ] [Vercel](https://vercel.com/) 계정 + GitHub 연결
- [ ] 저장소를 `main` 브랜치로 push
- [ ] Vercel에서 import → 자동 감지 → Deploy
- [ ] 첫 배포는 환경 변수 없어서 실패하는 게 정상

### 프롬프트

```
TeamBoard Phase 0.4를 시작합니다. Vercel 배포 마무리입니다.

대부분 수동 작업이지만 다음을 도와주세요:

1. .env.example 정리:
   다음 변수들이 모두 들어있는지 확인. 값은 비워두고 주석으로 설명만:
   - DATABASE_URL
   - DATABASE_URL_UNPOOLED
   - AUTH_SECRET
   - AUTH_URL
   - AUTH_GOOGLE_ID
   - AUTH_GOOGLE_SECRET

2. .github/workflows/ci.yml 작성 (ARCHITECTURE.md §11.3):
   - PR/push에서 typecheck, lint, build 실행
   - Node 22, pnpm 사용
   - 환경 변수는 더미 값 (빌드만 통과하면 됨)

3. README.md 작성 (간단하게):
   - 프로젝트 한 줄 설명
   - 기술 스택 리스트
   - 로컬 개발 시작 방법 (.env.example 복사 → .env.local 작성 → pnpm install → pnpm db:migrate → pnpm dev)
   - 사용된 다른 문서 6개 링크

4. next.config.ts 점검:
   - typescript.ignoreBuildErrors: false 보장
   - eslint.ignoreDuringBuilds: true (Biome 쓰니까)

수동 작업 가이드도 같이 만들어주세요:

A. Vercel 대시보드 → 프로젝트 → Settings → Environment Variables 에서:
   - DATABASE_URL: Neon pooled
   - DATABASE_URL_UNPOOLED: Neon unpooled
   - AUTH_SECRET: openssl rand -base64 32 (로컬과 다른 값으로 새로 생성 권장)
   - AUTH_URL: 비워두기 (Vercel이 자동 설정)
   - AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET: 동일

B. Google Cloud Console → 기존 OAuth client에:
   - Authorized JavaScript origins: https://[your-vercel-url].vercel.app 추가
   - Authorized redirect URIs: https://[your-vercel-url].vercel.app/api/auth/callback/google 추가

C. Vercel에서 Redeploy

D. 배포된 URL에서 Google 로그인 동작 확인

이 가이드를 README.md 또는 별도 DEPLOYMENT.md에 정리해주세요.
```

### 검증 기준 (DoD)

- [ ] Vercel preview URL에서 로그인 동작
- [ ] CI 워크플로우가 PR마다 실행 (테스트 PR 하나 만들어서 확인)
- [ ] README.md에서 30초 안에 다른 사람이 시작 가능
- [ ] git 커밋: `chore: add deployment + CI pipeline`

### 다음 단계
→ Phase 1 시작 — [phase-1-mvp.md](./phase-1-mvp.md)

---

## Phase 0 회고

끝났을 때 다음을 본인에게 묻기:

- 가장 시간이 많이 걸린 부분은? → 다음 사이클에 다르게 할 수 있는가
- 환경 설정이 막혔을 때 어디를 봤는가 → 그 검색이 README나 트러블슈팅 문서로 가야 하는지
- DESIGNS.md가 아직 코드에 안 들어왔는데 이상한 색이 끼어들었는가 → Phase 1.2에서 일괄 정리

여기까지 잘 됐다면 본격적인 코드 작업이 시작되는 Phase 1으로 넘어간다.
