import { AuthChrome } from "./AuthChrome";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-page px-5 py-10">
      <AuthChrome />
      <div className="relative z-[5] mt-10 w-full max-w-[460px]">{children}</div>
    </div>
  );
}
