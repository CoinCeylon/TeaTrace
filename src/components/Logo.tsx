import Link from "next/link";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill="#143226" />
      <path d="M32 12c10 6 16 15 16 25 0 9-7 15-16 15s-16-6-16-15c0-10 6-19 16-25z" fill="#3f7f5e" />
      <path d="M32 18v32" stroke="#e5c56c" strokeWidth="3" strokeLinecap="round" />
      <path d="M32 30l-7-5M32 38l8-6M32 45l-6-4" stroke="#e5c56c" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ dark = false, href = "/" }: { dark?: boolean; href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <LogoMark />
      <span className={`font-display text-xl font-semibold tracking-tight ${dark ? "text-white" : "text-tea-900"}`}>
        Tea<span className="text-gold-500">Trace</span>
      </span>
    </Link>
  );
}
