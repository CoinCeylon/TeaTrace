/**
 * DEMO ONLY: simulates a dishonest edit straight in the database, the kind of change a
 * normal database would never notice. Open the verify page afterwards to see TeaTrace
 * catch it. Run with --undo to restore the original value.
 *
 *   npm run demo:tamper -- TT-2026-0001
 *   npm run demo:tamper -- TT-2026-0001 --undo
 */
import "./_env";
import { db } from "../src/lib/db";
import { getBatchByCode } from "../src/lib/batches";

const code = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "TT-2026-0001";
const undo = process.argv.includes("--undo");

const batch = getBatchByCode(code);
if (!batch) {
  console.error(`Batch ${code} not found`);
  process.exit(1);
}
const ev = db().prepare("SELECT id, data_json FROM events WHERE batch_id = ? AND type = 'HARVESTED'").get(batch.id) as { id: string; data_json: string };
const data = JSON.parse(ev.data_json);
if (undo) {
  if (data._original_region === undefined) {
    console.log("Nothing to undo.");
    process.exit(0);
  }
  data.region = data._original_region;
  delete data._original_region;
  console.log(`Restored region of ${code} to "${data.region}".`);
} else {
  if (data._original_region !== undefined) {
    console.log("Already tampered. Use --undo to restore.");
    process.exit(0);
  }
  data._original_region = data.region;
  data.region = "Nuwara Eliya (premium)";
  console.log(`Changed the origin of ${code} from "${data._original_region}" to "${data.region}" directly in the database.`);
}
db().prepare("UPDATE events SET data_json = ? WHERE id = ?").run(JSON.stringify(data), ev.id);
console.log("Now open the verify page for this batch.");
