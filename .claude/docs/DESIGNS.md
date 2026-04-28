# TeamBoard Design System

> 첨부된 레퍼런스 대시보드 스크린샷에서 추출한 디자인 언어. 이후 모든 화면·컴포넌트 디자인의 단일 출처(single source of truth)로 사용한다.

---

## 1. 디자인 철학

**"정보는 명확하게, 감정은 부드럽게."**

TeamBoard는 업무 도구지만 도구처럼 차갑게 보이지 않는다. 핵심 원칙은 다음 네 가지다.

- **파스텔 카드로 정보 카테고리 구분** — 일정 / 할 일 / 마감 / 성취를 색상 자체로 분류한다. 텍스트 라벨이 없어도 눈으로 구역이 잡힌다.
- **부드러운 둥근 모서리** — 모든 컨테이너가 12~24px의 큰 라운드를 쓴다. 직각이 거의 없다.
- **얕은 그림자, 진한 색** — 그림자는 깊이감용으로만 아주 살짝. 강조는 그림자가 아니라 색의 채도로 한다.
- **숫자는 크게, 라벨은 작게** — 대시보드의 핵심은 한눈에 들어오는 숫자다. 24~32px의 큰 숫자 + 11~12px의 보조 라벨이 기본 패턴.

레퍼런스 무드 키워드: _iOS 17, Notion Calendar, Linear, Apple Health_

---

## 2. 컬러 시스템

### 2.1 Brand & Premium

가장 중요하게 강조하고 싶은 단 하나의 카드(예: 신규 기능 안내, 프리미엄 위젯, 액션 유도)에만 사용. 한 화면에 1개 이하.

| Token                 | Light     | Dark      | 용도                 |
| --------------------- | --------- | --------- | -------------------- |
| `--brand-purple-from` | `#7B6FF0` | `#7B6FF0` | 그라디언트 시작점    |
| `--brand-purple-to`   | `#A593F2` | `#A593F2` | 그라디언트 끝점      |
| `--brand-purple-text` | `#FFFFFF` | `#FFFFFF` | 그라디언트 위 텍스트 |

```css
background: linear-gradient(
  135deg,
  var(--brand-purple-from) 0%,
  var(--brand-purple-to) 100%
);
```

### 2.2 Surface Pastels (스탯 카드 4종)

대시보드의 시그니처. 같은 채도의 부드러운 파스텔 4종으로 카테고리를 구분한다. 각 색상은 `bg` (배경) / `text` (숫자·라벨) / `accent` (아이콘 배지) 3단계로 사용한다.

| 카테고리        | 의미      | bg        | text      | accent    | 사용처       |
| --------------- | --------- | --------- | --------- | --------- | ------------ |
| **Sky** 🟦      | 정보·일정 | `#E8F1FE` | `#1E5FCC` | `#4B89F0` | 오늘 일정    |
| **Mint** 🟩     | 진행·완료 | `#E6F4EA` | `#1E7E3C` | `#34A853` | 할 일        |
| **Coral** 🟧    | 긴급·마감 | `#FCEBE2` | `#C44A1F` | `#F08560` | 마감 임박    |
| **Lavender** 🟪 | 성취·집중 | `#F1EAFB` | `#6B4BC8` | `#9479E0` | 이번 주 완료 |

> 같은 카드 안에서 `bg`-`text`는 항상 같은 패밀리를 쓴다. 절대 검은색이나 회색 텍스트를 파스텔 위에 얹지 않는다.

### 2.3 Time Pill (시간 칩)

`다음 일정` 행 좌측의 시간 표시. 솔리드 블루 계열에 흰 글씨.

| Token              | Hex       | 용도                                      |
| ------------------ | --------- | ----------------------------------------- |
| `--pill-blue`      | `#4B7BEC` | 일반 일정                                 |
| `--pill-blue-deep` | `#3F5FC9` | 강조 일정 (예: 디자인 리뷰처럼 본인 발표) |
| `--pill-mint`      | `#34A853` | 완료된 일정 (옵션)                        |
| `--pill-coral`     | `#F08560` | 마감/지연 일정                            |

