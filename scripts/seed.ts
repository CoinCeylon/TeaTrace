/**
 * Resets the local database and loads a realistic demo supply chain.
 *
 *   npm run seed              -> uses the Cardano config in .env.local (live if set)
 *   npm run seed -- --simulate -> never touches the chain (fast, works offline)
 */
import "./_env";
import fs from "node:fs";
import path from "node:path";
import { seedDemo } from "../src/lib/demo-seed";

const dbFile = process.env.TEATRACE_DB ?? path.join(process.cwd(), "data", "teatrace.db");
for (const f of [dbFile, `${dbFile}-wal`, `${dbFile}-shm`]) if (fs.existsSync(f)) fs.rmSync(f);

seedDemo(console.log).catch((err) => {
  console.error(err);
  process.exit(1);
});
