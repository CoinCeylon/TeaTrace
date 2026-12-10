import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QrCode, Search } from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { listBatches } from "@/lib/batches";
import Link from "next/link";

export const metadata: Metadata = { title: "Verify a product" };
export const dynamic = "force-dynamic";

async function go(form: FormData) {
  "use server";
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (code) redirect(`/verify/${encodeURIComponent(code)}`);
}

export default function VerifyIndex() {
  const examples = listBatches({ limit: 4 });
  return (
    <main className="contours min-h-screen bg-tea-950 text-white">
      <SiteNav />
      <section className="mx-auto max-w-xl px-5 pt-16 pb-24 text-center animate-fade-up">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gold-400/15">
          <QrCode className="h-8 w-8 text-gold-300" />
        </div>
        <h1 className="mt-6 font-display text-4xl font-semibold">Is it really Ceylon?</h1>
        <p className="mt-3 text-white/70">Scan the QR code on the pack with your phone camera, or type the batch code printed under it.</p>
        <form action={go} className="mt-8 flex gap-2">
          <input
            name="code"
            required
            placeholder="TT-2026-0001"
            className="input !border-white/20 !bg-white/10 !py-3 font-mono !text-base !text-white uppercase placeholder:!text-white/30"
            aria-label="Batch code"
          />
          <button className="btn-gold !px-5">
            <Search className="h-4 w-4" /> Verify
          </button>
        </form>
        {examples.length > 0 && (
          <div className="mt-10">
            <p className="text-xs tracking-widest text-white/40 uppercase">Try a demo batch</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {examples.map((b) => (
                <Link key={b.id} href={`/verify/${b.code}`} className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-xs text-white/80 hover:bg-white/10">
                  {b.code} · {b.product.replace("Ceylon ", "")}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
