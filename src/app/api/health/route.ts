import { NextResponse } from "next/server";
import { networkStats } from "@/lib/batches";
import { chainConfig } from "@/lib/cardano";

export async function GET() {
  const cfg = chainConfig();
  return NextResponse.json({ ok: true, cardano: { mode: cfg.mode, network: cfg.network }, stats: networkStats() });
}