라운드는 **8px 이하**(완전 라운드 X). 패딩 `10px 14px`, 폰트 `12px / 500`.

### 2.4 Neutrals

| Token              | Hex       | 용도                          |
| ------------------ | --------- | ----------------------------- |
| `--bg-page`        | `#F7F8FA` | 최외곽 페이지 배경            |
| `--bg-surface`     | `#FFFFFF` | 카드 표면                     |
| `--bg-subtle`      | `#F2F4F7` | 카드 안의 보조 표면 (호버 등) |
| `--text-primary`   | `#1F2937` | 본문, 제목                    |
| `--text-secondary` | `#6B7280` | 보조 설명, 시간 라벨          |
| `--text-tertiary`  | `#9CA3AF` | 플레이스홀더, 비활성          |
| `--border-default` | `#EAECEF` | 카드 외곽선, 구분선           |
| `--border-subtle`  | `#F2F4F7` | 행 구분선                     |

다크모드는 `--bg-page #0F1115`, `--bg-surface #1A1D24` 기반. 파스텔은 채도를 30~40% 낮추고 명도 반전.

### 2.5 Status Badge

마감 임박 등에서 쓰는 시간 강조 컬러.

```
긴급 시간 텍스트: #DC4A2D (예: 13:00이 빨갛게 표시될 때)
완료된 텍스트: 본문색의 50% opacity + line-through
```

---

## 3. 타이포그래피

### 3.1 폰트

```css
font-family:
  "Pretendard",
  "Pretendard Variable",
  -apple-system,
  BlinkMacSystemFont,
  "SF Pro Text",
  system-ui,
  sans-serif;
```

한글 타이포가 핵심이므로 Pretendard 우선. 영문/숫자는 Pretendard의 라틴 글리프 사용 (별도 폰트 X — 일관성 유지).

### 3.2 스케일

| 토큰             | size / line-height / weight | 용도                                          |
| ---------------- | --------------------------- | --------------------------------------------- |
| `display`        | 32 / 36 / 600               | 스탯 카드의 대표 숫자 (예: "2건"의 "2")       |
| `display-sm`     | 24 / 28 / 600               | 보조 숫자                                     |
| `h1`             | 20 / 28 / 600               | 페이지 타이틀 (잘 안 씀)                      |
| `h2`             | 16 / 22 / 600               | 카드 제목 (예: "오늘의 업무 대시보드")        |
| `h3`             | 14 / 20 / 600               | 소섹션 제목 (예: "다음 일정", "오늘의 할 일") |
| `body`           | 14 / 20 / 400               | 일반 본문, 리스트 아이템 타이틀               |
| `body-sm`        | 13 / 18 / 400               | 리스트 아이템 부제                            |
| `caption`        | 12 / 16 / 400               | 시간 라벨, 메타 정보                          |
| `caption-strong` | 12 / 16 / 500               | 스탯 카드의 라벨 ("오늘 일정", "할 일")       |
| `micro`          | 11 / 14 / 500               | 칩, 배지 안의 텍스트                          |

> **Weight는 400 / 500 / 600 세 단계만.** 700은 절대 안 씀 — 너무 무겁게 보임. Bold 강조가 필요한 자리는 600으로 충분.

### 3.3 숫자 표기 패턴

스탯 카드의 핵심. 큰 숫자 + 작은 단위가 같은 줄에 놓인다.

```
3건  →  3 (32px / 600) + 건 (14px / 400, baseline 정렬)
5개  →  5 (32px / 600) + 개 (14px / 400)
```

천 단위 콤마 사용 (`12,345`). 시간은 `10:30 AM` (영문 AM/PM은 항상 대문자, 시간과 한 칸 띄움).

---

## 4. 여백 & 간격

### 4.1 베이스 단위

**4px 그리드.** 모든 패딩/마진은 4의 배수.

```
--space-1: 4px
--space-2: 8px
--space-3: 12px
--space-4: 16px
--space-5: 20px
--space-6: 24px
--space-8: 32px
```

### 4.2 컴포넌트별 패딩

