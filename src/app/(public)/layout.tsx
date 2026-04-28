import Link from "next/link";

type PublicLayoutProps = {
  children: React.ReactNode;
};

export default function PublicLayout({ children }: PublicLayoutProps): React.ReactNode {
  return (
    <div className="min-h-dvh bg-bg-page text-text-primary">
      <header className="border-b border-border-subtle bg-bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link className="text-sm font-semibold" href="/">
            TeamBoard
          </Link>
          <nav className="flex items-center gap-4 text-sm text-text-secondary">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link className="font-medium text-pill-blue" href="/login">
              시작하기
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">{children}</main>
      <footer className="mx-auto max-w-3xl px-5 pb-10 text-sm text-text-tertiary">
        TeamBoard · beta
      </footer>
    </div>
  );
}
