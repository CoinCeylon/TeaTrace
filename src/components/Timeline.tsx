import { ExternalLink, Lock, MapPin } from "lucide-react";
import type { VerifiedEvent } from "@/lib/batches";
import { explorerTxUrl } from "@/lib/cardano";
import { EVENTS } from "@/lib/domain";
import { describeFields, fmtDate, roleLabel, shortHash } from "@/lib/format";
import { ProofBadge } from "./ProofBadge";
import { StageIcon } from "./StageIcon";

type Props = {
  events: VerifiedEvent[];
  network: "preprod" | "preview";
  /** Private (sealed) fields, keyed by seq. Only passed for logged-in parties to the batch. */
  privateBySeq?: Record<number, Record<string, unknown>>;
};

export function Timeline({ events, network, privateBySeq }: Props) {
  return (
    <ol className="relative space-y-4">
      <span className="absolute top-4 bottom-4 left-[23px] w-px bg-gradient-to-b from-tea-300 via-tea-200 to-transparent" aria-hidden />
      {events.map((ev, i) => {
        const fields = describeFields(ev.type, ev.data).filter((f) => !["Product", "Region"].includes(f.label));
        const bad = ev.proof === "tampered" || ev.proof === "chain-mismatch";
        const flagged = ev.type === "FLAGGED";
        const priv = privateBySeq?.[ev.seq];
        return (
          <li key={ev.seq} className="relative flex gap-4 animate-fade-up" style={{ animationDelay: `${Math.min(i, 12) * 60}ms` }}>
            <div
              className={`relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-4 border-cream ${
                bad || flagged ? "bg-red-600 text-white" : ev.type === "HARVESTED" ? "bg-gold-400 text-tea-950" : "bg-tea-800 text-gold-200"
              }`}
            >
              <StageIcon type={ev.type} />
            </div>
            <div className={`card flex-1 p-4 sm:p-5 ${bad ? "border-red-300 ring-2 ring-red-200" : flagged ? "border-red-200" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-tea-900/50">
                    Step {ev.seq} · {fmtDate(ev.occurredAt, true)}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-tea-950">{ev.title}</h3>
                  <p className="text-sm text-tea-900/70">
                    <span className="font-semibold text-tea-900">{ev.actor.org}</span> · {roleLabel(ev.actor.role)}
                    {ev.toActor && (
                      <>
                        {" "}→ <span className="font-semibold text-tea-900">{ev.toActor.org}</span>
                      </>
                    )}
                  </p>
                </div>
                <ProofBadge proof={ev.proof} />
              </div>

              {ev.location && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-tea-900/60">
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> {ev.location}
                </p>
              )}

              {fields.length > 0 && (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-tea-50/70 p-3 sm:grid-cols-3">
                  {fields.map((f) => (
                    <div key={f.label}>
                      <dt className="text-[11px] font-medium tracking-wide text-tea-900/50 uppercase">{f.label}</dt>
                      <dd className="text-sm font-semibold text-tea-950">{f.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {ev.notes && <p className="mt-3 text-sm text-tea-900/80 italic">“{ev.notes}”</p>}

              {ev.hasPrivate && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-dashed border-tea-900/15 px-3 py-2 text-xs text-tea-900/70">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden />
                  {priv ? (
                    <span>
                      <b className="text-tea-900">Sealed for parties only:</b>{" "}
                      {Object.entries(priv)
                          .map(([k, v]) => `${EVENTS[ev.type].fields.find((f) => f.key === k)?.label ?? k}: ${v}`)
                          .join(" · ")}
                    </span>
                  ) : (
                    <span>Commercial details (price, documents) are sealed. Only their fingerprint is public, so they can be proven later without being revealed.</span>
                  )}
                </div>
              )}

              <details className="group mt-3 text-xs">
                <summary className="cursor-pointer list-none font-semibold text-tea-700 select-none hover:text-tea-900">
                  <span className="group-open:hidden">Show proof ▸</span>
                  <span className="hidden group-open:inline">Hide proof ▾</span>
                </summary>
                <div className="mt-2 space-y-1.5 rounded-xl bg-tea-950 p-3 font-mono text-[11px] leading-relaxed text-tea-100">
                  <p>
                    <span className="text-tea-400">fingerprint </span>
                    <span className="break-all">{ev.hash}</span>
                  </p>
                  {bad && (
                    <p className="text-red-300">
                      <span className="text-red-400">recomputed  </span>
                      <span className="break-all">{ev.recomputedHash}</span>
                    </p>
                  )}
                  <p>
                    <span className="text-tea-400">previous    </span>
                    <span className="break-all">{ev.prevHash}</span>
                  </p>
                  {ev.privateCommit && (
                    <p>
                      <span className="text-tea-400">sealed      </span>
                      <span className="break-all">{ev.privateCommit}</span>
                    </p>
                  )}
                  {ev.txHash && ev.proof !== "simulated" ? (
                    <p>
                      <span className="text-tea-400">cardano tx  </span>
                      <a href={explorerTxUrl(ev.txHash, network)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-gold-300 underline">
                        {shortHash(ev.txHash, 10)} <ExternalLink className="h-3 w-3" />
                      </a>
                      {ev.blockHeight ? <span className="text-tea-400"> · block {ev.blockHeight.toLocaleString("en-US")}</span> : null}
                    </p>
                  ) : null}
                  <p className="pt-1 font-sans text-tea-300">{ev.proofDetail}</p>
                </div>
              </details>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
