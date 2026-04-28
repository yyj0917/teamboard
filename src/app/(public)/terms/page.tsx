import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service - TeamBoard",
  description: "TeamBoard 이용약관",
};

export default function TermsPage(): React.ReactNode {
  return (
    <article className="space-y-8 rounded-panel bg-bg-surface p-6 leading-7 md:p-8">
      <div>
        <p className="text-sm font-medium text-pill-blue">발효일: 2026년 4월 29일</p>
        <h1 className="mt-3 text-3xl font-semibold">이용약관</h1>
        <p className="mt-3 text-text-secondary">
          이 약관은 TeamBoard 베타 서비스를 사용하는 조건과 책임 범위를 설명합니다.
        </p>
      </div>

      <section>
        <h2 className="text-lg font-semibold">1. 서비스 정의</h2>
        <p className="mt-2 text-text-secondary">
          TeamBoard는 Google Calendar와 통합된 PWA 기반 팀 업무 대시보드입니다. 일정, 할 일, 빠른
          링크, 워크스페이스 활동을 한 화면에서 관리할 수 있게 돕습니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">2. 가입 자격</h2>
        <p className="mt-2 text-text-secondary">
          사용자는 만 14세 이상이어야 하며, 본인이 관리할 수 있는 Google 계정으로 가입해야 합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">3. 사용자 의무</h2>
        <p className="mt-2 text-text-secondary">
          사용자는 정확한 정보를 제공해야 하며, 타인의 권리를 침해하거나 자동화 도구로 무단
          접근해서는 안 됩니다. 베타 안정성을 위해 비정상적으로 많은 요청은 제한될 수 있습니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">4. 콘텐츠 소유</h2>
        <p className="mt-2 text-text-secondary">
          사용자가 입력한 할 일, 일정, 링크, 메모는 사용자에게 속합니다. TeamBoard는 서비스를
          제공하고 동기화하기 위해 필요한 범위에서만 해당 콘텐츠를 처리합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">5. 베타 면책</h2>
        <p className="mt-2 text-text-secondary">
          TeamBoard는 베타 서비스입니다. 예상하지 못한 장애나 데이터 손실 가능성이 있으므로 중요한
          일정과 자료는 원본 서비스에도 유지하는 것을 권장합니다. 무료 베타 제공 범위에서 손해배상
          책임은 관련 법령이 허용하는 한도로 제한됩니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">6. 서비스 변경과 종료</h2>
        <p className="mt-2 text-text-secondary">
          주요 기능 변경이나 서비스 종료가 필요한 경우 30일 전에 공지합니다. 사용자는 설정
          페이지에서 본인 데이터를 내보낼 수 있습니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">7. 분쟁 해결</h2>
        <p className="mt-2 text-text-secondary">
          본 약관에는 대한민국 법이 적용되며, 분쟁은 서울중앙지방법원을 관할 법원으로 합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">8. 변경</h2>
        <p className="mt-2 text-text-secondary">
          약관이 변경될 경우 앱 내 공지 또는 이메일로 안내합니다. 변경 이후 서비스를 계속 사용하면
          개정 약관에 동의한 것으로 봅니다.
        </p>
      </section>
    </article>
  );
}
