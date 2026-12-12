/**
 * Runs once when the server starts and loads the demo supply chain into an empty
 * database (for example a fresh Docker volume, or a free host whose disk resets).
 *
 *   SEED_DEMO=true       seed using the configured chain (live anchoring if set up)
 *   SEED_DEMO=simulated  seed without sending transactions, even when Cardano is live.
 *                        Use this on hosts without a persistent disk, so a restart
 *                        doesn't spend test ADA. New steps are still anchored live.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const mode = process.env.SEED_DEMO;
  if (mode !== "true" && mode !== "simulated") return;

  const { databaseIsEmpty, seedDemo } = await import("./lib/demo-seed");
  if (!databaseIsEmpty()) return;

  const log = (msg: string) => console.log(`[seed] ${msg}`);
  const run =
    mode === "simulated"
      ? import("./lib/cardano").then(({ withSimulatedWrites }) => withSimulatedWrites(() => seedDemo(log)))
      : seedDemo(log);
  // Do not block startup: in live Cardano mode anchoring takes a while.
  run.catch((err) => console.error("[seed] failed", err));
}
