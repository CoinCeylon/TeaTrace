/**
 * Anchors every event that is not on Cardano yet (pending, failed, or created in
 * simulated mode before the wallet was configured).
 */
import "./_env";
import { anchorPending } from "../src/lib/batches";
import { chainConfig } from "../src/lib/cardano";

async function main() {
  const cfg = chainConfig();
  console.log(`Cardano mode: ${cfg.mode} (${cfg.network})`);
  let total = { tried: 0, ok: 0, failed: 0 };
  for (;;) {
    const r = await anchorPending(10);
    total = { tried: total.tried + r.tried, ok: total.ok + r.ok, failed: total.failed + r.failed };
    console.log(`  batch: ${r.ok} anchored, ${r.failed} failed`);
    if (r.tried === 0 || r.ok === 0) break;
  }
  console.log(`Done: ${total.ok} anchored, ${total.failed} failed.`);
  if (total.failed) console.log("Failures usually mean the wallet ran out of free UTxOs. Wait ~1 minute for confirmations and run again.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
