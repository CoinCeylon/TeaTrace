import { NextResponse } from "next/server";
import { verifyBatch } from "@/lib/batches";
import { METADATA_LABEL } from "@/lib/cardano";

/** Public JSON API: lets retailers, marketplaces or customs systems verify a batch. */
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const v = await verifyBatch(code);
  if (!v) return NextResponse.json({ found: false, code }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  return NextResponse.json(
    {
      found: true,
      code: v.batch.code,
      product: v.batch.product,
      region: v.batch.region,
      quantityKg: v.batch.quantity_kg,
      status: v.batch.status,
      verdict: v.verdict,
      score: v.score,
      checks: v.checks,
      cardano: {
        mode: v.mode,
        network: v.network,
        metadataLabel: METADATA_LABEL,
        policyId: v.batch.policy_id,
        assetName: v.batch.asset_name,
      },
      events: v.events.map((e) => ({
        seq: e.seq,
        type: e.type,
        actor: e.actor.org,
        role: e.actor.role,
        to: e.toActor?.org ?? null,
        location: e.location,
        occurredAt: e.occurredAt,
        data: e.data,
        hash: e.hash,
        prevHash: e.prevHash,
        sealedCommitment: e.privateCommit,
        txHash: e.proof === "simulated" ? null : e.txHash,
        proof: e.proof,
      })),
    },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } },
  );
}
