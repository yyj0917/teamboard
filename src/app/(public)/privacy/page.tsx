import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy - TeamBoard",
  description: "TeamBoard 개인정보처리방침",
};

export default function PrivacyPage(): React.ReactNode {
  return (
    <article className="space-y-8 rounded-panel bg-bg-surface p-6 leading-7 md:p-8">
      <div>
        <p className="text-sm font-medium text-pill-blue">발효일: 2026년 4월 29일</p>
        <h1 className="mt-3 text-3xl font-semibold">개인정보처리방침</h1>
        <p className="mt-3 text-text-secondary">
          TeamBoard는 팀의 일정, 할 일, 링크를 한 화면에서 관리하기 위해 필요한 정보만 수집하고,
          광고 판매나 제3자 마케팅 목적으로 사용하지 않습니다.
        </p>
      </div>

      <section>
        <h2 className="text-lg font-semibold">1. 우리가 수집하는 정보</h2>
        <p className="mt-2 text-text-secondary">
          Google 계정 정보(이름, 이메일, 프로필 사진), 사용자가 동의한 Google Calendar 데이터,
          사용자가 직접 입력한 할 일·일정·빠른 링크·워크스페이스 정보, 그리고 서비스 개선을 위한
          익명화된 사용 분석 데이터를 수집합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">2. 어떻게 사용하는가</h2>
        <p className="mt-2 text-text-secondary">
          수집한 정보는 대시보드 표시, Google Calendar 동기화, 인증과 권한 검증, 보안 점검, 집계
          분석을 통한 제품 개선에만 사용합니다. 개인을 식별할 수 있는 분석 이벤트는 전송하지
          않습니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">3. 데이터 보관 및 삭제</h2>
        <p className="mt-2 text-text-secondary">
          데이터는 Neon Postgres에 저장됩니다. 사용자는 설정에서 본인 데이터를 JSON으로 내려받거나
          계정을 즉시 삭제할 수 있습니다. 운영 로그는 보안과 장애 대응 목적상 최대 90일 보관합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">4. 제3자 공유</h2>
        <p className="mt-2 text-text-secondary">
          TeamBoard는 사용자의 데이터를 판매하지 않고 광고 네트워크에 제공하지 않습니다. 법령상
          의무가 있거나 사용자가 명시적으로 요청한 경우에만 필요한 범위에서 공유합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">5. 사용자 권리</h2>
        <p className="mt-2 text-text-secondary">
          사용자는 데이터 열람, 수정, 다운로드, 삭제를 요청할 수 있습니다. Google 권한은 Google 계정
          보안 설정에서 언제든 철회할 수 있습니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">6. 보안</h2>
        <p className="mt-2 text-text-secondary">
          모든 통신은 HTTPS를 사용합니다. OAuth 토큰은 인증 제공자와 데이터베이스 접근 권한으로
          보호되며, 서비스 운영 중 정기적으로 권한과 로그를 점검합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">7. 미성년자</h2>
        <p className="mt-2 text-text-secondary">
          TeamBoard는 만 14세 미만 사용자를 대상으로 하지 않습니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">8. 변경 안내</h2>
        <p className="mt-2 text-text-secondary">
          중요한 변경이 있을 경우 이메일 또는 앱 내 공지를 통해 사전에 안내합니다.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">9. 문의</h2>
        <p className="mt-2 text-text-secondary">
          개인정보 관련 문의는 운영자 이메일 hello@teamboard.app 으로 보내주세요.
        </p>
      </section>
    </article>
  );
}
