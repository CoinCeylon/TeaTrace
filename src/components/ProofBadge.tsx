import { CircleAlert, Clock, Fingerprint, ShieldCheck, ShieldX } from "lucide-react";
import type { EventProof } from "@/lib/batches";

const STYLES: Record<EventProof, { label: string; cls: string; Icon: typeof ShieldCheck }> = {
  verified: { label: "On Cardano", cls: "bg-tea-100 text-tea-800", Icon: ShieldCheck },
  submitted: { label: "Confirming", cls: "bg-gold-100 text-gold-600", Icon: Clock },
  simulated: { label: "Fingerprinted (demo)", cls: "bg-slate-100 text-slate-600", Icon: Fingerprint },
  pending: { label: "Queued", cls: "bg-gold-100 text-gold-600", Icon: Clock },
  failed: { label: "Not anchored", cls: "bg-orange-100 text-orange-700", Icon: CircleAlert },
  tampered: { label: "Altered", cls: "bg-red-100 text-red-700", Icon: ShieldX },
  "chain-mismatch": { label: "Differs from chain", cls: "bg-red-100 text-red-700", Icon: ShieldX },
};

export function ProofBadge({ proof }: { proof: EventProof }) {
  const s = STYLES[proof];
  return (
    <span className={`chip ${s.cls}`}>
      <s.Icon className="h-3.5 w-3.5" aria-hidden />
      {s.label}
    </span>
  );
}
