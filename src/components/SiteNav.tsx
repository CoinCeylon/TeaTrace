import Link from "next/link";
import { Logo } from "./Logo";

export function SiteNav({ dark = true }: { dark?: boolean }) {
  const link = dark ? "text-white/75 hover:text-white" : "text-tea-900/70 hover:text-tea-950";
  return (
    <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
      <Logo dark={dark} />
      <div className="flex items-center gap-1 text-sm font-semibold sm:gap-2">
        <Link href="/#how" className={`hidden rounded-lg px-3 py-2 sm:block ${link}`}>
          How it works
        </Link>
        <Link href="/#business" className={`hidden rounded-lg px-3 py-2 sm:block ${link}`}>
          For exporters
        </Link>
        <Link href="/verify" className={`rounded-lg px-3 py-2 ${link}`}>
          Verify
        </Link>
        <Link href="/login" className={dark ? "btn-gold" : "btn-primary"}>
          Sign in
        </Link>
      </div>
    </nav>
  );
}
