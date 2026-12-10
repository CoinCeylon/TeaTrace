import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { PrintButton } from "./PrintButton";
import { requireActor } from "@/lib/auth";
import { getBatchByCode } from "@/lib/batches";
import { qrSvg } from "@/lib/qr";

export const metadata: Metadata = { title: "Print label" };

/** A sheet of 6 pack labels, sized for A4. */
export default async function LabelPage({ params }: { params: Promise<{ code: string }> }) {
  await requireActor();
  const { code } = await params;
  const batch = getBatchByCode(code);
  if (!batch) notFound();
  const qr = await qrSvg(batch.code, { margin: 0 });

  return (
    <main className="mx-auto max-w-[210mm] bg-white p-6 print:p-0">
      <div className="no-print mb-6 flex items-center justify-between">
        <p className="text-sm text-tea-900/60">Print on A4 sticker paper and cut along the lines.</p>
        <PrintButton />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-tea-900/20 p-4">
            <div className="w-32 shrink-0" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <LogoMark className="h-5 w-5" />
                <span className="font-display text-sm font-semibold text-tea-900">
                  Tea<span className="text-gold-500">Trace</span>
                </span>
              </div>
              <p className="mt-2 font-display text-lg leading-tight font-semibold text-tea-950">{batch.product}</p>
              <p className="text-xs text-tea-900/70">{batch.region}, Sri Lanka</p>
              <p className="mt-2 font-mono text-xs text-gold-600">{batch.code}</p>
              <p className="mt-1 text-[10px] font-semibold tracking-wide text-tea-900/60 uppercase">Scan to verify origin</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
