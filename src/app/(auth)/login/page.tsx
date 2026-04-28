import { signIn } from "@/lib/auth";

export default function LoginPage(): React.ReactNode {
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-32px)] max-w-md items-center">
      <section className="w-full rounded-panel bg-bg-surface p-6 shadow-sm">
        <h1 className="text-xl font-semibold">TeamBoard 시작하기</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Google 계정으로 로그인해 대시보드를 엽니다.
        </p>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/dashboard" });
          }}
          className="mt-6"
        >
          <button
            className="w-full rounded-[10px] bg-pill-blue px-4 py-3 text-sm font-medium text-white"
            type="submit"
          >
            Google로 시작하기
          </button>
        </form>
      </section>
    </main>
  );
}
