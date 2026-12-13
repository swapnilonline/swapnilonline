import type { Metadata } from "next";
import Link from "next/link";

/** Private pages are made for each request. Without this, a build with no database would save their sign-in redirect as a fixed page. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col"><header className="wrap py-6"><Link href="/" className="font-display text-[19px] font-bold text-ink no-underline">Swapnil Shiwalay</Link></header><main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 pb-28">{children}</main></div>;
}
