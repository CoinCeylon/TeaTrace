import Link from "next/link";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/actions";
import type { Actor } from "@/lib/auth";
import { roleLabel } from "@/lib/format";
import { Logo } from "./Logo";

export function AppHeader({ actor }: { actor: Actor }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-tea-900/10 bg-cream/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <div className="flex items-center gap-6">
          <Logo href="/dashboard" />
          <nav className="hidden items-center gap-1 text-sm font-semibold text-tea-900/70 sm:flex">
            <Link href="/dashboard" className="rounded-lg px-3 py-1.5 hover:bg-tea-100 hover:text-tea-900">
              Batches
            </Link>
            <Link href="/verify" className="rounded-lg px-3 py-1.5 hover:bg-tea-100 hover:text-tea-900">
              Verify
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="text-sm font-semibold text-tea-950">{actor.org}</p>
            <p className="text-xs text-tea-900/60">
              {actor.name} · {roleLabel(actor.role)}
            </p>
          </div>
          <form action={logoutAction}>
            <button className="btn-ghost !px-2.5" title="Sign out" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
