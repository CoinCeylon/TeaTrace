import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5 text-center">
      <div>
        <Logo />
        <h1 className="mt-8 font-display text-4xl font-semibold text-tea-950">Page not found</h1>
        <p className="mt-2 text-tea-900/60">This page wandered off the estate.</p>
        <Link href="/" className="btn-primary mt-6">
          Back home
        </Link>
      </div>
    </main>
  );
}
