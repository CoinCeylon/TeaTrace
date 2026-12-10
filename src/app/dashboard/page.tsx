import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, Link2, Plus, RefreshCw, ScanLine, Wallet } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { BatchTable } from "@/components/BatchTable";
import { retryAnchorsAction } from "@/app/actions";
import { requireActor } from "@/lib/auth";
import { listBatches, networkStats } from "@/lib/batches";
import { walletOverview } from "@/lib/cardano";
import { ROLES } from "@/lib/domain";
import { shortHash } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const actor = await requireActor();
  const isAuditor = actor.role === "auditor";
  const holding = isAuditor ? [] : listBatches({ holderId: actor.id });
  const involved = isAuditor ? listBatches() : listBatches({ involvedId: actor.id }).filter((b) => b.current_holder_id !== actor.id);
  const stats = networkStats();
  const wallet = await walletOverview();
  const unanchored = [...holding, ...involved].reduce((n, b) => n + b.unanchored, 0);

  return (
    <>
      <AppHeader actor={actor} />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{ROLES[actor.role].label}</p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-tea-950">Ayubowan, {actor.name.split(" ")[0]}</h1>
            <p className="text-sm text-tea-900/60">{ROLES[actor.role].description}</p>
          </div>
          {actor.role === "farm" && (
            <Link href="/batches/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Register a harvest
            </Link>
          )}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi Icon={Boxes} label={isAuditor ? "Batches on network" : "In your custody"} value={isAuditor ? stats.batches : holding.length} />
          <Kpi Icon={Link2} label="Steps on the network" value={stats.events} />
          <Kpi Icon={ScanLine} label="Consumer scans" value={stats.scans} />
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide text-tea-900/50 uppercase">Cardano</p>
              <Wallet className="h-4 w-4 text-tea-500" />
            </div>
            {wallet.mode === "live" ? (
              <>
                <p className="mt-2 font-display text-2xl font-semibold text-tea-900 capitalize">{wallet.network}</p>
                <p className="mt-0.5 truncate text-xs text-tea-900/60" title={wallet.address}>
                  {wallet.error ? `Error: ${wallet.error}` : `${wallet.ada?.toFixed(1)} tADA · ${wallet.utxos} UTxOs · ${shortHash(wallet.address, 6)}`}
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 font-display text-2xl font-semibold text-tea-900">Demo mode</p>
                <p className="mt-0.5 text-xs text-tea-900/60">Add Blockfrost + wallet in .env.local to go live</p>
              </>
            )}
          </div>
        </div>

        {unanchored > 0 && (
          <form action={retryAnchorsAction} className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-3">
            <p className="text-sm text-orange-800">
              <b>{unanchored}</b> step{unanchored === 1 ? " is" : "s are"} saved but not on Cardano yet.
            </p>
            <button className="btn-ghost !py-1.5">
              <RefreshCw className="h-4 w-4" /> Anchor now
            </button>
          </form>
        )}

        {!isAuditor && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold text-tea-950">In your custody</h2>
            <p className="mb-4 text-sm text-tea-900/60">Batches you hold right now. Open one to record the next step.</p>
            <BatchTable
              batches={holding}
              empty={actor.role === "farm" ? "No batches yet. Register your first harvest." : "Nothing in your custody. Batches appear here when someone hands one over to you."}
            />
          </section>
        )}

        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold text-tea-950">{isAuditor ? "All batches" : "Passed through you"}</h2>
          <p className="mb-4 text-sm text-tea-900/60">
            {isAuditor ? "As an auditor you can test, certify or flag any batch." : "Batches you handled earlier. You can still follow them to the buyer."}
          </p>
          <BatchTable batches={involved} empty="Nothing here yet." />
        </section>
      </main>
    </>
  );
}

function Kpi({ Icon, label, value }: { Icon: typeof Boxes; label: string; value: number }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wide text-tea-900/50 uppercase">{label}</p>
        <Icon className="h-4 w-4 text-tea-500" />
      </div>
      <p className="mt-2 font-display text-3xl font-semibold text-tea-900">{value.toLocaleString("en-US")}</p>
    </div>
  );
}
