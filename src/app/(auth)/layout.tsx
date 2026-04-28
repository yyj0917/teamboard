type AuthLayoutProps = {
  children: React.ReactNode;
};

export default function AuthLayout({ children }: AuthLayoutProps): React.ReactNode {
  return <div className="min-h-dvh bg-bg-page p-4">{children}</div>;
}