| 컴포넌트                         | 패딩                                      |
| -------------------------------- | ----------------------------------------- |
| 외곽 페이지                      | `24px` (모바일 `16px`)                    |
| 큰 카드 (대시보드, 캘린더)       | `20px 24px`                               |
| 작은 카드 (스탯 카드, 빠른 실행) | `16px`                                    |
| 리스트 행                        | `12px 0` (좌우는 부모 카드의 패딩 따라감) |
| 시간 칩                          | `10px 14px`                               |
| 네비게이션 아이템                | `12px 16px`                               |

### 4.3 간격 (gap)

- 카드 vs 카드: **`16px`**
- 카드 안 섹션 간: **`16px`**
- 리스트 행 간: **구분선 사용**, gap은 0
- 그리드 (4-col 스탯 카드): **`12px`**
- 인라인 요소 (아이콘 + 텍스트): **`8px`** 또는 **`10px`**

---

## 5. 모서리 (Border Radius)

레퍼런스의 시그니처. 모든 표면이 둥글다.

| 토큰            | 값       | 용도                                             |
| --------------- | -------- | ------------------------------------------------ |
| `--radius-sm`   | `6px`    | 시간 칩, 작은 배지                               |
| `--radius-md`   | `10px`   | 인풋, 버튼, 작은 아이콘 컨테이너                 |
| `--radius-lg`   | `14px`   | 스탯 카드, 콘텐츠 카드                           |
| `--radius-xl`   | `20px`   | 큰 카드 (대시보드, 캘린더, 빠른 실행)            |
| `--radius-2xl`  | `24px`   | 최외곽 페이지 컨테이너, 프리미엄 그라디언트 카드 |
| `--radius-full` | `9999px` | 아바타, 진행 링                                  |

> **단방향 보더에는 라운드를 주지 않는다.** `border-left`만 있는 액센트 바에 `border-radius`를 주면 깨진 느낌이 난다. 풀 보더일 때만 라운드.

---

## 6. 그림자

레퍼런스는 그림자를 거의 안 쓴다. 깊이감은 색 대비와 라운드로 만든다.

| 토큰            | 값                                      | 용도                                |
| --------------- | --------------------------------------- | ----------------------------------- |
| `--shadow-none` | `none`                                  | 기본값 — 거의 모든 카드             |
| `--shadow-sm`   | `0 1px 2px rgba(15, 23, 42, 0.04)`      | 떠 있는 느낌이 필요한 카드 (선택적) |
| `--shadow-md`   | `0 4px 12px rgba(15, 23, 42, 0.06)`     | 호버 시 살짝 띄움                   |
| `--shadow-lg`   | `0 12px 32px rgba(123, 111, 240, 0.18)` | 프리미엄 그라디언트 카드 전용       |

**0.5px 보더가 그림자보다 우선이다.** `border: 0.5px solid var(--border-default)` 로 카드 분리. (1px은 너무 강함.)

---

## 7. 아이콘

### 7.1 스타일

- **Filled, rounded.** 라인 아이콘 X, 두께 0인 면 아이콘 사용 (Material Symbols Filled, Phosphor Bold, 또는 자체 SVG)
- **컬러드 백그라운드 컨테이너에 담는다** — 아이콘 자체는 단색, 뒤에 파스텔 사각형이 깔리는 패턴

### 7.2 사이즈

| 컨텍스트       | 컨테이너           | 아이콘                       |
| -------------- | ------------------ | ---------------------------- |
| 스탯 카드 헤더 | 28×28, radius 8px  | 16×16                        |
| 리스트 행 좌측 | 32×32, radius 10px | 18×18                        |
| 빠른 실행 링크 | 32×32, radius 10px | 16×16 (favicon이면 그대로)   |
| 하단 네비      | 40×40, radius 12px | 22×22                        |
| 본문 인라인    | —                  | 14×14 (텍스트 baseline 맞춤) |

### 7.3 컨테이너 컬러 매핑

스탯 카드 4종과 동일한 파스텔 매핑을 따른다. 아이콘 fill은 해당 카테고리의 `accent` 컬러.

