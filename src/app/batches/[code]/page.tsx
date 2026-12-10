import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, Download, ExternalLink, Printer, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { CopyButton } from "@/components/CopyButton";
import { JourneyStrip } from "@/components/JourneyStrip";
import { Timeline } from "@/components/Timeline";
import { listActors, requireActor } from "@/lib/auth";
import { canRecord, listEvents, scanStats, verifyBatch } from "@/lib/batches";
import { explorerTokenUrl } from "@/lib/cardano";
import { EVENTS, eventsForRole, type EventType } from "@/lib/domain";
import { fmtDate, fmtKg } from "@/lib/format";
import { qrSvg, verifyUrl } from "@/lib/qr";
import { EventForm } from "./EventForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ created?: string; recorded?: string; anchor?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).code.toUpperCase() };
}

export default async function BatchPage({ params, searchParams }: Props) {
  const actor = await requireActor();
  const { code } = await params;
  const { created, recorded, anchor } = await searchParams;
  const v = await verifyBatch(code);
  if (!v) notFound();
  const { batch } = v;

  // Sealed fields are visible to the parties of each step only.
  const rows = listEvents(batch.id);
  const privateBySeq: Record<number, Record<string, unknown>> = {};
  for (const r of rows) {
    if (r.private_json && (r.actor_id === actor.id || r.to_actor_id === actor.id)) privateBySeq[r.seq] = JSON.parse(r.private_json);
  }

  const types = eventsForRole(actor.role).filter((t) => canRecord(actor, batch, t) === null);
  const recipients = listActors().filter((a) => a.id !== actor.id);
  const qr = await qrSvg(batch.code);
  const url = verifyUrl(batch.code);
  const scans = scanStats(batch.id);
  const VerdictIcon = v.verdict === "authentic" ? ShieldCheck : v.verdict === "tampered" ? ShieldX : ShieldAlert;

  return (
    <>
      <AppHeader actor={actor} />
      <main className="mx-auto max-w-6xl px-5 py-8">
        {created && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-tea-200 bg-tea-50 px-5 py-3 text-sm text-tea-800 animate-fade-up">
            <CircleCheck className="h-5 w-5" /> Batch registered. Its passport is {v.mode === "live" ? "being minted on Cardano" : "ready (demo mode)"}. Print the QR label below.
          </div>
        )}

        {recorded && EVENTS[recorded as EventType] && (
          <div
            className={`mb-6 flex items-center gap-3 rounded-2xl border px-5 py-3 text-sm animate-fade-up ${
              anchor === "failed" ? "border-orange-200 bg-orange-50 text-orange-800" : "border-tea-200 bg-tea-50 text-tea-800"
            }`}
          >
            <CircleCheck className="h-5 w-5" /> {EVENTS[recorded as EventType].label} recorded.{" "}
            {anchor === "failed"
              ? "Saved, but Cardano anchoring failed. It will be retried from the dashboard."
              : anchor === "simulated"
                ? "Fingerprinted and linked to the previous step (demo mode)."
                : "Fingerprint sent to Cardano. It confirms in about 20 seconds."}
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-sm text-gold-600">{batch.code}</p>
            <h1 className="font-display text-3xl font-semibold text-tea-950">{batch.product}</h1>
            <p className="text-sm text-tea-900/60">
              {batch.region} · {fmtKg(batch.quantity_kg)} at harvest · registered {fmtDate(batch.created_at)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/verify/${batch.code}?preview=1`} target="_blank" className="btn-ghost">
              <ExternalLink className="h-4 w-4" /> Public page
            </Link>
            <Link href={`/batches/${batch.code}/label`} className="btn-ghost">
              <Printer className="h-4 w-4" /> Print label
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <JourneyStrip events={v.events} holder={v.holder} status={batch.status} />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">
            {types.length > 0 ? (
              <EventForm batchId={batch.id} types={types} recipients={recipients} />
            ) : (
              <div className="card p-5 text-sm text-tea-900/60">
                {batch.current_holder_id === actor.id ? "No further steps for your role." : `This batch is held by ${v.holder?.org}. You can follow it here.`}
              </div>
            )}
            <section>
              <h2 className="mb-4 font-display text-xl font-semibold text-tea-950">Journey</h2>
              <Timeline events={[...v.events].reverse()} network={v.network} privateBySeq={privateBySeq} />
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
            <div className={`card p-5 ${v.verdict === "authentic" ? "" : v.verdict === "caution" ? "border-gold-300" : "border-red-300"}`}>
              <p className="flex items-center gap-2 font-semibold text-tea-950">
                <VerdictIcon className={`h-5 w-5 ${v.verdict === "authentic" ? "text-tea-500" : v.verdict === "caution" ? "text-gold-500" : "text-red-600"}`} />
                Trust score {v.score}/100
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {v.checks.map((c) => (
                  <li key={c.key} className="flex items-start gap-2">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${c.ok && !c.warn ? "bg-tea-500" : c.warn ? "bg-gold-400" : "bg-red-500"}`} />
                    <span>
                      <b className="text-tea-950">{c.label}.</b> <span className="text-tea-900/60">{c.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5">
              <p className="font-semibold text-tea-950">QR label</p>
              <div className="mx-auto mt-3 w-48 rounded-2xl border border-tea-900/10 bg-white p-3" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="mt-3 truncate text-center font-mono text-[11px] text-tea-900/50">{url}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <a className="btn-ghost !py-1.5 text-xs" href={`/api/batches/${batch.code}/qr?format=png&download`}>
                  <Download className="h-3.5 w-3.5" /> PNG
                </a>
                <a className="btn-ghost !py-1.5 text-xs" href={`/api/batches/${batch.code}/qr?format=svg&download`}>
                  <Download className="h-3.5 w-3.5" /> SVG
                </a>
                <CopyButton value={url} />
              </div>
              <p className="mt-3 text-center text-xs text-tea-900/50">
                Scanned {scans.total} time{scans.total === 1 ? "" : "s"} by {scans.unique_visitors} visitor{scans.unique_visitors === 1 ? "" : "s"}
              </p>
            </div>

            <div className="card p-5 text-sm">
              <p className="font-semibold text-tea-950">Batch passport NFT</p>
              {batch.policy_id && batch.asset_name ? (
                <a href={explorerTokenUrl(batch.policy_id, batch.asset_name, v.network)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-tea-700 underline">
                  View on Cardanoscan <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <p className="mt-1 text-tea-900/60">{v.mode === "live" ? "Not minted yet. It is minted with the first anchored step." : "Minted when Cardano is configured (demo mode)."}</p>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/batches/${batch.code}/passport.svg`} alt="Batch passport artwork" className="mt-3 w-full rounded-xl" />
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