```
[Sky bg] + [Sky accent icon] = 일정/캘린더 아이콘
[Mint bg] + [Mint accent icon] = 체크/완료 아이콘
[Coral bg] + [Coral accent icon] = 깃발/마감 아이콘
[Lavender bg] + [Lavender accent icon] = 트로피/타깃 아이콘
```

---

## 8. 핵심 컴포넌트 패턴

### 8.1 Stat Card (스탯 카드)

```
┌────────────────────────┐
│ [icon]  오늘 일정        │ ← caption-strong, 카테고리 컬러
│                        │
│ 3 건                   │ ← display(32px) + caption(14px)
│ 10:30, 14:00, 16:30   │ ← caption, 카테고리 텍스트의 약간 옅은 톤
└────────────────────────┘
```

- 배경: 카테고리 `bg` 파스텔
- 패딩: `16px`
- 라운드: `--radius-lg`
- 외곽선·그림자: 없음
- 4개를 `gap: 12px`로 그리드 배치

### 8.2 Time Pill + List Row

`다음 일정` 패턴.

```
[10:30 AM]  팀 미팅                         D-12분
            프로젝트 진행 상황 공유
─────────────────────────────────────────────
[02:00 PM]  디자인 리뷰                      D-3시간
            홈화면 와이어프레임 검토
```

- 시간 칩: 솔리드 블루, 흰 글씨, `--radius-sm`, padding `10px 14px`
- 타이틀: `body / 600`
- 부제: `body-sm / 400 / --text-secondary`
- 우측 D-time: `caption / 500 / --text-secondary`
- 행 구분: `border-bottom: 0.5px solid --border-subtle`

### 8.3 Todo Row (할 일 행)

```
[✓] PRD 초안 정리                                   09:00
    └─ 체크 시 line-through + opacity 50%

[ ] 홈화면 와이어프레임 작성                         13:00 ← 마감 임박이면 빨강
```

- 체크박스: 18×18, 라운드 `--radius-sm`
  - 비활성: `border: 1.5px solid --border-default`
  - 활성: `--accent` (Mint) 솔리드 + 흰색 체크
- 타이틀: `body / 400`
- 시간: `caption / 400 / --text-secondary` (긴급 시 `#DC4A2D / 500`)
- **마지막 행은 "+ 새로운 할 일 추가하기..." 점선 인풋**

### 8.4 Quick Launch — 링크 버전

> 레퍼런스는 앱 아이콘 그리드였지만, TeamBoard는 PWA 데스크톱이므로 **URL 기반 링크 리스트**로 변형.

```
[favicon]  Google Calendar              [↗]
           calendar.google.com
─────────────────────────────────
[favicon]  팀 노션 워크스페이스          [↗]
           notion.so/teamboard
```

- favicon 자리: 32×32, 라운드 `--radius-md`, 사이트 브랜드 컬러 그대로 (Google 멀티컬러, Notion 검정 등)
- 사이트명: `body / 500`
- URL: `caption / 400 / --text-tertiary`
- 우측 외부 링크 화살표: 14×14, `--text-tertiary`
- 호버: 행 전체 배경 `--bg-subtle`
- 우측 상단에 `+ 추가` 버튼

### 8.5 Calendar Mini View (구글 캘린더 통합)

```
2026년 4월                              ‹  ›
🔵🔴🟡 Google Calendar 연동

일  월  화  수  목  금  토
       1  2  3• 4  5  6
 7  8  9 10 11 12 13
14 15 16 17 18 19 20
21 22•23 24 25 26 27
28✦29• 30
```

- 셀: aspect-ratio 1, 폰트 `caption-strong`
- 일정 있는 날: 셀 하단에 작은 점 (4×4, Google 캘린더 컬러 매핑)
- 오늘: 솔리드 `--pill-blue` 배경 + 흰 글씨
- 다른 달: `--text-tertiary`
- 헤더에 Google Calendar 멀티컬러 점 3개로 연동 표시

### 8.6 Premium Gradient Card (Variant)

레퍼런스의 "집중 모드" 카드 스타일을 유지하되, 용도를 **하이라이트/공지/CTA**로 일반화. 한 화면에 1개만.

```
┌──────────────────────────────────────┐
│ [icon] 새 기능 출시                   │
│                                       │
│   [큰 비주얼 또는 진행 링]              │
│                                       │
│   [흰색 라운드 액션 버튼]               │
└──────────────────────────────────────┘
```

- 배경: brand purple 그라디언트
- 모든 텍스트: 흰색
- 액션 버튼: 흰색 배경, brand purple 텍스트, `--radius-full`
- 그림자: `--shadow-lg` (purple 틴트)

### 8.7 Bottom Navigation

```
┌─────┬─────┬─────┬─────┬─────┬─────┐
│ 🏠  │ 📅  │ ✓  │ 👥  │ 📊  │ ⚙️  │
│ 홈  │캘린더│할 일│팀원 │리포트│ 설정│
└─────┴─────┴─────┴─────┴─────┴─────┘
```

- 컨테이너: 흰 배경, `--radius-xl`, 외곽 0.5px 보더
- 활성: 카테고리 파스텔 배경 + 카테고리 accent 텍스트
- 비활성: 투명 + `--text-secondary`
- 아이콘은 카테고리별 고정 컬러 (홈=Sky, 캘린더=Coral, 할 일=Mint, 팀원=Lavender, 리포트=Sky, 설정=Gray)

---

## 9. 레이아웃 그리드

### 9.1 데스크톱 (≥ 1024px)

```
┌────────────────────────────────────────────────┐
│  [상단 헤더 — 로고 / 날짜 / 프로필]               │
├──────────────────────────────────┬─────────────┤
│  [메인 대시보드 카드]              │  [캘린더]   │
│   - 4 stat cards (4-col grid)    │             │
│   - 다음 일정 + 오늘의 할 일       │  [빠른 실행]│
│     (2-col nested)               │             │
│                                  │  [팀 활동]  │
├──────────────────────────────────┴─────────────┤
│  [하단 네비게이션 — 6개 탭]                      │
└────────────────────────────────────────────────┘

좌우 비율: 1.2 : 1 (메인 : 사이드바)
gap: 16px
```

### 9.2 태블릿 (768~1023px)

좌우 비율 1:1, 사이드바의 빠른 실행은 가로 그리드로 전환.

### 9.3 모바일 (< 768px)

단일 컬럼 스택. 4-col 스탯 그리드는 2×2로 접힘. 하단 네비는 유지.

---

## 10. 모션

레퍼런스는 정적 이미지지만, 인터랙션 시 다음 원칙을 따른다.

- **Easing**: `cubic-bezier(0.4, 0, 0.2, 1)` (Material standard)
- **Duration**:
  - 색상 변화 (호버 등): `150ms`
  - 카드 등장 / 사라짐: `220ms`
  - 페이지 전환: `300ms`
- **체크박스 토글**: 100ms scale `1 → 0.9 → 1` + 색상 fade
- **할 일 완료 시**: line-through가 좌→우로 0.4s 그어짐
- **숫자 카운트업 (스탯 카드)**: 600ms ease-out

호버 시 카드 자체를 들어올리지 않는다(`translateY` X). 배경색만 미세하게 바뀐다 (`--bg-surface` → `--bg-subtle`).

---

## 11. 안 쓰는 것 (Anti-patterns)

명시적으로 **금지**한다. 위의 톤이 흔들리는 가장 흔한 원인들.

- ❌ 그라디언트 (brand purple 카드 1개 제외)
- ❌ 무거운 그림자 (`0 8px 24px rgba(0,0,0,0.2)` 같은 dramatic shadow)
- ❌ 두꺼운 보더 (1px+ 솔리드 보더, 색상 보더)
- ❌ 라인 아이콘 (Heroicons outline 같은 거)
- ❌ 직각 모서리 (`border-radius: 0` 또는 `4px` 이하)
- ❌ 검은색 텍스트 (`#000000`) — 항상 `--text-primary` (`#1F2937`)
- ❌ 700+ 폰트 웨이트
- ❌ ALL CAPS 영문, Title Case 한국어 (예: "오늘의 할 일" O, "오늘의 할일" X)
- ❌ 하이퍼 채도 (Tailwind의 `red-500`, `blue-500` 그대로 X — 항상 파스텔 패밀리 통과)

---

## 12. 토큰 (Tailwind / CSS Variable 즉시 사용)

```css
:root {
  /* Brand */
  --brand-purple-from: #7b6ff0;
  --brand-purple-to: #a593f2;

  /* Surface Pastels */
  --sky-bg: #e8f1fe;
  --sky-text: #1e5fcc;
  --sky-accent: #4b89f0;
  --mint-bg: #e6f4ea;
  --mint-text: #1e7e3c;
  --mint-accent: #34a853;
  --coral-bg: #fcebe2;
  --coral-text: #c44a1f;
  --coral-accent: #f08560;
  --lavender-bg: #f1eafb;
  --lavender-text: #6b4bc8;
  --lavender-accent: #9479e0;

  /* Pills */
  --pill-blue: #4b7bec;
  --pill-blue-deep: #3f5fc9;

  /* Neutrals */
  --bg-page: #f7f8fa;
  --bg-surface: #ffffff;
  --bg-subtle: #f2f4f7;
  --text-primary: #1f2937;
  --text-secondary: #6b7280;
  --text-tertiary: #9ca3af;
  --border-default: #eaecef;
  --border-subtle: #f2f4f7;

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 20px;
  --radius-2xl: 24px;

  /* Shadow */
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.06);
  --shadow-lg: 0 12px 32px rgba(123, 111, 240, 0.18);
}
```

### Tailwind v4 매핑 예시

```css
@theme {
  --color-sky-bg: #e8f1fe;
  --color-sky-text: #1e5fcc;
  --color-sky-accent: #4b89f0;
  /* ... 위와 동일 ... */
  --radius-card: 14px;
  --radius-panel: 20px;
}
```

이후 `bg-sky-bg text-sky-text rounded-card` 형태로 즉시 사용 가능.

### Phase 3 다크 모드 토큰

Phase 3부터 `prefers-color-scheme: dark`와 `html.dark` 수동 토글을 모두 지원한다. 다크 모드에서는 neutral surface를 어둡게 뒤집고, 파스텔 카드는 채도를 낮춘 어두운 배경 + 밝은 텍스트 조합으로 유지한다.

핵심 매핑:

```css
--color-bg-page: #0f1115;
--color-bg-surface: #1a1d24;
--color-bg-subtle: #232730;
--color-text-primary: #e5e7eb;
--color-text-secondary: #9ca3af;
--color-border-default: #2a2e38;

--color-sky-bg: #1a2942;
--color-sky-text: #93b8ff;
--color-mint-bg: #1a2e22;
--color-mint-text: #6be595;
--color-coral-bg: #2e1a14;
--color-coral-text: #f5a685;
--color-lavender-bg: #251a33;
--color-lavender-text: #c4a8f2;
```

수동 토글 우선순위:

- `html.light`: 라이트 강제
- `html.dark`: 다크 강제
- 클래스 없음: 시스템 설정

---

## 부록: 스크린별 적용 체크리스트

새 화면을 만들 때 이 순서로 검증한다.

1. ✅ 외곽 라운드가 `--radius-xl` 이상인가
2. ✅ 카드끼리 `gap: 16px`인가
3. ✅ 숫자가 24px 이상이고, 단위가 분리되어 있는가
4. ✅ 정보 카테고리마다 파스텔 4종 중 하나가 일관되게 매핑되었는가
5. ✅ 시간 표시가 Time Pill 패턴을 따르는가
6. ✅ 검은색·진한 회색 텍스트가 없는가 (`--text-primary` 통과)
7. ✅ Bold가 600 이하인가
8. ✅ 그림자가 거의 없거나 `--shadow-sm` 수준인가
9. ✅ 한 화면에 그라디언트 카드가 1개 이하인가
10. ✅ 하단 네비의 활성 탭이 카테고리 컬러와 매칭되는가
